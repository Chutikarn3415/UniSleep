import { useCallback } from 'react';
import {
  GoogleSignin,
  isErrorWithCode,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { GOOGLE_CLIENT_IDS } from '@/constants';
import { authService } from '@services/authService';
import { useAuthStore } from '@store/authStore';
import { useScheduleStore } from '@store/scheduleStore';
import { useSleepStore } from '@store/sleepStore';
import { syncData } from '@hooks/useSync';

// ─── Configure once at module load ───────────────────────────────────────────
// Must happen before any sign-in call. Safe to call multiple times (idempotent).
GoogleSignin.configure({
  webClientId:   GOOGLE_CLIENT_IDS.web,
  iosClientId:   GOOGLE_CLIENT_IDS.ios,
  scopes: [
    'profile',
    'email',
    'https://www.googleapis.com/auth/calendar.readonly',
    'https://www.googleapis.com/auth/tasks.readonly',
  ],
  // offlineAccess: true so the backend receives a serverAuthCode it can exchange
  // for OAuth access+refresh tokens to call Calendar and Tasks APIs.
  offlineAccess: true,
});

// ─── Hook ─────────────────────────────────────────────────────────────────────

interface GoogleAuthResult {
  signIn:  () => Promise<void>;
  signOut: () => Promise<void>;
}

export function useGoogleAuth(): GoogleAuthResult {
  const { setSession, clearSession, setLoading, setSyncing, setSyncStep } = useAuthStore();
  const resetSchedule = useScheduleStore((s) => s.resetStore);
  const resetSleep    = useSleepStore((s) => s.resetStore);

  /**
   * Perform Google Sign-In, exchange idToken with our backend, and persist session.
   * Blocks navigation until the full data sync completes (Calendar, Tasks, sleep plan).
   * Throws on non-cancellation errors so the caller (LoginScreen) can show UI feedback.
   */
  const signIn = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      console.log('[GoogleAuth] Starting sign-in flow...');
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      console.log('[GoogleAuth] Play services OK, calling GoogleSignin.signIn()...');

      // GoogleSignin.signIn() returns a User object directly (throws on cancel/error)
      const result = await GoogleSignin.signIn();
      console.log('[GoogleAuth] signIn() returned user:', result.user?.email);

      const { idToken, serverAuthCode } = result;
      console.log('[GoogleAuth] idToken present:', !!idToken, '| serverAuthCode present:', !!serverAuthCode);

      if (!idToken) {
        throw new Error('Google Sign-In succeeded but returned no ID token.');
      }

      // Get the short-lived access token from Google (fallback for when serverAuthCode
      // is unavailable, e.g. iOS simulator).
      let googleAccessToken: string | undefined;
      try {
        const tokens = await GoogleSignin.getTokens();
        googleAccessToken = tokens.accessToken ?? undefined;
        console.log('[GoogleAuth] accessToken present:', !!googleAccessToken);
      } catch {
        console.warn('[GoogleAuth] Could not retrieve Google access token');
      }

      console.log('[GoogleAuth] Calling backend POST /auth/google...');
      const authResponse = await authService.loginWithGoogle(idToken, serverAuthCode ?? undefined, googleAccessToken);
      console.log('[GoogleAuth] Backend response — user:', authResponse.user?.email, '| token present:', !!authResponse.accessToken);

      // Set syncing BEFORE setSession so the navigator shows the sync loading
      // screen instead of the main app during the data fetch.
      setSyncing(true);
      setSyncStep('Syncing your calendar...');
      setSession(authResponse.user, authResponse.accessToken);
      console.log('[GoogleAuth] setSession called — awaiting full sync...');

      try {
        await syncData((step) => setSyncStep(step));
      } catch (e) {
        console.warn('[GoogleAuth] Sync error (continuing anyway):', e);
      } finally {
        setSyncing(false);
        setSyncStep('');
      }
      console.log('[GoogleAuth] Sync complete — navigating to main app.');

    } catch (error: unknown) {
      console.log('[GoogleAuth] Caught error:', error);
      if (isErrorWithCode(error)) {
        console.log('[GoogleAuth] Google error code:', error.code);
        switch (error.code) {
          case statusCodes.SIGN_IN_CANCELLED:
            console.log('[GoogleAuth] User cancelled sign-in.');
            return;
          case statusCodes.IN_PROGRESS:
            console.log('[GoogleAuth] Sign-in already in progress.');
            return;
          case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
            throw new Error(
              'Google Play Services are not available on this device. ' +
              'Please update or enable them and try again.'
            );
          default:
            throw error;
        }
      }
      // Axios or other errors — attach more context for the UI
      if (error instanceof Error) {
        console.log('[GoogleAuth] Non-Google error message:', error.message);
        // Check for network/backend errors and surface a clearer message
        const anyErr = error as any;
        if (anyErr.response) {
          console.log('[GoogleAuth] HTTP status:', anyErr.response.status);
          console.log('[GoogleAuth] HTTP data:', JSON.stringify(anyErr.response.data));
          throw new Error(`Server error ${anyErr.response.status}: ${anyErr.response.data?.message ?? anyErr.message}`);
        }
        if (anyErr.code === 'ECONNREFUSED' || anyErr.message?.includes('Network')) {
          throw new Error('Cannot reach server. Make sure the backend is running on port 8080.');
        }
      }
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setSession, setLoading, setSyncing, setSyncStep]);

  /**
   * Sign out from both Google and the app.
   * Clears the stored JWT so restoreSession will return null on next launch.
   */
  const signOut = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      await authService.logout();
      await GoogleSignin.signOut();
      resetSchedule();
      resetSleep();
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession, setLoading]);

  return { signIn, signOut };
}
