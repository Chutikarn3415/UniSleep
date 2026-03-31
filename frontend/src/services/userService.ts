import apiClient from './apiClient';
import { User } from '@/types';

export interface UpdatePreferencesPayload {
  weekdayWakeTime?: string;    // "HH:mm"
  weekendWakeTime?: string;    // "HH:mm"
  targetSleepHours?: number;
  allowNaps?: boolean;
}

export const userService = {
  updatePreferences: async (payload: UpdatePreferencesPayload): Promise<User> => {
    const { data } = await apiClient.put<User>('/users/me', payload);
    return data;
  },
};
