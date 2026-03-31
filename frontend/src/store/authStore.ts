import { create } from 'zustand';
import { User } from '@/types';

interface AuthState {
  // ─── State ──────────────────────────────────────────────────────────────
  user:            User | null;
  accessToken:     string | null;
  isAuthenticated: boolean;
  /**
   * true while the app is doing the initial session-restore check on startup.
   * Keep this true by default so the navigator shows a splash screen before
   * we know whether the user is logged in.
   */
  isLoading:       boolean;
  /**
   * true when the user entered via "Try Demo Mode" — no real API calls should
   * be made while this is set.
   */
  isDemoMode:      boolean;
  /**
   * true while the post-login data sync (Calendar, Tasks, sleep plan) is running.
   * The navigator shows a sync loading screen instead of the main app during this time.
   */
  isSyncing:       boolean;
  /** Human-readable description of the current sync step shown on the loading screen. */
  syncStep:        string;

  // ─── Actions ────────────────────────────────────────────────────────────
  setUser:         (user: User | null) => void;
  setAccessToken:  (token: string | null) => void;
  setLoading:      (loading: boolean) => void;
  setSyncing:      (syncing: boolean) => void;
  setSyncStep:     (step: string) => void;
  /**
   * Call after a successful login: stores both the user and the access token
   * and marks the session as authenticated in a single state update.
   * Pass `demo = true` when entering demo mode.
   */
  setSession:      (user: User, token: string, demo?: boolean) => void;
  /**
   * Clears all auth state (used on logout and session expiry).
   */
  clearSession:    () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user:            null,
  accessToken:     null,
  isAuthenticated: false,
  isLoading:       true,   // default true → shows splash until restored
  isDemoMode:      false,
  isSyncing:       false,
  syncStep:        '',

  setUser:        (user)          => set({ user, isAuthenticated: !!user }),
  setAccessToken: (accessToken)   => set({ accessToken }),
  setLoading:     (isLoading)     => set({ isLoading }),
  setSyncing:     (isSyncing)     => set({ isSyncing }),
  setSyncStep:    (syncStep)      => set({ syncStep }),

  setSession: (user, token, demo = false) =>
    set({ user, accessToken: token, isAuthenticated: true, isLoading: false, isDemoMode: demo }),

  clearSession: () =>
    set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false, isDemoMode: false, isSyncing: false, syncStep: '' }),
}));
