// ─── User ────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  googleId: string;
  email: string;
  name: string;
  photoUrl?: string;
  weekdayWakeTime: string;   // "HH:mm"
  weekendWakeTime: string;   // "HH:mm"
  targetSleepHours: number;  // default 8
  allowNaps: boolean;
}

// ─── Class / Schedule ────────────────────────────────────────────────────────
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export interface ClassItem {
  id: string;
  userId: string;
  name: string;
  dayOfWeek: DayOfWeek;
  startTime: string;    // "HH:mm"
  endTime: string;      // "HH:mm"
  location?: string;
  isRecurring: boolean; // true = weekly recurring; false = one-time event
  eventDate?: string;   // "YYYY-MM-DD" — set only when isRecurring=false
  googleEventId?: string;
}

// ─── Task ────────────────────────────────────────────────────────────────────
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';

export interface Task {
  id: string;
  userId: string;
  title: string;
  dueDate: string;        // ISO date "YYYY-MM-DD"
  estimatedHours: number;
  priority: TaskPriority;
  status: TaskStatus;
  googleTaskId?: string;
}

// ─── Sleep Plan ───────────────────────────────────────────────────────────────
export interface SleepPlanReason {
  key: string;
  detail: string;
}

export interface SleepPlan {
  id: string;
  userId: string;
  planDate: string;           // ISO date "YYYY-MM-DD"
  recommendedBedtime: string; // "HH:mm"
  wakeTime: string;           // "HH:mm"
  expectedHours: number;
  hasConflict: boolean;
  reasons: SleepPlanReason[];
}

// ─── Sleep Log ────────────────────────────────────────────────────────────────
export interface SleepLog {
  id: string;
  userId: string;
  date: string;               // ISO date "YYYY-MM-DD"
  plannedBedtime: string;     // "HH:mm"
  actualBedtime?: string;     // "HH:mm"
  actualWakeTime?: string;    // "HH:mm"
  actualHours?: number;
  quality?: number;           // 1–5
  notes?: string;
}

// ─── API ──────────────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  data: T;
  message?: string;
  status: number;
}

export interface ApiError {
  message: string;
  status: number;
  errors?: Record<string, string>;
}

// ─── Navigation ───────────────────────────────────────────────────────────────
export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
};

export type MainTabParamList = {
  Today: undefined;
  Schedule: undefined;
  Tasks: undefined;
  SleepPlan: undefined;
  WeeklySleep: undefined;
  Settings: undefined;
};
