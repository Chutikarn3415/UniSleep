import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Image,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { useAuthStore } from '@store/authStore';
import { useSleepStore } from '@store/sleepStore';
import { useScheduleStore } from '@store/scheduleStore';
import { authService } from '@services/authService';
import { userService } from '@services/userService';
import { sleepService } from '@services/sleepService';
import { useNotificationStore } from '@store/notificationStore';
import { useThemeStore } from '@store/themeStore';
import { useLanguageStore } from '@store/languageStore';
import { useTheme, Theme } from '@/constants/themes';
import { useTranslation } from '@/constants/translations';

// ─── Styles factory ───────────────────────────────────────────────────────────

function createStyles(theme: Theme) {
  return StyleSheet.create({
    safe:    { flex: 1, backgroundColor: theme.background },
    scroll:  { flex: 1 },
    content: { paddingHorizontal: 20, paddingBottom: 20 },

    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingTop: 24, paddingBottom: 20,
    },
    title:          { fontSize: 28, fontWeight: '800', color: theme.text, letterSpacing: -0.3 },
    saveBtn:        { backgroundColor: theme.primary, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8, minWidth: 72, alignItems: 'center' },
    saveBtnDisabled:{ opacity: 0.6 },
    saveBtnText:    { color: '#fff', fontWeight: '700', fontSize: 14 },

    profileCard: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: theme.surface, borderRadius: 20,
      borderWidth: 1, borderColor: theme.border,
      padding: 16, marginBottom: 24, gap: 14,
    },
    avatar:         { width: 60, height: 60, borderRadius: 30 },
    avatarFallback: { width: 60, height: 60, borderRadius: 30, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' },
    avatarInitials: { fontSize: 22, fontWeight: '700', color: '#fff' },
    profileInfo:    { flex: 1 },
    profileName:    { fontSize: 17, fontWeight: '700', color: theme.text, marginBottom: 3 },
    profileEmail:   { fontSize: 13, color: theme.textMuted },
    demoBadge:      { alignSelf: 'flex-start', marginTop: 6, backgroundColor: 'rgba(224,92,122,0.18)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
    demoBadgeText:  { fontSize: 11, color: theme.error, fontWeight: '700' },

    section:      { marginBottom: 20 },
    sectionTitle: { fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, marginBottom: 10, paddingLeft: 4 },
    sectionCard:  { backgroundColor: theme.surface, borderRadius: 16, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },

    settingRow:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, justifyContent: 'space-between' },
    settingLeft:   { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
    settingIconWrap: {
      width: 32, height: 32, borderRadius: 8,
      backgroundColor: theme.isDark ? 'rgba(123,79,175,0.18)' : 'rgba(107,63,168,0.10)',
      alignItems: 'center', justifyContent: 'center',
    },
    settingLabel:  { fontSize: 15, color: theme.text, fontWeight: '500' },
    settingValue:  { fontSize: 14, color: theme.textMuted, fontWeight: '600' },
    rowDivider:    { height: 1, backgroundColor: theme.border, marginHorizontal: 16 },

    stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    stepBtn: {
      width: 32, height: 32, borderRadius: 16,
      backgroundColor: theme.border, alignItems: 'center', justifyContent: 'center',
    },
    stepBtnText: { fontSize: 20, color: theme.text, lineHeight: 24, fontWeight: '600' },
    stepValue:   { fontSize: 16, fontWeight: '700', color: theme.text, minWidth: 42, textAlign: 'center' },

    notifHint: { fontSize: 11, color: theme.textMuted, lineHeight: 17, paddingHorizontal: 4, marginTop: -10, marginBottom: 12 },

    langRow: {
      flexDirection: 'row', gap: 10,
      paddingHorizontal: 16, paddingVertical: 14,
    },
    langBtn: {
      flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      paddingVertical: 10, borderRadius: 12, borderWidth: 1.5,
    },
    langBtnText: { fontSize: 14, fontWeight: '600' },

    signOutBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
      backgroundColor: 'rgba(224,92,122,0.10)',
      borderRadius: 16, borderWidth: 1, borderColor: 'rgba(224,92,122,0.30)',
      paddingVertical: 16, marginTop: 8,
    },
    signOutText: { fontSize: 16, fontWeight: '700', color: theme.error },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center' },
    pickerCard: {
      backgroundColor: theme.surface, borderRadius: 24, borderWidth: 1, borderColor: theme.border,
      padding: 28, width: 280, alignItems: 'center',
    },
    pickerTitle:  { fontSize: 17, fontWeight: '700', color: theme.text, marginBottom: 24 },
    pickerRow:    { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 8 },
    pickerCol:    { alignItems: 'center', gap: 4 },
    pickerArrow:  { padding: 6 },
    pickerNum:    { fontSize: 48, fontWeight: '800', color: theme.text, width: 80, textAlign: 'center', lineHeight: 56 },
    pickerColon:  { fontSize: 40, fontWeight: '800', color: theme.textMuted, marginTop: -8 },
    pickerHint:   { fontSize: 11, color: theme.textMuted, marginBottom: 20 },
    pickerBtns:   { flexDirection: 'row', gap: 12, width: '100%' },
    pickerCancelBtn:  { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: theme.border, alignItems: 'center' },
    pickerCancelText: { color: theme.textMuted, fontWeight: '600', fontSize: 15 },
    pickerConfirmBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: theme.primary, alignItems: 'center' },
    pickerConfirmText:{ color: '#fff', fontWeight: '700', fontSize: 15 },
  });
}

