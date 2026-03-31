import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ThemeState {
  isDarkMode: boolean;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      isDarkMode: true,
      toggleTheme: () => set((s) => ({ isDarkMode: !s.isDarkMode })),
    }),
    {
      name: 'unisleep-theme',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
