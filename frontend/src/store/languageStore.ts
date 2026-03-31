import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Language = 'en' | 'th';

interface LanguageState {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set) => ({
      language: 'en' as Language,
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'unisleep-language',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
