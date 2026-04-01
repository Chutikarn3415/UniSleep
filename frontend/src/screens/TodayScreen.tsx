import React, { useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useAuthStore } from '@store/authStore';
import { useSleepStore } from '@store/sleepStore';
import { useScheduleStore } from '@store/scheduleStore';
import type { ClassItem, MainTabParamList, Task } from '@/types';
import { useTheme, Theme } from '@/constants/themes';
import { useTranslation } from '@/constants/translations';
import SleepLogModal from '@components/SleepLogModal';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const JS_DOW = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'] as const;

function isoToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function dateOffset(days: number): string {
  const d = new Date(); d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function fmt12(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const p = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2,'0')} ${p}`;
}
function timeUntil(bedtime: string): string {
  const now = new Date();
  const [bh, bm] = bedtime.split(':').map(Number);
  const bed = new Date(); bed.setHours(bh, bm, 0, 0);
  if (bed <= now) bed.setDate(bed.getDate() + 1);
  const ms = bed.getTime() - now.getTime();
  const dh = Math.floor(ms / 3600000);
  const dm = Math.floor((ms % 3600000) / 60000);
  if (dh === 0) return `in ${dm}m`;
  if (dm === 0) return `in ${dh}h`;
  return `in ${dh}h ${dm}m`;
}

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DOW_NAMES   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function fmtEventDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return `${DOW_NAMES[d.getDay()]}, ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`;
}

const PRIORITY_COLOR: Record<string, string> = {
  HIGH: '#E05C7A', MEDIUM: '#f39c12', LOW: '#2ecc71',
};

// ─── Sleep Impact helpers ─────────────────────────────────────────────────────

function calcSleepImpact(
  startTime: string,
  targetSleepHours: number,
): { bedStr: string; severity: 'green' | 'yellow' | 'red' } {
  const [evH, evM] = startTime.split(':').map(Number);
  const bedMins = evH * 60 + evM - 60 - Math.round(targetSleepHours * 60);
  const norm = ((bedMins % 1440) + 1440) % 1440;
  const bH = Math.floor(norm / 60), bM = norm % 60;
  const bedStr = fmt12(`${String(bH).padStart(2, '0')}:${String(bM).padStart(2, '0')}`);
  const severity: 'green' | 'yellow' | 'red' = norm < 360 ? 'red' : norm >= 1380 ? 'yellow' : 'green';
  return { bedStr, severity };
}

const IMPACT_COLORS = {
  green:  { bg: 'rgba(46,204,113,0.12)',  text: '#2ecc71', border: 'rgba(46,204,113,0.25)' },
  yellow: { bg: 'rgba(243,156,18,0.12)',  text: '#f39c12', border: 'rgba(243,156,18,0.25)' },
  red:    { bg: 'rgba(231,76,60,0.12)',   text: '#e74c3c', border: 'rgba(231,76,60,0.25)' },
};

function SleepImpactBadge({ bedStr, severity, sleepByLabel }: {
  bedStr: string; severity: 'green' | 'yellow' | 'red'; sleepByLabel: string;
}) {
  const emoji = severity === 'green' ? '😴' : severity === 'yellow' ? '⚠️' : '🚨';
  const c = IMPACT_COLORS[severity];
  return (
    <View style={[impactBadge.wrap, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={[impactBadge.text, { color: c.text }]}>{emoji} {sleepByLabel} {bedStr}</Text>
    </View>
  );
}
const impactBadge = StyleSheet.create({
  wrap: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start', marginTop: 6 },
  text: { fontSize: 11, fontWeight: '700' },
});

// ─── Critical Alert Banner ────────────────────────────────────────────────────

function CriticalAlertBanner({ event, targetSleepHours }: {
  event: ClassItem; targetSleepHours: number;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();

  const [evH, evM] = event.startTime.split(':').map(Number);
  const depMins = evH * 60 + evM - 60;
  const depH    = Math.floor(((depMins + 1440) % 1440) / 60);
  const depM    = ((depMins + 1440) % 1440) % 60;
  const bedMins = depMins - Math.round(targetSleepHours * 60);
  const normBed = ((bedMins % 1440) + 1440) % 1440;
  const bedH    = Math.floor(normBed / 60);
  const bedMm   = normBed % 60;

  const isToday    = event.eventDate === isoToday();
  const dateLabel  = isToday ? t('label_today') : t('label_tomorrow');
  const eventTimeFmt = fmt12(event.startTime);
  const depFmt       = fmt12(`${String(depH).padStart(2,'0')}:${String(depM).padStart(2,'0')}`);
  const bedFmt       = fmt12(`${String(bedH).padStart(2,'0')}:${String(bedMm).padStart(2,'0')}`);

  const severity    = normBed < 360 ? 'red' : normBed >= 1380 ? 'yellow' : 'green';
  const borderColor = severity === 'red' ? '#E05C7A' : severity === 'yellow' ? '#f39c12' : '#2ecc71';
  const bgColor     = severity === 'red'
    ? 'rgba(224,92,122,0.12)' : severity === 'yellow'
    ? 'rgba(243,156,18,0.12)' : 'rgba(46,204,113,0.10)';

  return (
    <TouchableOpacity
      style={[alertStyles.card, { borderColor, backgroundColor: bgColor }]}
      onPress={() => navigation.navigate('SleepPlan')}
      activeOpacity={0.82}
    >
      <View style={alertStyles.iconWrap}>
        <Ionicons name="warning" size={18} color={borderColor} />
      </View>
      <View style={alertStyles.body}>
        <Text style={[alertStyles.title, { color: borderColor }]}>{t('critical_alert')}</Text>
        <Text style={[alertStyles.line, { color: theme.text }]} numberOfLines={2}>
          <Text style={alertStyles.bold}>{event.name}</Text>
          {` ${dateLabel} at ${eventTimeFmt}`}
          {` → ${t('leave_by')} ${depFmt}`}
          {` → ${isToday ? t('sleep_now_by') : t('sleep_tonight_by')} `}
          <Text style={[alertStyles.bold, { color: borderColor }]}>{bedFmt}</Text>
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={14} color={borderColor} style={{ marginTop: 2 }} />
    </TouchableOpacity>
  );
}

const alertStyles = StyleSheet.create({
  card:     { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 14, gap: 10 },
  iconWrap: { marginTop: 1 },
  body:     { flex: 1 },
  title:    { fontSize: 11, fontWeight: '800', letterSpacing: 0.5, marginBottom: 3 },
  line:     { fontSize: 13, lineHeight: 18 },
  bold:     { fontWeight: '700' },
});

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ text, icon, theme }: {
  text: string; icon: React.ComponentProps<typeof Ionicons>['name']; theme: Theme;
}) {
  return (
    <View style={[scRow.row, { marginTop: 24, marginBottom: 10 }]}>
      <Ionicons name={icon} size={13} color={theme.textMuted} />
      <Text style={[scRow.text, { color: theme.textMuted }]}>{text}</Text>
    </View>
  );
}
const scRow = StyleSheet.create({
  row:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
});

// ─── Styles factory ───────────────────────────────────────────────────────────

function createStyles(theme: Theme) {
  return StyleSheet.create({
    safe:    { flex: 1, backgroundColor: theme.background },
    scroll:  { flex: 1 },
    content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20 },

    header:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    greeting: { fontSize: 24, fontWeight: '700', color: theme.text },
    dateText: { fontSize: 13, color: theme.textMuted, marginTop: 2 },
    moonBadge: {
      width: 44, height: 44, borderRadius: 22,
      backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border,
      alignItems: 'center', justifyContent: 'center',
    },

    bedtimeCard: {
      backgroundColor: theme.primary, borderRadius: 20, padding: 20,
      ...Platform.select({
        ios:     { shadowColor: theme.primary, shadowOpacity: 0.6, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
        android: { elevation: 8 },
      }),
    },
    bedtimeTop:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
    bedtimeLeft:     { flex: 1 },
    bedtimeLabel:    { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.65)', letterSpacing: 1.2 },
    bedtimeTime:     { fontSize: 48, fontWeight: '800', color: '#fff', lineHeight: 56, letterSpacing: -1 },
    bedtimeCountdown:{ fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
    moonCircle: {
      width: 72, height: 72, borderRadius: 36,
      backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center', justifyContent: 'center',
    },

    chipRow:       { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    chip: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: 'rgba(255,255,255,0.12)',
      borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5,
    },
    chipText:     { fontSize: 12, color: 'rgba(255,255,255,0.8)', fontWeight: '500' },
    conflictChip: { backgroundColor: 'rgba(243,156,18,0.15)' },
    conflictBanner: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: 'rgba(243,156,18,0.15)',
      borderRadius: 10, padding: 10, marginTop: 12,
      borderWidth: 1, borderColor: 'rgba(243,156,18,0.3)',
    },
    conflictText: { flex: 1, fontSize: 12, color: theme.warning, lineHeight: 16 },

    emptyCard: {
      backgroundColor: theme.surface, borderRadius: 20,
      borderWidth: 1, borderColor: theme.border,
      padding: 32, alignItems: 'center', gap: 10,
    },
    emptyCardText: { fontSize: 14, color: theme.textMuted },

    reasonRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 8 },
    reasonDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.primaryLt, marginTop: 5 },
    reasonText:{ flex: 1, fontSize: 13, color: theme.textMuted, lineHeight: 18 },

    classCard: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: theme.surface, borderRadius: 14,
      borderWidth: 1, borderColor: theme.border,
      marginBottom: 8, overflow: 'hidden',
    },
    classAccent:   { width: 4, alignSelf: 'stretch', backgroundColor: theme.primaryLt },
    classTimes:    { paddingHorizontal: 12, paddingVertical: 14, alignItems: 'flex-end', minWidth: 76 },
    classStart:    { fontSize: 13, fontWeight: '600', color: theme.text },
    classEnd:      { fontSize: 11, color: theme.textMuted, marginTop: 2 },
    classInfo:     { flex: 1, paddingVertical: 14, paddingRight: 14 },
    className:     { fontSize: 14, fontWeight: '600', color: theme.text },
    classDuration: { fontSize: 11, color: theme.textMuted, marginTop: 2 },

    taskCard: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: theme.surface, borderRadius: 14,
      borderWidth: 1, borderColor: theme.border,
      padding: 14, marginBottom: 8, gap: 12,
    },
    priorityDot:      { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
    taskBody:         { flex: 1 },
    taskTitle:        { fontSize: 14, fontWeight: '500', color: theme.text, marginBottom: 4 },
    taskMeta:         { flexDirection: 'row', alignItems: 'center', gap: 10 },
    taskDue:          { fontSize: 12, fontWeight: '500' },
    taskHourChip:     { flexDirection: 'row', alignItems: 'center', gap: 3 },
    taskHourText:     { fontSize: 11, color: theme.textMuted },
    priorityBadge:    { borderRadius: 6, borderWidth: 1, paddingHorizontal: 7, paddingVertical: 2 },
    priorityBadgeText:{ fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },

    emptySection: {
      backgroundColor: theme.surface, borderRadius: 14,
      borderWidth: 1, borderColor: theme.border,
      padding: 20, alignItems: 'center',
    },
    emptySectionText: { fontSize: 13, color: theme.textMuted },

    insightCard: {
      backgroundColor: theme.surface, borderRadius: 14,
      borderWidth: 1, borderColor: theme.border,
      padding: 14, marginBottom: 8,
    },
    insightRow:      { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
    insightEventName:{ flex: 1, fontSize: 13, fontWeight: '600', color: theme.text },
    insightDate: {
      fontSize: 11, color: theme.textMuted,
      backgroundColor: theme.isDark ? 'rgba(123,79,175,0.10)' : 'rgba(107,63,168,0.08)',
      paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6,
    },
    insightText: { fontSize: 13, lineHeight: 18 },
    insightBold: { fontWeight: '700' },

    logBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: 'rgba(255,255,255,0.18)',
      borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7,
      alignSelf: 'flex-start', marginTop: 12,
    },
    logBtnText: { fontSize: 13, fontWeight: '700', color: '#fff' },

    loggedBadge: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: 'rgba(46,204,113,0.25)',
      borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5,
      marginTop: 12, alignSelf: 'flex-start',
    },
    loggedBadgeText: { fontSize: 12, fontWeight: '700', color: '#2ecc71' },

    yesterdayPrompt: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      backgroundColor: theme.surface, borderRadius: 14,
      borderWidth: 1, borderColor: theme.border,
      padding: 14, marginTop: 14,
    },
    yesterdayText: { flex: 1, fontSize: 13, color: theme.textMuted },
    yesterdayBtn: {
      backgroundColor: theme.primary, borderRadius: 10,
      paddingHorizontal: 12, paddingVertical: 6,
    },
    yesterdayBtnText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  });
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function TodayScreen() {
  const theme  = useTheme();
  const { t, formatDate } = useTranslation();
  const s      = useMemo(() => createStyles(theme), [theme]);

  const { user }    = useAuthStore();
  const { todayPlan, sleepLogs }  = useSleepStore();
  const { classes, tasks } = useScheduleStore();

  const [logModalVisible, setLogModalVisible]   = useState(false);
  const [logTargetDate,   setLogTargetDate]     = useState<string>('');

  const todayDateStr = isoToday();
  const todayDow     = JS_DOW[new Date().getDay()];
  const targetSleepHours = user?.targetSleepHours ?? 7.5;

  const todayClasses = [...classes]
    .filter(c => c.isRecurring === true && c.dayOfWeek === todayDow)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const todayEvents = [...classes]
    .filter(c => c.isRecurring === false && c.eventDate === todayDateStr)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const upcomingEvents = [...classes]
    .filter(c => c.isRecurring === false && !!c.eventDate && c.eventDate > todayDateStr)
    .sort((a, b) => {
      const dc = (a.eventDate ?? '').localeCompare(b.eventDate ?? '');
      return dc !== 0 ? dc : a.startTime.localeCompare(b.startTime);
    })
    .slice(0, 3);

  const dueSoon = tasks
    .filter(tk => tk.dueDate === todayDateStr || tk.dueDate === dateOffset(1))
    .sort((a, b) => {
      const order = { HIGH: 0, MEDIUM: 1, LOW: 2 };
      return order[a.priority] - order[b.priority];
    });

  const criticalEvent = [...classes]
    .filter(c => !c.isRecurring && !!c.eventDate &&
      c.eventDate >= todayDateStr && c.eventDate <= dateOffset(1))
    .sort((a, b) => {
      const dc = (a.eventDate ?? '').localeCompare(b.eventDate ?? '');
      return dc !== 0 ? dc : a.startTime.localeCompare(b.startTime);
    })[0] ?? null;

  const firstName = user?.name?.split(' ')[0] ?? 'there';

  const hour = new Date().getHours();
  const greetKey = hour < 12 ? 'greet_morning' : hour < 17 ? 'greet_afternoon' : 'greet_evening';

  const sleepByLabel = t('sleep_by_badge');

  const yesterdayStr = dateOffset(-1);
  const todayLog     = sleepLogs.find((l) => l.date === todayDateStr) ?? null;
  const yesterdayLog = sleepLogs.find((l) => l.date === yesterdayStr) ?? null;

  const openLogModal = (date: string) => {
    setLogTargetDate(date);
    setLogModalVisible(true);
  };

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        {/* ── Header ── */}
        <View style={s.header}>
          <View>
            <Text style={s.greeting}>{t(greetKey as any)}, {firstName}</Text>
            <Text style={s.dateText}>{formatDate(new Date())}</Text>
          </View>
          <View style={s.moonBadge}>
            <Ionicons name="moon" size={22} color={theme.primaryLt} />
          </View>
        </View>

        {/* ── Critical Event Alert Banner ── */}
        {criticalEvent && (
          <CriticalAlertBanner event={criticalEvent} targetSleepHours={targetSleepHours} />
        )}

        {/* ── Bedtime Card ── */}
        {todayPlan ? (
          <View style={s.bedtimeCard}>
            <View style={s.bedtimeTop}>
              <View style={s.bedtimeLeft}>
                <Text style={s.bedtimeLabel}>{t('tonight_bedtime')}</Text>
                <Text style={s.bedtimeTime}>{fmt12(todayPlan.recommendedBedtime)}</Text>
                <Text style={s.bedtimeCountdown}>{timeUntil(todayPlan.recommendedBedtime)}</Text>
              </View>
              <View style={s.moonCircle}>
                <Ionicons name="moon" size={38} color="#fff" />
              </View>
            </View>
            <View style={s.chipRow}>
              <View style={s.chip}>
                <Ionicons name="alarm-outline" size={13} color={theme.textMuted} />
                <Text style={s.chipText}>{t('wake_prefix')} {fmt12(todayPlan.wakeTime)}</Text>
              </View>
              <View style={s.chip}>
                <Ionicons name="bed-outline" size={13} color={theme.textMuted} />
                <Text style={s.chipText}>{todayPlan.expectedHours}{t('hours_sleep_suffix')}</Text>
              </View>
              {todayPlan.hasConflict && (
                <View style={[s.chip, s.conflictChip]}>
                  <Ionicons name="warning-outline" size={13} color={theme.warning} />
                  <Text style={[s.chipText, { color: theme.warning }]}>{t('conflict_label')}</Text>
                </View>
              )}
            </View>
            {todayPlan.hasConflict && (
              <View style={s.conflictBanner}>
                <Ionicons name="warning-outline" size={15} color={theme.warning} />
                <Text style={s.conflictText}>{t('conflict_detail')}</Text>
              </View>
            )}
            {todayLog ? (
              <View style={s.loggedBadge}>
                <Ionicons name="checkmark-circle" size={14} color="#2ecc71" />
                <Text style={s.loggedBadgeText}>{t('sleep_logged')}</Text>
              </View>
            ) : (
              <TouchableOpacity style={s.logBtn} onPress={() => openLogModal(todayDateStr)}>
                <Ionicons name="moon-outline" size={14} color="#fff" />
                <Text style={s.logBtnText}>{t('log_sleep')}</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={s.emptyCard}>
            <Ionicons name="moon-outline" size={32} color={theme.textMuted} />
            <Text style={s.emptyCardText}>{t('no_plan_yet')}</Text>
          </View>
        )}

        {/* ── Yesterday sleep prompt ── */}
        {!yesterdayLog && todayPlan && (
          <View style={s.yesterdayPrompt}>
            <Ionicons name="moon-outline" size={18} color={theme.textMuted} />
            <Text style={s.yesterdayText}>{t('log_last_night')}</Text>
            <TouchableOpacity style={s.yesterdayBtn} onPress={() => openLogModal(yesterdayStr)}>
              <Text style={s.yesterdayBtnText}>{t('log_yesterday_btn')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Reasons ── */}
        {(todayPlan?.reasons?.length ?? 0) > 0 && (
          <>
            <SectionLabel text={t('why_this_time')} icon="information-circle-outline" theme={theme} />
            {todayPlan!.reasons.map((r) => (
              <View key={r.key} style={s.reasonRow}>
                <View style={s.reasonDot} />
                <Text style={s.reasonText}>{r.detail}</Text>
              </View>
            ))}
          </>
        )}

        {/* ── Today's Classes ── */}
        <SectionLabel text={t('todays_classes')} icon="school-outline" theme={theme} />
        {todayClasses.length > 0 ? (
          todayClasses.map(c => (
            <View key={c.id} style={s.classCard}>
              <View style={s.classAccent} />
              <View style={s.classTimes}>
                <Text style={s.classStart}>{fmt12(c.startTime)}</Text>
                <Text style={s.classEnd}>{fmt12(c.endTime)}</Text>
              </View>
              <View style={s.classInfo}>
                <Text style={s.className}>{c.name}</Text>
                <Text style={s.classDuration}>{c.startTime} – {c.endTime}</Text>
              </View>
            </View>
          ))
        ) : (
          <View style={s.emptySection}>
            <Text style={s.emptySectionText}>{t('no_classes_today')}</Text>
          </View>
        )}

        {/* ── Today's Events ── */}
        {todayEvents.length > 0 && (
          <>
            <SectionLabel text={t('todays_events')} icon="calendar-outline" theme={theme} />
            {todayEvents.map(evt => {
              const impact = calcSleepImpact(evt.startTime, targetSleepHours);
              return (
                <View key={evt.id} style={s.classCard}>
                  <View style={[s.classAccent, { backgroundColor: '#E05C7A' }]} />
                  <View style={s.classTimes}>
                    <Text style={s.classStart}>{fmt12(evt.startTime)}</Text>
                    <Text style={s.classEnd}>{fmt12(evt.endTime)}</Text>
                  </View>
                  <View style={s.classInfo}>
                    <Text style={s.className}>{evt.name}</Text>
                    {evt.location
                      ? <Text style={s.classDuration}>{evt.location}</Text>
                      : <Text style={s.classDuration}>{evt.startTime} – {evt.endTime}</Text>
                    }
                    <SleepImpactBadge bedStr={impact.bedStr} severity={impact.severity} sleepByLabel={sleepByLabel} />
                  </View>
                </View>
              );
            })}
          </>
        )}

        {/* ── Upcoming Events ── */}
        {upcomingEvents.length > 0 && (
          <>
            <SectionLabel text={t('upcoming_events')} icon="time-outline" theme={theme} />
            {upcomingEvents.map(evt => {
              const impact = calcSleepImpact(evt.startTime, targetSleepHours);
              const c = IMPACT_COLORS[impact.severity];
              const emoji = impact.severity === 'green' ? '😴' : impact.severity === 'yellow' ? '⚠️' : '🚨';
              return (
                <View key={evt.id} style={s.insightCard}>
                  <View style={s.insightRow}>
                    <Ionicons name="calendar-outline" size={14} color={theme.primaryLt} />
                    <Text style={s.insightEventName} numberOfLines={1}>{evt.name}</Text>
                    <Text style={s.insightDate}>
                      {evt.eventDate ? fmtEventDate(evt.eventDate) : ''}
                    </Text>
                  </View>
                  <Text style={[s.insightText, { color: c.text }]}>
                    {emoji}{' '}
                    <Text style={s.insightBold}>{evt.name}</Text>
                    {evt.eventDate ? ` on ${fmtEventDate(evt.eventDate)}` : ''}
                    {' → '}{sleepByLabel} {impact.bedStr} {t('night_before')}
                  </Text>
                </View>
              );
            })}
          </>
        )}

        {/* ── Due Soon ── */}
        <SectionLabel text={t('due_soon')} icon="checkmark-circle-outline" theme={theme} />
        {dueSoon.length > 0 ? (
          dueSoon.map(tk => {
            const isToday2  = tk.dueDate === todayDateStr;
            const isTomorrow = tk.dueDate === dateOffset(1);
            const dueLabel = isToday2 ? t('group_today') : isTomorrow ? t('group_tomorrow') : tk.dueDate;
            const dueColor = isToday2 ? theme.error : isTomorrow ? theme.warning : theme.textMuted;
            return (
              <View key={tk.id} style={s.taskCard}>
                <View style={[s.priorityDot, { backgroundColor: PRIORITY_COLOR[tk.priority] }]} />
                <View style={s.taskBody}>
                  <Text style={s.taskTitle} numberOfLines={1}>{tk.title}</Text>
                  <View style={s.taskMeta}>
                    <Text style={[s.taskDue, { color: dueColor }]}>{t('due_prefix')} {dueLabel}</Text>
                    <View style={s.taskHourChip}>
                      <Ionicons name="time-outline" size={11} color={theme.textMuted} />
                      <Text style={s.taskHourText}>{tk.estimatedHours}h</Text>
                    </View>
                  </View>
                </View>
                <View style={[s.priorityBadge, { borderColor: PRIORITY_COLOR[tk.priority] }]}>
                  <Text style={[s.priorityBadgeText, { color: PRIORITY_COLOR[tk.priority] }]}>
                    {tk.priority}
                  </Text>
                </View>
              </View>
            );
          })
        ) : (
          <View style={s.emptySection}>
            <Text style={s.emptySectionText}>{t('nothing_due')}</Text>
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>

      {/* ── Sleep Log Modal ── */}
      {todayPlan && (
        <SleepLogModal
          visible={logModalVisible}
          onClose={() => setLogModalVisible(false)}
          date={logTargetDate}
          plannedBedtime={todayPlan.recommendedBedtime}
          plannedWakeTime={todayPlan.wakeTime}
        />
      )}
    </SafeAreaView>
  );
}