// ─── Time Picker Modal ────────────────────────────────────────────────────────

interface TimePickerProps {
  visible:   boolean;
  title:     string;
  value:     string;
  onConfirm: (v: string) => void;
  onDismiss: () => void;
  styles:    ReturnType<typeof createStyles>;
  theme:     Theme;
}

function TimePickerModal({ visible, title, value, onConfirm, onDismiss, styles, theme }: TimePickerProps) {
  const [hour,   setHour]   = useState(0);
  const [minute, setMinute] = useState(0);
  const { t } = useTranslation();

  useEffect(() => {
    if (visible) {
      const [h, m] = value.split(':').map(Number);
      setHour(h); setMinute(m);
    }
  }, [visible, value]);

  const fmt = (n: number) => String(n).padStart(2, '0');
  const adjMinute = (delta: number) => setMinute((m) => (m + delta + 60) % 60);
  const adjHour   = (delta: number) => setHour((h) => (h + delta + 24) % 24);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onDismiss}>
        <TouchableOpacity activeOpacity={1} style={styles.pickerCard}>
          <Text style={styles.pickerTitle}>{title}</Text>
          <View style={styles.pickerRow}>
            <View style={styles.pickerCol}>
              <TouchableOpacity onPress={() => adjHour(1)}  style={styles.pickerArrow}><Ionicons name="chevron-up"   size={26} color={theme.primaryLt} /></TouchableOpacity>
              <Text style={styles.pickerNum}>{fmt(hour)}</Text>
              <TouchableOpacity onPress={() => adjHour(-1)} style={styles.pickerArrow}><Ionicons name="chevron-down" size={26} color={theme.primaryLt} /></TouchableOpacity>
            </View>
            <Text style={styles.pickerColon}>:</Text>
            <View style={styles.pickerCol}>
              <TouchableOpacity onPress={() => adjMinute(15)}  style={styles.pickerArrow}><Ionicons name="chevron-up"   size={26} color={theme.primaryLt} /></TouchableOpacity>
              <Text style={styles.pickerNum}>{fmt(minute)}</Text>
              <TouchableOpacity onPress={() => adjMinute(-15)} style={styles.pickerArrow}><Ionicons name="chevron-down" size={26} color={theme.primaryLt} /></TouchableOpacity>
            </View>
          </View>
          <Text style={styles.pickerHint}>{t('picker_step_hint')}</Text>
          <View style={styles.pickerBtns}>
            <TouchableOpacity style={styles.pickerCancelBtn} onPress={onDismiss}>
              <Text style={styles.pickerCancelText}>{t('cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickerConfirmBtn} onPress={() => onConfirm(`${fmt(hour)}:${fmt(minute)}`)}>
              <Text style={styles.pickerConfirmText}>{t('set_btn')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

// ─── Section wrapper ──────────────────────────────────────────────────────────

function Section({ title, children, styles }: {
  title: string; children: React.ReactNode; styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionCard}>{children}</View>
    </View>
  );
}

function SettingRow({
  icon, label, value, onPress, children, styles, theme,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value?: string;
  onPress?: () => void;
  children?: React.ReactNode;
  styles: ReturnType<typeof createStyles>;
  theme: Theme;
}) {
  return (
    <TouchableOpacity
      style={styles.settingRow}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress && !children}
    >
      <View style={styles.settingLeft}>
        <View style={styles.settingIconWrap}>
          <Ionicons name={icon} size={17} color={theme.primaryLt} />
        </View>
        <Text style={styles.settingLabel}>{label}</Text>
      </View>
      {value !== undefined && <Text style={styles.settingValue}>{value}</Text>}
      {children}
      {onPress && !children && (
        <Ionicons name="chevron-forward" size={16} color={theme.border} />
      )}
    </TouchableOpacity>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const theme  = useTheme();
  const { t }  = useTranslation();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const { user, setUser, clearSession, isDemoMode } = useAuthStore();
  const { setTodayPlan, setWeeklyPlans, resetStore: resetSleep } = useSleepStore();
  const resetSchedule = useScheduleStore((s) => s.resetStore);

  const [targetSleep, setTargetSleep] = useState(user?.targetSleepHours ?? 8);
  const [weekdayWake, setWeekdayWake] = useState(user?.weekdayWakeTime   ?? '07:00');
  const [weekendWake, setWeekendWake] = useState(user?.weekendWakeTime   ?? '08:30');

  const { eventReminders, setEventReminders, bedtimeReminder, setBedtimeReminder, morningAlarm, setMorningAlarm } = useNotificationStore();
  const { isDarkMode, toggleTheme } = useThemeStore();
  const { language, setLanguage }   = useLanguageStore();

  useEffect(() => {
    if (user) {
      setTargetSleep(user.targetSleepHours);
      setWeekdayWake(user.weekdayWakeTime);
      setWeekendWake(user.weekendWakeTime);
    }
  }, [user]);

  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerTarget,  setPickerTarget]  = useState<'weekday' | 'weekend'>('weekday');
  const [isSaving, setIsSaving] = useState(false);

  const isDirty =
    targetSleep !== (user?.targetSleepHours ?? 8) ||
    weekdayWake !== (user?.weekdayWakeTime   ?? '07:00') ||
    weekendWake !== (user?.weekendWakeTime   ?? '08:30');

  const openPicker = (target: 'weekday' | 'weekend') => {
    setPickerTarget(target);
    setPickerVisible(true);
  };

  const handlePickerConfirm = (v: string) => {
    if (pickerTarget === 'weekday') setWeekdayWake(v);
    else setWeekendWake(v);
    setPickerVisible(false);
  };

  const adjSleep = (delta: number) =>
    setTargetSleep((h) => Math.min(10, Math.max(6, parseFloat((h + delta).toFixed(1)))));

  const handleSave = async () => {
    if (isDemoMode) {
      Alert.alert('Demo Mode', t('demo_save_alert'));
      return;
    }
    setIsSaving(true);
    try {
      const updated = await userService.updatePreferences({
        weekdayWakeTime: weekdayWake, weekendWakeTime: weekendWake, targetSleepHours: targetSleep,
      });
      setUser(updated);
      await sleepService.generatePlan().catch(() => {});
      const today   = new Date().toISOString().split('T')[0];
      const weekEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const [todayPlan, weeklyPlans] = await Promise.all([
        sleepService.getTodayPlan().catch(() => null),
        sleepService.getWeeklyPlans(today, weekEnd).catch(() => []),
      ]);
      if (todayPlan)   setTodayPlan(todayPlan);
      if (weeklyPlans) setWeeklyPlans(weeklyPlans);
      Alert.alert(t('saved_title'), t('prefs_saved_msg'));
    } catch {
      Alert.alert(t('error_title'), t('save_error_msg'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(t('sign_out_title'), t('sign_out_confirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('sign_out'),
        style: 'destructive',
        onPress: async () => {
          try { await GoogleSignin.signOut(); } catch { /* ignore */ }
          await authService.logout().catch(() => {});
          resetSchedule();
          resetSleep();
          clearSession();
        },
      },
    ]);
  };

  const fmt12 = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    const p = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${p}`;
  };

  const initials = user?.name
    ? user.name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <TimePickerModal
        visible={pickerVisible}
        title={pickerTarget === 'weekday' ? t('weekday_picker_title') : t('weekend_picker_title')}
        value={pickerTarget === 'weekday' ? weekdayWake : weekendWake}
        onConfirm={handlePickerConfirm}
        onDismiss={() => setPickerVisible(false)}
        styles={styles}
        theme={theme}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── Header ── */}
        <View style={styles.header}>
          <Text style={styles.title}>{t('settings_title')}</Text>
          {isDirty && (
            <TouchableOpacity
              style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={isSaving}
            >
              {isSaving
                ? <ActivityIndicator size="small" color="#fff" />
                : <Text style={styles.saveBtnText}>{t('save_btn')}</Text>}
            </TouchableOpacity>
          )}
        </View>

        {/* ── Profile card ── */}
        <View style={styles.profileCard}>
          {user?.photoUrl ? (
            <Image source={{ uri: user.photoUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>
          )}
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name ?? 'Guest'}</Text>
            <Text style={styles.profileEmail}>{user?.email ?? ''}</Text>
            {isDemoMode && (
              <View style={styles.demoBadge}>
                <Text style={styles.demoBadgeText}>{t('demo_mode_label')}</Text>
              </View>
            )}
          </View>
        </View>

        {/* ── Sleep Preferences ── */}
        <Section title={t('pref_sleep')} styles={styles}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIconWrap}>
                <Ionicons name="moon-outline" size={17} color={theme.primaryLt} />
              </View>
              <Text style={styles.settingLabel}>{t('target_sleep')}</Text>
            </View>
            <View style={styles.stepperRow}>
              <TouchableOpacity onPress={() => adjSleep(-0.5)} style={styles.stepBtn}>
                <Text style={styles.stepBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.stepValue}>{targetSleep.toFixed(1)}h</Text>
              <TouchableOpacity onPress={() => adjSleep(0.5)} style={styles.stepBtn}>
                <Text style={styles.stepBtnText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.rowDivider} />
          <SettingRow icon="sunny-outline"        label={t('weekday_wake')} value={fmt12(weekdayWake)} onPress={() => openPicker('weekday')} styles={styles} theme={theme} />
          <View style={styles.rowDivider} />
          <SettingRow icon="partly-sunny-outline" label={t('weekend_wake')} value={fmt12(weekendWake)} onPress={() => openPicker('weekend')} styles={styles} theme={theme} />
        </Section>

        {/* ── Notifications ── */}
        <Section title={t('notif_section')} styles={styles}>
          <SettingRow icon="calendar-outline"       label={t('event_reminders')} styles={styles} theme={theme}>
            <Switch value={eventReminders} onValueChange={setEventReminders} trackColor={{ false: theme.border, true: theme.primaryLt }} thumbColor={eventReminders ? theme.primary : theme.textMuted} />
          </SettingRow>
          <View style={styles.rowDivider} />
          <SettingRow icon="notifications-outline"  label={t('bedtime_reminder')} styles={styles} theme={theme}>
            <Switch value={bedtimeReminder} onValueChange={setBedtimeReminder} trackColor={{ false: theme.border, true: theme.primaryLt }} thumbColor={bedtimeReminder ? theme.primary : theme.textMuted} />
          </SettingRow>
          <View style={styles.rowDivider} />
          <SettingRow icon="alarm-outline"          label={t('morning_alarm')} styles={styles} theme={theme}>
            <Switch value={morningAlarm} onValueChange={setMorningAlarm} trackColor={{ false: theme.border, true: theme.primaryLt }} thumbColor={morningAlarm ? theme.primary : theme.textMuted} />
          </SettingRow>
        </Section>
        <Text style={styles.notifHint}>{t('notif_hint')}</Text>

        {/* ── Appearance ── */}
        <Section title={t('appearance_section')} styles={styles}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={styles.settingIconWrap}>
                <Ionicons name={isDarkMode ? 'moon-outline' : 'sunny-outline'} size={17} color={theme.primaryLt} />
              </View>
              <Text style={styles.settingLabel}>{t('dark_mode')}</Text>
            </View>
            <Switch
              value={isDarkMode}
              onValueChange={toggleTheme}
              trackColor={{ false: theme.border, true: theme.primaryLt }}
              thumbColor={isDarkMode ? theme.primary : theme.textMuted}
            />
          </View>
        </Section>

        {/* ── Language ── */}
        <Section title={t('language_section')} styles={styles}>
          <View style={styles.langRow}>
            <TouchableOpacity
              style={[
                styles.langBtn,
                { borderColor: language === 'en' ? theme.primaryLt : theme.border,
                  backgroundColor: language === 'en' ? theme.primary : 'transparent' },
              ]}
              onPress={() => setLanguage('en')}
              activeOpacity={0.75}
            >
              <Text style={[styles.langBtnText, { color: language === 'en' ? '#fff' : theme.textMuted }]}>
                🇬🇧  {t('lang_english')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.langBtn,
                { borderColor: language === 'th' ? theme.primaryLt : theme.border,
                  backgroundColor: language === 'th' ? theme.primary : 'transparent' },
              ]}
              onPress={() => setLanguage('th')}
              activeOpacity={0.75}
            >
              <Text style={[styles.langBtnText, { color: language === 'th' ? '#fff' : theme.textMuted }]}>
                🇹🇭  {t('lang_thai')}
              </Text>
            </TouchableOpacity>
          </View>
        </Section>

        {/* ── About ── */}
        <Section title={t('about_section')} styles={styles}>
          <SettingRow icon="information-circle-outline" label={t('version_label')} styles={styles} theme={theme}>
            <Text style={styles.settingValue}>1.0.0</Text>
          </SettingRow>
        </Section>

        {/* ── Sign Out ── */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={20} color={theme.error} />
          <Text style={styles.signOutText}>{t('sign_out')}</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}
