import * as SecureStore from 'expo-secure-store';
import apiClient from './apiClient';
import { User } from '@/types';

const TOKEN_KEY = 'unisleep_access_token';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthResponse {
  accessToken: string;
  tokenType:   string;
  expiresIn:   number;   // seconds
  user:        User;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const authService = {
  /**
   * Exchange a Google ID token (from native sign-in) for a UniSleep JWT.
   * Persists the token in SecureStore for future session restores.
   */
  loginWithGoogle: async (idToken: string, serverAuthCode?: string, accessToken?: string): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>('/auth/google', {
      idToken,
      ...(serverAuthCode ? { serverAuthCode } : {}),
      ...(accessToken   ? { accessToken }   : {}),
    });
    await SecureStore.setItemAsync(TOKEN_KEY, data.accessToken);
    return data;
  },

  /**
   * Remove the stored JWT. Does NOT revoke the Google token — that's handled
   * separately by GoogleSignin.signOut() in useGoogleAuth.
   */
  logout: async (): Promise<void> => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  },

  /** Returns the raw JWT string or null if not stored. */
  getStoredToken: async (): Promise<string | null> => {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },

  /**
   * Try to restore a previous session from the stored JWT.
   * Calls GET /users/me — if the token is still valid the backend returns
   * the user profile; if expired/invalid it throws and we return null.
   *
   * The stored token is removed on failure so the user is forced to sign in again.
   */
  restoreSession: async (): Promise<User | null> => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) return null;

    try {
      const { data } = await apiClient.get<User>('/users/me');
      return data;
    } catch {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      return null;
    }
  },
};
