package com.unisleep.service;

import com.unisleep.model.User;
import org.springframework.stereotype.Service;
import java.time.LocalTime;

/**
 * Sends FCM push notifications via Firebase Admin SDK.
 * Phase 2: bedtime reminders (30 min before), holiday alerts.
 */
@Service
public class NotificationService {

    public void sendBedtimeReminder(User user, LocalTime bedtime) {
        throw new UnsupportedOperationException("Phase 2: implement FCM push");
    }

    public void sendHolidayAlert(User user, String holidayName) {
        throw new UnsupportedOperationException("Phase 2: implement FCM push");
    }
}
