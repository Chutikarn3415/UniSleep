// react-native-gesture-handler MUST be the very first import
import 'react-native-gesture-handler';

import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './src/navigation';
import { useAuthStore } from './src/store/authStore';
import { authService } from './src/services/authService';
import { syncData } from './src/hooks/useSync';

/**
 * Root component — handles one-time session restore on app launch.
 *
 * Flow:
 *   1. authStore.isLoading starts as `true` → navigator shows SplashScreen
 *   2. We read the JWT from SecureStore
 *   3. If a token exists, we call GET /users/me to validate it and get the profile
 *   4a. Valid token  → setSession(user, token) → isLoading = false → Main tabs render
 *   4b. No / expired → clearSession()          → isLoading = false → Login screen renders
 */
export default function App() {
  const { setSession, clearSession } = useAuthStore();

  useEffect(() => {
    async function restoreSession() {
      try {
        const token = await authService.getStoredToken();
        if (!token) {
          clearSession();
          return;
        }

        const user = await authService.restoreSession();
        if (user) {
          setSession(user, token);
          // Refresh data in the background — don't block the UI
          syncData().catch(e => console.warn('[App] Background sync error:', e));
        } else {
          // restoreSession already deleted the stale token from SecureStore
          clearSession();
        }
      } catch {
        // Unexpected error — log off and let the user sign in again
        await authService.logout().catch(() => {});
        clearSession();
      }
    }

    restoreSession();
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <StatusBar style="light" />
      <AppNavigator />
    </>
  );
}
