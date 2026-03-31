import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { ClassItem } from '@/types';

// ─── Foreground handler ───────────────────────────────────────────────────────
// Show alerts even when the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NotifPrefs {
  eventReminders:  boolean;   // Night-before sleep alert per upcoming event
  bedtimeReminder: boolean;   // 30-min warning before tonight's planned bedtime
  morningAlarm:    boolean;   // Morning-of reminder for same-day events
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt12(h: number, m: number): string {
  const p = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${p}`;
}

function calcBedtime(evH: number, evM: number, targetSleepHours: number): { bedH: number; bedM: number } {
  const departureMins = evH * 60 + evM - 60;                          // 1h prep
  const bedMinsRaw    = departureMins - Math.round(targetSleepHours * 60);
  const normBed       = ((bedMinsRaw % 1440) + 1440) % 1440;
  return { bedH: Math.floor(normBed / 60), bedM: normBed % 60 };
}

// ─── Android notification channels ───────────────────────────────────────────

async function ensureAndroidChannels() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('event-alerts', {
    name:              'Event Alerts',
    importance:        Notifications.AndroidImportance.HIGH,
    vibrationPattern:  [0, 250, 250, 250],
    lightColor:        '#7B4FAF',
    sound:             'default',
  });
  await Notifications.setNotificationChannelAsync('bedtime-reminders', {
    name:       'Bedtime Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound:      'default',
  });
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const notificationService = {
  /**
   * Ask the OS for notification permissions.
   * Safe to call multiple times — returns true if already granted.
   */
  requestPermissions: async (): Promise<boolean> => {
    await ensureAndroidChannels();
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  },

  /** Cancel every pending local notification. */
  cancelAllReminders: async (): Promise<void> => {
    await Notifications.cancelAllScheduledNotificationsAsync();
  },

  /**
   * Cancel all existing scheduled notifications, then reschedule:
   *
   *  • Night-before alert  — fires at (bedtime − 30 min) on the calendar day
   *                          before each upcoming one-time event within 7 days.
   *                          "🚨 [Event] tomorrow at [time] — sleep by [bedtime] tonight"
   *
   *  • Morning-of alert    — fires 90 min before the event on the day of the event.
   *                          "⏰ [Event] at [time] — leave by [departure], now is the time!"
   *
   *  • Bedtime reminder    — fires 30 min before tonight's recommended bedtime.
   *                          "😴 Bedtime soon — wind down, sleep at [time]"
   */
  scheduleAll: async (
    events:           ClassItem[],
    targetSleepHours: number,
    todayBedtime:     string | null,
    prefs:            NotifPrefs,
  ): Promise<void> => {
    // Always cancel first so we don't accumulate stale notifications
    await Notifications.cancelAllScheduledNotificationsAsync();

    const now         = new Date();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    // ── Per-event notifications ───────────────────────────────────────────────
    for (const evt of events) {
      if (evt.isRecurring || !evt.eventDate) continue;

      const [evH, evM] = evt.startTime.split(':').map(Number);
      const eventStart  = new Date(evt.eventDate + 'T00:00:00');
      eventStart.setHours(evH, evM, 0, 0);

      const msUntil = eventStart.getTime() - now.getTime();
      if (msUntil <= 0 || msUntil > sevenDaysMs) continue;

      const eventTimeFmt = fmt12(evH, evM);
      const { bedH, bedM } = calcBedtime(evH, evM, targetSleepHours);
      const bedtimeFmt   = fmt12(bedH, bedM);
      const depH = Math.floor(((evH * 60 + evM - 60 + 1440) % 1440) / 60);
      const depM = ((evH * 60 + evM - 60 + 1440) % 1440) % 60;

      // Night-before: bedtime − 30 min, on the day BEFORE the event
      if (prefs.eventReminders) {
        const nightBefore = new Date(evt.eventDate + 'T00:00:00');
        nightBefore.setDate(nightBefore.getDate() - 1);
        nightBefore.setHours(bedH, bedM, 0, 0);
        const notifTime = new Date(nightBefore.getTime() - 30 * 60 * 1000);

        if (notifTime > now) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: '🚨 Sleep Reminder',
              body:  `${evt.name} tomorrow at ${eventTimeFmt} — sleep by ${bedtimeFmt} tonight`,
              sound: 'default',
            },
            trigger: buildDateTrigger(notifTime, 'event-alerts'),
          });
        }
      }

      // Morning-of: 90 min before event start
      if (prefs.morningAlarm) {
        const morningFire = new Date(eventStart.getTime() - 90 * 60 * 1000);
        if (morningFire > now) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: '⏰ Event Today',
              body:  `${evt.name} at ${eventTimeFmt} — leave by ${fmt12(depH, depM)}`,
              sound: 'default',
            },
            trigger: buildDateTrigger(morningFire, 'event-alerts'),
          });
        }
      }
    }

    // ── Bedtime reminder for tonight ──────────────────────────────────────────
    if (prefs.bedtimeReminder && todayBedtime) {
      const [bH, bM] = todayBedtime.split(':').map(Number);
      const bedDate  = new Date();
      bedDate.setHours(bH, bM, 0, 0);
      const fireBed = new Date(bedDate.getTime() - 30 * 60 * 1000);

      if (fireBed > now) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: '😴 Bedtime soon',
            body:  `Your planned bedtime is at ${fmt12(bH, bM)} — start winding down`,
            sound: 'default',
          },
          trigger: buildDateTrigger(fireBed, 'bedtime-reminders'),
        });
      }
    }
  },

  // ── Legacy stubs kept for backward compatibility ───────────────────────────

  registerForPushNotifications: async (): Promise<string | null> => {
    await notificationService.requestPermissions();
    return null;
  },

  scheduleBedtimeReminder: async (_bedtime: string): Promise<void> => {
    // Replaced by scheduleAll — kept so old call-sites don't break
  },
};

// ─── Internal trigger builder ─────────────────────────────────────────────────

function buildDateTrigger(date: Date, channelId: string) {
  // expo-notifications ≥ 0.27 uses SchedulableTriggerInputTypes.DATE
  // The channelId is Android-only but harmless to include on all platforms.
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date,
    ...(Platform.OS === 'android' ? { channelId } : {}),
  } as Parameters<typeof Notifications.scheduleNotificationAsync>[0]['trigger'];
}
