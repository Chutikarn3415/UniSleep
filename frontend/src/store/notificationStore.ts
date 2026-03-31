import { create } from 'zustand';

// ─── Types ────────────────────────────────────────────────────────────────────

interface NotificationState {
  /** Night-before bedtime alert for each upcoming one-time event */
  eventReminders:  boolean;
  /** 30-min warning before tonight's planned bedtime */
  bedtimeReminder: boolean;
  /** Morning-of wake-up alert 90 min before each same-day event */
  morningAlarm:    boolean;

  setEventReminders:  (v: boolean) => void;
  setBedtimeReminder: (v: boolean) => void;
  setMorningAlarm:    (v: boolean) => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useNotificationStore = create<NotificationState>((set) => ({
  eventReminders:  true,
  bedtimeReminder: true,
  morningAlarm:    false,

  setEventReminders:  (eventReminders)  => set({ eventReminders }),
  setBedtimeReminder: (bedtimeReminder) => set({ bedtimeReminder }),
  setMorningAlarm:    (morningAlarm)    => set({ morningAlarm }),
}));
