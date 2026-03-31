import { useThemeStore } from '@store/themeStore';

// ─── Theme type (mirrors the COLORS shape) ────────────────────────────────────

export interface Theme {
  primary:     string;
  primaryLt:   string;
  secondary:   string;
  accent:      string;
  background:  string;
  surface:     string;
  border:      string;
  text:        string;
  textMuted:   string;
  success:     string;
  warning:     string;
  error:       string;
  chartColors: string[];
  isDark:      boolean;
}

// ─── Dark theme (original purple palette) ────────────────────────────────────

export const darkTheme: Theme = {
  primary:     '#4C2B6B',
  primaryLt:   '#7B4FAF',
  secondary:   '#2D1B4E',
  accent:      '#E05C7A',
  background:  '#0E0618',
  surface:     '#1D0E35',
  border:      '#3A1F5C',
  text:        '#FFFFFF',
  textMuted:   '#C8A2D8',
  success:     '#2ecc71',
  warning:     '#f39c12',
  error:       '#E05C7A',
  chartColors: ['#7B4FAF', '#E05C7A', '#2ecc71', '#f39c12', '#3498db'],
  isDark:      true,
};

// ─── Light theme ──────────────────────────────────────────────────────────────

export const lightTheme: Theme = {
  primary:     '#6B3FA8',
  primaryLt:   '#9163D4',
  secondary:   '#EDE5F8',
  accent:      '#D94F75',
  background:  '#F8F5FF',
  surface:     '#FFFFFF',
  border:      '#E0D4F7',
  text:        '#1A0D35',
  textMuted:   '#7B5DA8',
  success:     '#27ae60',
  warning:     '#e67e22',
  error:       '#D94F75',
  chartColors: ['#6B3FA8', '#D94F75', '#27ae60', '#e67e22', '#2980b9'],
  isDark:      false,
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useTheme(): Theme {
  const isDarkMode = useThemeStore((s) => s.isDarkMode);
  return isDarkMode ? darkTheme : lightTheme;
}
