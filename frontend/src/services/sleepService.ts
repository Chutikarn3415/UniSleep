import apiClient from './apiClient';
import { SleepPlan, SleepLog } from '@/types';

// Phase 2: implement actual calls
export const sleepService = {
  getTodayPlan: async (): Promise<SleepPlan> => {
    const { data } = await apiClient.get('/sleep-plans/today');
    return data;
  },
  getWeeklyPlans: async (startDate: string, endDate: string): Promise<SleepPlan[]> => {
    const { data } = await apiClient.get('/sleep-plans', { params: { startDate, endDate } });
    return data;
  },
  getSleepLogs: async (): Promise<SleepLog[]> => {
    const { data } = await apiClient.get('/sleep-logs');
    return data;
  },
  /** Force-generate (or re-generate) today's sleep plan on the backend. */
  generatePlan: async (date?: string): Promise<SleepPlan> => {
    const params = date ? { date } : {};
    const { data } = await apiClient.post<SleepPlan>('/sleep-plans/generate', {}, { params });
    return data;
  },

  logActualSleep: async (log: Partial<SleepLog>): Promise<SleepLog> => {
    const { data } = await apiClient.post('/sleep-logs', log);
    return data;
  },
};
