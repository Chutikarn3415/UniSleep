import apiClient from './apiClient';
import { SleepPlan, SleepLog } from '@/types';

export interface CreateSleepLogPayload {
  date: string;           // "YYYY-MM-DD"
  plannedBedtime: string; // "HH:mm"
  actualBedtime: string;  // "HH:mm"
  actualWakeTime: string; // "HH:mm"
  quality?: number;       // 1–5
  notes?: string;
}

export const sleepService = {
  getTodayPlan: async (): Promise<SleepPlan> => {
    const { data } = await apiClient.get('/sleep-plans/today');
    return data;
  },
  getWeeklyPlans: async (startDate: string, endDate: string): Promise<SleepPlan[]> => {
    const { data } = await apiClient.get('/sleep-plans', { params: { startDate, endDate } });
    return data;
  },
  getSleepLogs: async (startDate: string, endDate: string): Promise<SleepLog[]> => {
    const { data } = await apiClient.get('/sleep-logs', { params: { startDate, endDate } });
    return data;
  },
  /** Force-generate (or re-generate) today's sleep plan on the backend. */
  generatePlan: async (date?: string): Promise<SleepPlan> => {
    const params = date ? { date } : {};
    const { data } = await apiClient.post<SleepPlan>('/sleep-plans/generate', {}, { params });
    return data;
  },
  logActualSleep: async (payload: CreateSleepLogPayload): Promise<SleepLog> => {
    const { data } = await apiClient.post('/sleep-logs', payload);
    return data;
  },
};
