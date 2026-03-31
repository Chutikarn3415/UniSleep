import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, AntDesign } from '@expo/vector-icons';
import { useGoogleAuth } from '@hooks/useGoogleAuth';
import { useAuthStore } from '@store/authStore';
import { enterDemoMode } from '@/data/demoData';
import { useTheme, Theme } from '@/constants/themes';
import { useTranslation } from '@/constants/translations';

// ─── Decorative star positions (static — no randomness for RN snapshot safety) ─
const STARS = [
  { top:  '8%',  left: '12%',  size: 3 },
  { top: '12%',  left: '78%',  size: 2 },
  { top: '18%',  left: '45%',  size: 1.5 },
  { top: '25%',  left: '88%',  size: 2.5 },
  { top:  '6%',  left: '60%',  size: 2 },
  { top: '32%',  left: '20%',  size: 1.5 },
  { top: '15%',  left: '30%',  size: 2 },
  { top: '28%',  left: '65%',  size: 3 },
] as const;

// ─── Styles factory ───────────────────────────────────────────────────────────
function createStyles(theme: Theme) {
  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: theme.background,
    },
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 24,
      paddingTop: 12,
      paddingBottom: Platform.OS === 'ios' ? 8 : 16,
    },
    star: {
      position: 'absolute',
      backgroundColor: theme.textMuted,
      opacity: theme.isDark ? 0.6 : 0.25,
    },
    heroSection: { alignItems: 'center', marginTop: 16 },
    moonContainer: {
      width: 100, height: 100, borderRadius: 50,
      backgroundColor: theme.surface,
      alignItems: 'center', justifyContent: 'center',
      borderWidth: 1, borderColor: theme.border,
    },
    glowRing: {
      width: 120, height: 8, borderRadius: 60,
      backgroundColor: theme.primary,
      opacity: 0.25, marginTop: -4, marginBottom: 20,
      ...Platform.select({
        ios:     { shadowColor: theme.primaryLt, shadowOpacity: 0.8, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
        android: { elevation: 4 },
      }),
    },
    appName:  { fontSize: 42, fontWeight: '800', color: theme.text, letterSpacing: -1 },
    tagline:  { fontSize: 16, color: theme.textMuted, textAlign: 'center', marginTop: 8, lineHeight: 24 },
    pillsRow: { flexDirection: 'row', gap: 8 },
    pill: {
      paddingHorizontal: 12, paddingVertical: 6,
      borderRadius: 20,
      backgroundColor: theme.surface,
      borderWidth: 1, borderColor: theme.border,
    },
    pillText: { fontSize: 12, color: theme.textMuted, fontWeight: '500' },
    card: {
      width: '100%',
      backgroundColor: theme.surface,
      borderRadius: 20, padding: 24,
      borderWidth: 1, borderColor: theme.border,
      ...Platform.select({
        ios:     { shadowColor: '#000', shadowOpacity: theme.isDark ? 0.4 : 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
        android: { elevation: 8 },
      }),
    },
    cardTitle:    { fontSize: 22, fontWeight: '700', color: theme.text, marginBottom: 6 },
    cardSubtitle: { fontSize: 14, color: theme.textMuted, lineHeight: 20, marginBottom: 20 },
    errorBox: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: 'rgba(224, 92, 122, 0.12)',
      borderRadius: 10, padding: 12, marginBottom: 16,
      borderWidth: 1, borderColor: 'rgba(224, 92, 122, 0.3)',
    },
    errorText: { flex: 1, fontSize: 13, color: theme.error, lineHeight: 18 },
    googleBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
      backgroundColor: theme.primary,
      borderRadius: 14, height: 54, width: '100%',
      borderWidth: 1, borderColor: theme.primaryLt,
      ...Platform.select({
        ios:     { shadowColor: theme.primary, shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
        android: { elevation: 6 },
      }),
    },
    googleBtnDisabled: { opacity: 0.6 },
    googleIconWrap: {
      width: 28, height: 28, borderRadius: 14,
      backgroundColor: 'rgba(255,255,255,0.15)',
      alignItems: 'center', justifyContent: 'center',
    },
    googleBtnText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
    divider:     { flexDirection: 'row', alignItems: 'center', marginVertical: 14, gap: 10 },
    dividerLine: { flex: 1, height: 1, backgroundColor: theme.border },
    dividerText: { fontSize: 12, color: theme.textMuted },
    demoBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      borderRadius: 14, height: 48, width: '100%',
      borderWidth: 1, borderColor: theme.border,
      backgroundColor: 'transparent',
    },
    demoBtnText: { fontSize: 15, fontWeight: '500', color: theme.textMuted },
    demoHint: {
      fontSize: 11, color: theme.textMuted,
      textAlign: 'center', marginTop: 6, marginBottom: 4,
    },
    legalText: {
      fontSize: 11, color: theme.textMuted,
      textAlign: 'center', marginTop: 14, lineHeight: 16,
    },
    legalLink: { color: theme.textMuted, textDecorationLine: 'underline' },
    bottomHint: { fontSize: 12, color: theme.textMuted, marginBottom: 4 },
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function LoginScreen() {
  const theme = useTheme();
  const { t }  = useTranslation();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const { signIn }    = useGoogleAuth();
  const { isLoading } = useAuthStore();
  const [error, setError]       = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, [pulseAnim]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signIn();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const isBusy = isLoading || signingIn;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        {/* ── Decorative stars ── */}
        {STARS.map((star, i) => (
          <View
            key={i}
            style={[
              styles.star,
              { top: star.top, left: star.left, width: star.size, height: star.size, borderRadius: star.size / 2 },
            ]}
          />
        ))}

        {/* ── Top section ── */}
        <View style={styles.heroSection}>
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <View style={styles.moonContainer}>
              <Ionicons name="moon" size={64} color={theme.primaryLt} />
            </View>
          </Animated.View>
          <View style={styles.glowRing} />
          <Text style={styles.appName}>UniSleep</Text>
          <Text style={styles.tagline}>{t('login_tagline')}</Text>
        </View>

        {/* ── Feature pills ── */}
        <View style={styles.pillsRow}>
          {[t('login_pill_smart'), t('login_pill_class'), t('login_pill_holiday')].map((label) => (
            <View key={label} style={styles.pill}>
              <Text style={styles.pillText}>{label}</Text>
            </View>
          ))}
        </View>

        {/* ── Sign-in card ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('login_get_started')}</Text>
          <Text style={styles.cardSubtitle}>{t('login_card_sub')}</Text>

          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="warning-outline" size={16} color={theme.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.googleBtn, isBusy && styles.googleBtnDisabled]}
            onPress={handleGoogleSignIn}
            disabled={isBusy}
            activeOpacity={0.85}
          >
            {isBusy ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <View style={styles.googleIconWrap}>
                  <AntDesign name="google" size={20} color="#FFFFFF" />
                </View>
                <Text style={styles.googleBtnText}>{t('login_google')}</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={[styles.demoBtn, isBusy && styles.googleBtnDisabled]}
            onPress={enterDemoMode}
            disabled={isBusy}
            activeOpacity={0.75}
          >
            <Ionicons name="flask-outline" size={18} color={theme.textMuted} />
            <Text style={styles.demoBtnText}>{t('login_demo')}</Text>
          </TouchableOpacity>
          <Text style={styles.demoHint}>{t('login_demo_hint')}</Text>

          <Text style={styles.legalText}>
            {t('login_legal')}{' '}
            <Text style={styles.legalLink}>{t('login_terms')}</Text>
            {' & '}
            <Text style={styles.legalLink}>{t('login_privacy')}</Text>
          </Text>
        </View>

        {/* ── Bottom hint ── */}
        <Text style={styles.bottomHint}>
          {t('login_bottom_hint')}{' '}
          <Ionicons name="school-outline" size={13} color={theme.textMuted} />
        </Text>

      </View>
    </SafeAreaView>
  );
}
