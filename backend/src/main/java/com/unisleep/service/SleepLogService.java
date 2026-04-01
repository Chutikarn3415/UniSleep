package com.unisleep.service;

import com.unisleep.dto.CreateSleepLogRequest;
import com.unisleep.dto.SleepLogDto;
import com.unisleep.exception.ResourceNotFoundException;
import com.unisleep.model.SleepLog;
import com.unisleep.model.User;
import com.unisleep.repository.SleepLogRepository;
import com.unisleep.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SleepLogService {

    private final SleepLogRepository sleepLogRepository;
    private final UserRepository     userRepository;

    public List<SleepLogDto> getLogs(UUID userId, LocalDate from, LocalDate to) {
        return sleepLogRepository
                .findByUserIdAndDateBetweenOrderByDateAsc(userId, from, to)
                .stream()
                .map(SleepLogDto::from)
                .toList();
    }

    @Transactional
    public SleepLogDto upsert(UUID userId, CreateSleepLogRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        LocalDate date = req.getDate() != null ? req.getDate() : LocalDate.now();

        SleepLog log = sleepLogRepository
                .findByUserIdAndDate(userId, date)
                .orElseGet(() -> SleepLog.builder().user(user).date(date).build());

        if (req.getPlannedBedtime() != null) log.setPlannedBedtime(req.getPlannedBedtime());
        if (req.getActualBedtime()  != null) log.setActualBedtime(req.getActualBedtime());
        if (req.getActualWakeTime() != null) log.setActualWakeTime(req.getActualWakeTime());
        if (req.getQuality()        != null) log.setQuality(req.getQuality());
        if (req.getNotes()          != null) log.setNotes(req.getNotes());

        // Auto-calculate actualHours from bedtime → wake time
        if (log.getActualBedtime() != null && log.getActualWakeTime() != null) {
            log.setActualHours(calculateHours(log.getActualBedtime(), log.getActualWakeTime()));
        }

        return SleepLogDto.from(sleepLogRepository.save(log));
    }

    /** Handles overnight sleep (bedtime after midnight counted as next-day wrap). */
    private BigDecimal calculateHours(LocalTime bedtime, LocalTime wakeTime) {
        long bedMinutes  = bedtime.toSecondOfDay()  / 60L;
        long wakeMinutes = wakeTime.toSecondOfDay() / 60L;
        if (wakeMinutes <= bedMinutes) {
            wakeMinutes += 24 * 60; // overnight
        }
        double hours = (wakeMinutes - bedMinutes) / 60.0;
        return BigDecimal.valueOf(hours).setScale(1, RoundingMode.HALF_UP);
    }
}
