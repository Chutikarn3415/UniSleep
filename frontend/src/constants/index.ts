export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8080/api/v1';

export const GOOGLE_CLIENT_IDS = {
  android: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_ANDROID ?? '',
  ios:     process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_IOS     ?? '',
  web:     process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID_WEB     ?? '',
};

export const DEFAULT_TARGET_SLEEP_HOURS     = 8;
export const BEDTIME_REMINDER_MINUTES_BEFORE = 30;

// ─── Design tokens (purple theme) ────────────────────────────────────────────
export const COLORS = {
  primary:     '#4C2B6B',   // brand purple  (was #6c63ff)
  primaryLt:   '#7B4FAF',   // lighter shade for hover / active states
  secondary:   '#2D1B4E',   // elevated card surface
  accent:      '#E05C7A',   // error / destructive actions
  background:  '#0E0618',   // near-black purple  (was #0f0e17)
  surface:     '#1D0E35',   // elevated surfaces   (was #1a1a2e)
  border:      '#3A1F5C',   // subtle borders
  text:        '#FFFFFF',
  textMuted:   '#C8A2D8',   // lavender-ish subtext  (was #a7a9be)
  success:     '#2ecc71',
  warning:     '#f39c12',
  error:       '#E05C7A',
  chartColors: ['#7B4FAF', '#E05C7A', '#2ecc71', '#f39c12', '#3498db'],
} as const;

export const NOTIFICATION_CHANNELS = {
  bedtimeReminder: 'bedtime-reminders',
  holidayAlert:    'holiday-alerts',
} as const;
