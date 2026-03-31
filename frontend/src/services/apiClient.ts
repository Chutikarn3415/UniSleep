import axios, { AxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from '@/constants';

// Must match the key used in authService.ts
const TOKEN_KEY = 'unisleep_access_token';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── Request interceptor: attach JWT ──────────────────────────────────────────
apiClient.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Response interceptor: handle 401 (expired / revoked JWT) ─────────────────
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token is no longer valid — wipe it so restoreSession won't retry
      await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
      // The store's clearSession() will be called by the navigation layer
      // when it sees isAuthenticated → false on the next render cycle.
      // (Full reactive logout will be wired up in Phase 3 with a store listener.)
    }
    return Promise.reject(error);
  },
);

export default apiClient;
