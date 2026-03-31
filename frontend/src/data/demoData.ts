/**
 * Demo Mode — mock data and store seeder.
 * Call enterDemoMode() to bypass auth and load the app with realistic data.
 */
import { User, ClassItem, Task, SleepPlan, SleepLog } from '@/types';
import { useAuthStore } from '@store/authStore';
import { useSleepStore } from '@store/sleepStore';
import { useScheduleStore } from '@store/scheduleStore';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns an ISO date string offset by `days` from today */
function dateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

const USER_ID = 'demo-user-id';

// ─── Mock User ────────────────────────────────────────────────────────────────

export const DEMO_USER: User = {
  id: USER_ID,
  googleId: 'demo-google-id',
  email: 'demo@unisleep.app',
  name: 'Demo Student',
  photoUrl: undefined,
  weekdayWakeTime: '07:30',
  weekendWakeTime: '09:00',
  targetSleepHours: 8,
  allowNaps: true,
};

// ─── Mock Classes ─────────────────────────────────────────────────────────────

export const DEMO_CLASSES: ClassItem[] = [
  { id: 'c1', userId: USER_ID, name: 'Data Structures',       dayOfWeek: 'MONDAY',    startTime: '08:00', endTime: '10:00', isRecurring: true },
  { id: 'c2', userId: USER_ID, name: 'Calculus II',           dayOfWeek: 'MONDAY',    startTime: '13:00', endTime: '15:00', isRecurring: true },
  { id: 'c3', userId: USER_ID, name: 'Computer Networks',     dayOfWeek: 'TUESDAY',   startTime: '09:00', endTime: '12:00', isRecurring: true },
  { id: 'c4', userId: USER_ID, name: 'Software Engineering',  dayOfWeek: 'WEDNESDAY', startTime: '08:00', endTime: '10:00', isRecurring: true },
  { id: 'c5', userId: USER_ID, name: 'Database Systems',      dayOfWeek: 'WEDNESDAY', startTime: '13:00', endTime: '16:00', isRecurring: true },
  { id: 'c6', userId: USER_ID, name: 'Data Structures',       dayOfWeek: 'THURSDAY',  startTime: '08:00', endTime: '10:00', isRecurring: true },
  { id: 'c7', userId: USER_ID, name: 'Calculus II',           dayOfWeek: 'THURSDAY',  startTime: '13:00', endTime: '15:00', isRecurring: true },
  { id: 'c8', userId: USER_ID, name: 'Software Engineering',  dayOfWeek: 'FRIDAY',    startTime: '09:00', endTime: '11:00', isRecurring: true },
];

// ─── Mock Tasks ───────────────────────────────────────────────────────────────

export const DEMO_TASKS: Task[] = [
  { id: 't1', userId: USER_ID, title: 'DS Assignment 3 — Graph Traversal',    dueDate: dateOffset(1), estimatedHours: 3,   priority: 'HIGH',   status: 'IN_PROGRESS' },
  { id: 't2', userId: USER_ID, title: 'Read Networks Ch. 5',                  dueDate: dateOffset(2), estimatedHours: 1.5, priority: 'MEDIUM', status: 'PENDING' },
  { id: 't3', userId: USER_ID, title: 'Calculus Problem Set 7',               dueDate: dateOffset(3), estimatedHours: 2,   priority: 'MEDIUM', status: 'PENDING' },
  { id: 't4', userId: USER_ID, title: 'SE Group Project — Sprint 2 Review',   dueDate: dateOffset(5), estimatedHours: 4,   priority: 'HIGH',   status: 'PENDING' },
  { id: 't5', userId: USER_ID, title: 'DB Lab Report #4',                     dueDate: dateOffset(6), estimatedHours: 2,   priority: 'LOW',    status: 'PENDING' },
  { id: 't6', userId: USER_ID, title: 'Networks Lab Wireshark Exercise',      dueDate: dateOffset(1), estimatedHours: 2,   priority: 'HIGH',   status: 'PENDING' },
];

// ─── Mock Sleep Plans (today + next 6 days) ───────────────────────────────────

export const DEMO_TODAY_PLAN: SleepPlan = {
  id: 'sp-today',
  userId: USER_ID,
  planDate: dateOffset(0),
  recommendedBedtime: '23:00',
  wakeTime: '07:30',
  expectedHours: 8.5,
  hasConflict: false,
  reasons: [
    { key: 'early_class',        detail: 'First class tomorrow: Data Structures at 08:00' },
    { key: 'task_due_tomorrow',  detail: '2 high-priority tasks due tomorrow' },
  ],
};

