package com.unisleep.service;

import com.google.api.client.googleapis.javanet.GoogleNetHttpTransport;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.google.api.client.util.DateTime;
import com.google.api.services.calendar.Calendar;
import com.google.api.services.calendar.model.CalendarListEntry;
import com.google.api.services.calendar.model.Event;
import com.google.api.services.calendar.model.EventDateTime;
import com.google.api.services.calendar.model.Events;
import com.unisleep.model.ClassItem;
import com.unisleep.model.ClassItem.DayOfWeek;
import com.unisleep.model.User;
import com.unisleep.repository.ClassRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Wraps Google Calendar API v3.
 * Syncs all timed events from ALL user calendars for the next 30 days.
 * Recurring events are expanded into instances; duplicates (same series + day-of-week)
 * are deduplicated so a Mon/Wed/Fri recurring event produces 3 ClassItems, not 12.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GoogleCalendarService {

    private static final GsonFactory JSON_FACTORY = GsonFactory.getDefaultInstance();
    private static final ZoneId DEFAULT_TZ = ZoneId.of("Asia/Bangkok");

    private final ClassRepository classRepository;

    /**
     * Sync all timed events from all of the user's Google Calendars.
     * Events that already exist (matched by googleEventId) are updated in-place.
     * Returns the full updated list of classes for this user.
     */
    public List<ClassItem> syncClasses(User user) {
        if (!StringUtils.hasText(user.getGoogleAccessToken())) {
            log.warn("No Google access token for user {} — skipping Calendar sync", user.getId());
            return classRepository.findByUserIdOrderByDayOfWeekAscStartTimeAsc(user.getId());
        }

        try {
            Calendar calendarService = buildCalendarService(user.getGoogleAccessToken());

            // Fetch next 30 days
            DateTime timeMin = new DateTime(System.currentTimeMillis());
            DateTime timeMax = new DateTime(System.currentTimeMillis() + 30L * 24 * 60 * 60 * 1000);

            // Enumerate all calendars the user has access to
            List<String> calendarIds = listAllCalendarIds(calendarService);
            log.info("Syncing {} calendars for user {}", calendarIds.size(), user.getId());

            List<ClassItem> saved = new ArrayList<>();
            // Track synthetic IDs already processed in this sync to deduplicate recurring instances
            Set<String> seenIds = new HashSet<>();

            for (String calendarId : calendarIds) {
                String pageToken = null;
                do {
                    Events result = calendarService.events().list(calendarId)
                            .setTimeMin(timeMin)
                            .setTimeMax(timeMax)
                            .setSingleEvents(true)      // expand recurring events into instances
                            .setOrderBy("startTime")
                            .setMaxResults(500)
                            .setPageToken(pageToken)
                            .execute();

                    List<Event> items = result.getItems();
                    if (items != null) {
                        for (Event event : items) {
                            ClassItem item = toClassItem(event, user, seenIds);
                            if (item == null) continue;

                            ClassItem persisted = classRepository
                                    .findByGoogleEventId(item.getGoogleEventId())
                                    .map(existing -> {
                                        existing.setName(item.getName());
                                        existing.setDayOfWeek(item.getDayOfWeek());
                                        existing.setStartTime(item.getStartTime());
                                        existing.setEndTime(item.getEndTime());
                                        existing.setLocation(item.getLocation());
                                        existing.setRecurring(item.isRecurring());
                                        existing.setEventDate(item.getEventDate());
                                        return existing;
                                    })
                                    .orElse(item);
                            saved.add(classRepository.save(persisted));
                        }
                    }
                    pageToken = result.getNextPageToken();
                } while (pageToken != null);
            }

            log.info("Calendar sync complete for user {}: {} events synced from {} calendars",
                    user.getId(), saved.size(), calendarIds.size());

        } catch (Exception e) {
            log.error("Calendar sync failed for user {} [{}]: {}",
                    user.getId(), e.getClass().getName(), e.getMessage(), e);
        }

        return classRepository.findByUserIdOrderByDayOfWeekAscStartTimeAsc(user.getId());
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private Calendar buildCalendarService(String accessToken) throws Exception {
        NetHttpTransport transport = GoogleNetHttpTransport.newTrustedTransport();
        return new Calendar.Builder(transport, JSON_FACTORY,
                request -> request.getHeaders().setAuthorization("Bearer " + accessToken))
                .setApplicationName("UniSleep")
                .build();
    }

    /**
     * Returns all calendar IDs the user has in their calendar list.
     * Skips calendars where the user's access role is "freeBusyReader" —
     * those are shared calendars the user cannot see event details for,
     * so listing their events wastes API quota and returns nothing useful.
     */
    private List<String> listAllCalendarIds(Calendar service) throws Exception {
        List<String> ids = new ArrayList<>();
        String pageToken = null;
        do {
            com.google.api.services.calendar.model.CalendarList list =
                    service.calendarList().list().setPageToken(pageToken).execute();
            if (list.getItems() != null) {
                for (CalendarListEntry entry : list.getItems()) {
                    if ("freeBusyReader".equals(entry.getAccessRole())) {
                        log.debug("Skipping freeBusyReader calendar: {}", entry.getSummary());
                        continue;
                    }
                    ids.add(entry.getId());
                }
            }
            pageToken = list.getNextPageToken();
        } while (pageToken != null);
        return ids;
    }

    /**
     * Convert a Google Calendar Event to a ClassItem.
     * Returns null if the event should be skipped (all-day, or duplicate recurring instance).
     *
     * Deduplication key: (recurringEventId ?? eventId) + "_" + dayOfWeek
     * This ensures a Mon/Wed/Fri recurring series produces exactly 3 ClassItems.
     */
    private ClassItem toClassItem(Event event, User user, Set<String> seenIds) {
        EventDateTime startDt = event.getStart();
        EventDateTime endDt   = event.getEnd();

        // Skip all-day events (they have Date but no DateTime)
        if (startDt == null || startDt.getDateTime() == null) return null;
        if (endDt   == null || endDt.getDateTime()   == null) return null;

        ZoneId tz = resolveTimezone(startDt);

        ZonedDateTime start = ZonedDateTime.ofInstant(
                Instant.ofEpochMilli(startDt.getDateTime().getValue()), tz);
        ZonedDateTime end = ZonedDateTime.ofInstant(
                Instant.ofEpochMilli(endDt.getDateTime().getValue()), tz);

        DayOfWeek day = mapJavaDow(start.getDayOfWeek());

        // Recurring: has a recurringEventId (is an expanded instance of a series)
        boolean recurring = event.getRecurringEventId() != null;

        // Use the series base ID for recurring events to deduplicate across the 30-day window
        String baseId = recurring ? event.getRecurringEventId() : event.getId();
        String syntheticId = baseId + "_" + day.name();

        if (!seenIds.add(syntheticId)) {
            // Already processed an instance of this (series, day) pair — skip
            return null;
        }

        return ClassItem.builder()
                .user(user)
                .name(event.getSummary() != null ? event.getSummary() : "Event")
                .dayOfWeek(day)
                .startTime(start.toLocalTime())
                .endTime(end.toLocalTime())
                .location(event.getLocation())
                .isRecurring(recurring)
                .eventDate(recurring ? null : start.toLocalDate())
                .googleEventId(syntheticId)
                .build();
    }

    private ZoneId resolveTimezone(EventDateTime dt) {
        if (dt.getTimeZone() != null) {
            try { return ZoneId.of(dt.getTimeZone()); } catch (Exception ignored) {}
        }
        return DEFAULT_TZ;
    }

    private DayOfWeek mapJavaDow(java.time.DayOfWeek dow) {
        return switch (dow) {
            case MONDAY    -> DayOfWeek.MONDAY;
            case TUESDAY   -> DayOfWeek.TUESDAY;
            case WEDNESDAY -> DayOfWeek.WEDNESDAY;
            case THURSDAY  -> DayOfWeek.THURSDAY;
            case FRIDAY    -> DayOfWeek.FRIDAY;
            case SATURDAY  -> DayOfWeek.SATURDAY;
            case SUNDAY    -> DayOfWeek.SUNDAY;
        };
    }
}
