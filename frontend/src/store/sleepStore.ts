import { create } from 'zustand';
import { SleepPlan, SleepLog } from '@/types';

interface SleepState {
  todayPlan: SleepPlan | null;
  sleepLogs: SleepLog[];
  weeklyPlans: SleepPlan[];
  isLoading: boolean;
  setTodayPlan: (plan: SleepPlan | null) => void;
  setSleepLogs: (logs: SleepLog[]) => void;
  addSleepLog: (log: SleepLog) => void;
  setWeeklyPlans: (plans: SleepPlan[]) => void;
  setLoading: (loading: boolean) => void;
  resetStore: () => void;
}

export const useSleepStore = create<SleepState>((set) => ({
  todayPlan: null,
  sleepLogs: [],
  weeklyPlans: [],
  isLoading: false,
  setTodayPlan:  (todayPlan)   => set({ todayPlan }),
  setSleepLogs:  (sleepLogs)   => set({ sleepLogs }),
  addSleepLog:   (log)         => set((s) => ({
    sleepLogs: [...s.sleepLogs.filter((l) => l.date !== log.date), log],
  })),
  setWeeklyPlans:(weeklyPlans) => set({ weeklyPlans }),
  setLoading:    (isLoading)   => set({ isLoading }),
  resetStore:    ()            => set({ todayPlan: null, sleepLogs: [], weeklyPlans: [], isLoading: false }),
}));
