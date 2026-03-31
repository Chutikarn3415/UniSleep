package com.unisleep.service;

import com.unisleep.model.ClassItem;
import com.unisleep.model.ClassItem.DayOfWeek;
import com.unisleep.model.SleepPlan;
import com.unisleep.model.SleepPlan.PlanReason;
import com.unisleep.model.Task;
import com.unisleep.model.User;
import com.unisleep.repository.ClassRepository;
import com.unisleep.repository.SleepPlanRepository;
import com.unisleep.repository.TaskRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * Generates a recommended bedtime plan for a given night.
 *
 * Algorithm:
 *  1. Determine tomorrow's wake time (weekday vs weekend).
 *  2. If the first class tomorrow starts before user's default wake time + 1 h,
 *     pull the wake time forward so they have 1 h to prepare.
 *  3. Ideal bedtime = wakeTime − targetSleepHours.
 *  4. Flag hasConflict if pending task workload due tomorrow > 3 h.
 *  5. Record human-readable reasons for the UI.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class SleepPlannerService {

    private static final DateTimeFormatter HM = DateTimeFormatter.ofPattern("HH:mm");
    private static final double CONFLICT_WORKLOAD_THRESHOLD = 3.0;

    private final ClassRepository     classRepository;
    private final TaskRepository      taskRepository;
    private final SleepPlanRepository sleepPlanRepository;

    /**
     * Generate (or re-generate) a sleep plan for {@code planDate}.
     * The plan describes the night of {@code planDate} → morning of {@code planDate+1}.
     */
    @Transactional
    public SleepPlan generatePlan(User user, LocalDate planDate) {
        LocalDate tomorrow = planDate.plusDays(1);
        java.time.DayOfWeek tomorrowJavaDow = tomorrow.getDayOfWeek();

        // ── 1. Base wake time ─────────────────────────────────────────────────
        boolean isWeekend = (tomorrowJavaDow == java.time.DayOfWeek.SATURDAY
                          || tomorrowJavaDow == java.time.DayOfWeek.SUNDAY);
        LocalTime wakeTime = isWeekend ? user.getWeekendWakeTime() : user.getWeekdayWakeTime();

        // ── 2. Adjust wake time for early classes ─────────────────────────────
        // Combine recurring weekly classes for tomorrow's day + one-time events on that exact date
        DayOfWeek classDow = mapDow(tomorrowJavaDow);
        List<ClassItem> tomorrowClasses = new ArrayList<>();
        tomorrowClasses.addAll(classRepository.findByUserIdAndDayOfWeek(user.getId(), classDow.name()));
        tomorrowClasses.addAll(classRepository.findByUserIdAndEventDate(user.getId(), tomorrow));

        LocalTime firstClassTime = tomorrowClasses.stream()
                .map(ClassItem::getStartTime)
                .min(LocalTime::compareTo)
                .orElse(null);

        if (firstClassTime != null) {
            // Need at least 1 h before first class to wake + prepare
            LocalTime requiredWake = firstClassTime.minusHours(1);
            if (requiredWake.isBefore(wakeTime)) {
                wakeTime = requiredWake;
            }
        }

        // ── 3. Ideal bedtime ─────────────────────────────────────────────────
        double targetHours = user.getTargetSleepHours().doubleValue();
        long   targetMinutes = Math.round(targetHours * 60);
        LocalTime bedtime = wakeTime.minusMinutes(targetMinutes);

        // ── 4. Workload check ─────────────────────────────────────────────────
        List<Task> dueTomorrow = taskRepository.findByUserIdAndDueDate(user.getId(), tomorrow);
        double totalWorkload = dueTomorrow.stream()
                .filter(t -> t.getStatus() != Task.Status.DONE)
                .mapToDouble(t -> t.getEstimatedHours().doubleValue())
                .sum();

        boolean hasConflict = totalWorkload > CONFLICT_WORKLOAD_THRESHOLD;
        double  expectedHours = hasConflict
                ? Math.max(targetHours - 1.0, 6.0)   // high workload may eat into sleep
                : targetHours;

        // ── 5. Build reasons ─────────────────────────────────────────────────
        List<PlanReason> reasons = new ArrayList<>();

        if (isWeekend) {
            reasons.add(new PlanReason("WEEKEND", "Tomorrow is a weekend — enjoy a lie-in"));
        }

        if (firstClassTime != null) {
            reasons.add(new PlanReason("MORNING_CLASS",
                    "First class at " + firstClassTime.format(HM)));
        }

        if (totalWorkload > 0) {
            if (hasConflict) {
                reasons.add(new PlanReason("HIGH_WORKLOAD",
                        String.format("%.1f h of tasks due tomorrow — sleep may be shorter", totalWorkload)));
            } else {
                reasons.add(new PlanReason("WORKLOAD",
                        String.format("%.1f h of tasks due tomorrow", totalWorkload)));
            }
        }

        if (reasons.isEmpty()) {
            reasons.add(new PlanReason("DEFAULT",
                    String.format("Target %.1f h sleep before %.5s", targetHours, wakeTime.format(HM))));
        }

        // ── 6. Upsert ─────────────────────────────────────────────────────────
        SleepPlan plan = sleepPlanRepository
                .findByUserIdAndPlanDate(user.getId(), planDate)
                .orElseGet(() -> SleepPlan.builder().user(user).planDate(planDate).build());

        plan.setRecommendedBedtime(bedtime);
        plan.setWakeTime(wakeTime);
        plan.setExpectedHours(BigDecimal.valueOf(expectedHours));
        plan.setHasConflict(hasConflict);
        plan.setReasons(reasons);

        SleepPlan saved = sleepPlanRepository.save(plan);
        log.debug("Generated plan for user {} on {}: bedtime={} wake={} conflict={}",
                user.getId(), planDate, bedtime.format(HM), wakeTime.format(HM), hasConflict);
        return saved;
    }

    private DayOfWeek mapDow(java.time.DayOfWeek d) {
        return switch (d) {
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