export const DEMO_WEEKLY_PLANS: SleepPlan[] = [
  DEMO_TODAY_PLAN,
  {
    id: 'sp-1', userId: USER_ID, planDate: dateOffset(1),
    recommendedBedtime: '23:30', wakeTime: '07:30', expectedHours: 8.0,
    hasConflict: false,
    reasons: [{ key: 'standard', detail: 'Normal class day — standard bedtime' }],
  },
  {
    id: 'sp-2', userId: USER_ID, planDate: dateOffset(2),
    recommendedBedtime: '00:00', wakeTime: '09:00', expectedHours: 9.0,
    hasConflict: false,
    reasons: [{ key: 'late_start', detail: 'No early class — extra sleep allowed' }],
  },
  {
    id: 'sp-3', userId: USER_ID, planDate: dateOffset(3),
    recommendedBedtime: '22:30', wakeTime: '07:30', expectedHours: 9.0,
    hasConflict: false,
    reasons: [
      { key: 'early_class',       detail: 'Data Structures at 08:00' },
      { key: 'high_workload',     detail: 'SE Group Project due in 2 days — buffer added' },
    ],
  },
  {
    id: 'sp-4', userId: USER_ID, planDate: dateOffset(4),
    recommendedBedtime: '01:00', wakeTime: '09:00', expectedHours: 8.0,
    hasConflict: true,
    reasons: [
      { key: 'conflict', detail: 'Sleep target conflicts with late task session — 7.5 h only' },
    ],
  },
  {
    id: 'sp-5', userId: USER_ID, planDate: dateOffset(5),
    recommendedBedtime: '23:00', wakeTime: '09:00', expectedHours: 10.0,
    hasConflict: false,
    reasons: [{ key: 'weekend', detail: 'Weekend — using weekend wake time 09:00' }],
  },
  {
    id: 'sp-6', userId: USER_ID, planDate: dateOffset(6),
    recommendedBedtime: '23:30', wakeTime: '09:00', expectedHours: 9.5,
    hasConflict: false,
    reasons: [{ key: 'weekend', detail: 'Weekend — using weekend wake time 09:00' }],
  },
];

// ─── Mock Sleep Logs (past 7 days) ────────────────────────────────────────────

export const DEMO_SLEEP_LOGS: SleepLog[] = [
  { id: 'sl-1', userId: USER_ID, date: dateOffset(-1), plannedBedtime: '23:00', actualBedtime: '23:15', actualHours: 8.2 },
  { id: 'sl-2', userId: USER_ID, date: dateOffset(-2), plannedBedtime: '23:30', actualBedtime: '00:05', actualHours: 7.4 },
  { id: 'sl-3', userId: USER_ID, date: dateOffset(-3), plannedBedtime: '23:00', actualBedtime: '23:00', actualHours: 8.5 },
  { id: 'sl-4', userId: USER_ID, date: dateOffset(-4), plannedBedtime: '22:30', actualBedtime: '22:45', actualHours: 8.8 },
  { id: 'sl-5', userId: USER_ID, date: dateOffset(-5), plannedBedtime: '23:00', actualBedtime: '01:30', actualHours: 6.0 },
  { id: 'sl-6', userId: USER_ID, date: dateOffset(-6), plannedBedtime: '23:30', actualBedtime: '23:20', actualHours: 9.6 },
  { id: 'sl-7', userId: USER_ID, date: dateOffset(-7), plannedBedtime: '23:00', actualBedtime: '23:30', actualHours: 8.0 },
];

// ─── Entry Point ──────────────────────────────────────────────────────────────

/**
 * Seeds all stores with mock data and marks the session as authenticated.
 * No network calls are made.
 */
export function enterDemoMode(): void {
  useAuthStore.getState().setSession(DEMO_USER, 'demo-token', true);
  useSleepStore.getState().setTodayPlan(DEMO_TODAY_PLAN);
  useSleepStore.getState().setWeeklyPlans(DEMO_WEEKLY_PLANS);
  useSleepStore.getState().setSleepLogs(DEMO_SLEEP_LOGS);
  useScheduleStore.getState().setClasses(DEMO_CLASSES);
  useScheduleStore.getState().setTasks(DEMO_TASKS);
}
