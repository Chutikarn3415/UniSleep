import apiClient from './apiClient';
import { ClassItem, Task, DayOfWeek, TaskPriority, TaskStatus } from '@/types';

export const scheduleService = {
  getClasses: async (): Promise<ClassItem[]> => {
    const { data } = await apiClient.get('/classes');
    return data;
  },
  syncFromGoogleCalendar: async (): Promise<ClassItem[]> => {
    const { data } = await apiClient.post<ClassItem[]>('/classes/sync', null, { timeout: 60000 });
    return data;
  },
  createClass: async (payload: {
    name: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
  }): Promise<ClassItem> => {
    const { data } = await apiClient.post<ClassItem>('/classes', payload);
    return data;
  },
  updateClass: async (id: string, payload: {
    name?: string;
    dayOfWeek?: DayOfWeek;
    startTime?: string;
    endTime?: string;
  }): Promise<ClassItem> => {
    const { data } = await apiClient.put<ClassItem>(`/classes/${id}`, payload);
    return data;
  },
  deleteClass: async (id: string): Promise<void> => {
    await apiClient.delete(`/classes/${id}`);
  },

  getTasks: async (): Promise<Task[]> => {
    const { data } = await apiClient.get('/tasks');
    return data;
  },
  syncFromGoogleTasks: async (): Promise<Task[]> => {
    const { data } = await apiClient.post<Task[]>('/tasks/sync', null, { timeout: 60000 });
    return data;
  },
  createTask: async (payload: {
    title: string;
    dueDate: string;
    estimatedHours: number;
    priority: TaskPriority;
  }): Promise<Task> => {
    const { data } = await apiClient.post<Task>('/tasks', payload);
    return data;
  },
  updateTask: async (id: string, payload: {
    title?: string;
    dueDate?: string;
    estimatedHours?: number;
    priority?: TaskPriority;
    status?: TaskStatus;
  }): Promise<Task> => {
    const { data } = await apiClient.put<Task>(`/tasks/${id}`, payload);
    return data;
  },
  deleteTask: async (id: string): Promise<void> => {
    await apiClient.delete(`/tasks/${id}`);
  },
};
