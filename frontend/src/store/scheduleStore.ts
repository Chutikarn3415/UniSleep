import { create } from 'zustand';
import { ClassItem, Task } from '@/types';

interface ScheduleState {
  classes: ClassItem[];
  tasks: Task[];
  isLoading: boolean;
  setClasses: (classes: ClassItem[]) => void;
  setTasks: (tasks: Task[]) => void;
  setLoading: (loading: boolean) => void;
  addClass: (item: ClassItem) => void;
  updateClass: (id: string, item: ClassItem) => void;
  deleteClass: (id: string) => void;
  addTask: (item: Task) => void;
  updateTask: (id: string, item: Task) => void;
  deleteTask: (id: string) => void;
  resetStore: () => void;
}

export const useScheduleStore = create<ScheduleState>((set) => ({
  classes: [],
  tasks: [],
  isLoading: false,
  setClasses:   (classes)  => set({ classes }),
  setTasks:     (tasks)    => set({ tasks }),
  setLoading:   (isLoading) => set({ isLoading }),
  addClass:     (item)     => set((s) => ({ classes: [...s.classes, item] })),
  updateClass:  (id, item) => set((s) => ({ classes: s.classes.map((c) => c.id === id ? item : c) })),
  deleteClass:  (id)       => set((s) => ({ classes: s.classes.filter((c) => c.id !== id) })),
  addTask:      (item)     => set((s) => ({ tasks: [...s.tasks, item] })),
  updateTask:   (id, item) => set((s) => ({ tasks: s.tasks.map((t) => t.id === id ? item : t) })),
  deleteTask:   (id)       => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
  resetStore:   ()         => set({ classes: [], tasks: [], isLoading: false }),
}));
