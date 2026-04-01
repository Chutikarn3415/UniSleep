import React, { useMemo } from 'react';
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSleepStore } from '@store/sleepStore';
import { useAuthStore } from '@store/authStore';
import type { SleepLog } from '@/types';
import { useTheme, Theme } from '@/constants/themes';
import { useTranslation } from '@/constants/translations';

// ─── Constants ────────────────────────────────────────────────────────────────

const SCREEN_W  = Dimensions.get('window').width;
const CHART_H   = 160;
const CHART_MAX = 10;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt12(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const p = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${p}`;
}

function fmtShortDate(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
}

function bedtimeDiff(planned: string, actual: string | undefined): string {
  if (!actual) return '—';
  const toM = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const diff = toM(actual) - toM(planned);
  if (diff === 0) return 'On time';
  const abs = Math.abs(diff);
  const label = abs >= 60
    ? `${Math.floor(abs / 60)}h ${abs % 60 > 0 ? (abs % 60) + 'm' : ''}`.trim()
    : `${abs}m`;
  return diff > 0 ? `+${label} late` : `-${label} early`;
}

function getWeekDates(): Array<{ date: string; short: string; long: string }> {
  const today = new Date();
  const dow   = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    return {
      date:  iso,
      short: d.toLocaleDateString('en-US', { weekday: 'short' }),
      long:  d.toLocaleDateString('en-US', { weekday: 'long' }),
    };
  });
}

function nightScore(hours: number, target: number): number {
  if (hours <= 0) return 0;
  if (hours >= target) return 100;
  const shortfallMins = (target - hours) * 60;
  return Math.max(0, Math.round(100 - (shortfallMins / 30) * 10));
}

function scoreGrade(score: number, t: (k: string) => string): { label: string; color: string } {
  if (score >= 90) return { label: t('grade_excellent'), color: '#2ecc71' };
  if (score >= 75) return { label: t('grade_good'),      color: '#4fc3f7' };
  if (score >= 60) return { label: t('grade_fair'),      color: '#f39c12' };
  return              { label: t('grade_poor'),      color: '#E05C7A' };
}

// ─── Custom Bar Chart ─────────────────────────────────────────────────────────

interface BarDatum {
  label:   string;
  planned: number;
  actual:  number;
  isToday: boolean;
}

function SleepBarChart({
  bars, avgActualHours, targetHours,
}: {
  bars: BarDatum[]; avgActualHours: number; targetHours: number;
}) {
  const theme = useTheme();
  const { t } = useTranslation();

  const toY     = (h: number) => CHART_H - Math.round((Math.min(h, CHART_MAX) / CHART_MAX) * CHART_H);
  const avgY    = toY(avgActualHours);
  const targetY = toY(targetHours);

  return (
    <View>
      <View style={{ height: CHART_H, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 2, gap: 3, position: 'relative' }}>
        {avgActualHours > 0 && (
          <View style={[chStyles.overlayLine, { top: avgY, backgroundColor: theme.primaryLt }]} pointerEvents="none" />
        )}
        <View style={[chStyles.overlayLine, { top: targetY, backgroundColor: theme.success, opacity: 0.55 }]} pointerEvents="none" />

        {bars.map((b, i) => {
          const hasActual  = b.actual > 0;
          const displayH   = hasActual ? b.actual : b.planned;
          const plannedH   = Math.max(Math.round((Math.min(b.planned, CHART_MAX) / CHART_MAX) * CHART_H), b.planned > 0 ? 4 : 0);
          const actualH    = hasActual ? Math.max(Math.round((Math.min(b.actual,  CHART_MAX) / CHART_MAX) * CHART_H), 4) : 0;
          const color      = (hasActual ? b.actual : b.planned) >= targetHours ? theme.success
                           : (hasActual ? b.actual : b.planned) >= 5 ? theme.warning : theme.error;
          return (
            <View key={i} style={{ flex: 1, height: CHART_H, alignItems: 'center', justifyContent: 'flex-end' }}>
              {displayH > 0 && (
                <Text style={{ fontSize: 9, fontWeight: '600', color: b.isToday ? theme.primaryLt : theme.textMuted, marginBottom: 2 }}>
                  {displayH.toFixed(1)}
                </Text>
              )}
              {/* Ghost planned bar (behind) */}
              {b.planned > 0 && (
                <View style={[chStyles.bar, {
                  height: plannedH,
                  backgroundColor: theme.border,
                  opacity: 0.55,
                  position: hasActual ? 'absolute' : 'relative',
                  bottom: hasActual ? 0 : undefined,
                  borderWidth: b.isToday ? 1 : 0,
                  borderColor: b.isToday ? theme.primaryLt : 'transparent',
                  borderStyle: 'dashed',
                }]} />
              )}
              {/* Solid actual bar (on top) */}
              {hasActual && (
                <View style={[chStyles.bar, {
                  height: actualH, backgroundColor: color,
                  borderWidth: b.isToday ? 1.5 : 0,
                  borderColor: b.isToday ? theme.primaryLt : 'transparent',
                }]} />
              )}
            </View>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', paddingHorizontal: 2, gap: 3, marginTop: 6 }}>
        {bars.map((b, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 10, color: b.isToday ? theme.primaryLt : theme.textMuted, fontWeight: b.isToday ? '700' : '400' }}>
            {b.label}
          </Text>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center', marginTop: 12 }}>
        {avgActualHours > 0 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 16, height: 2, borderRadius: 1, backgroundColor: theme.primaryLt }} />
            <Text style={{ fontSize: 10, color: theme.textMuted }}>{t('avg_label')} {avgActualHours.toFixed(1)}h</Text>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 16, height: 2, borderRadius: 1, backgroundColor: theme.success, opacity: 0.7 }} />
          <Text style={{ fontSize: 10, color: theme.textMuted }}>{t('target_label')} {targetHours}h</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: theme.success }} />
          <Text style={{ fontSize: 10, color: theme.textMuted }}>{t('actual_label')}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: theme.border, opacity: 0.7 }} />
          <Text style={{ fontSize: 10, color: theme.textMuted }}>{t('planned_label')}</Text>
        </View>
      </View>
    </View>
  );
}

const chStyles = StyleSheet.create({
  overlayLine: { position: 'absolute', left: 0, right: 0, height: 1.5, borderRadius: 1, zIndex: 5 },
  bar:         { width: '80%', borderRadius: 5 },
});

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, sub, color }: {
  icon:  React.ComponentProps<typeof Ionicons>['name'];
  label: string; value: string; sub?: string; color?: string;
}) {
  const theme = useTheme();
  const cardW = (SCREEN_W - 50) / 2;

  return (
    <View style={{
      width: cardW, backgroundColor: theme.surface,
      borderRadius: 16, borderWidth: 1, borderColor: theme.border,
      padding: 16, alignItems: 'center', gap: 4,
    }}>
      <View style={{
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: color ? `${color}22` : theme.border,
        alignItems: 'center', justifyContent: 'center', marginBottom: 4,
      }}>
        <Ionicons name={icon} size={18} color={color ?? theme.primaryLt} />
      </View>
      <Text style={{ fontSize: 22, fontWeight: '800', color: color ?? theme.text }}>{value}</Text>
      <Text style={{ fontSize: 11, color: theme.textMuted, textAlign: 'center' }}>{label}</Text>
      {sub ? <Text style={{ fontSize: 10, color: theme.textMuted, textAlign: 'center' }}>{sub}</Text> : null}
    </View>
  );
}

// ─── Log Row ──────────────────────────────────────────────────────────────────

function LogRow({ log, targetHours }: { log: SleepLog; targetHours: number }) {
  const theme   = useTheme();
  const hours   = log.actualHours ?? 0;
  const onTarget = hours >= targetHours;
  const diffStr = bedtimeDiff(log.plannedBedtime, log.actualBedtime);
  const isLate  = diffStr.startsWith('+');

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 10 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.text }}>{fmtShortDate(log.date)}</Text>
        <Text style={{ fontSize: 11, color: isLate ? theme.warning : theme.textMuted, marginTop: 2 }}>{diffStr}</Text>
      </View>
      <View style={{ alignItems: 'center', minWidth: 76 }}>
        <Text style={{ fontSize: 10, color: theme.textMuted, marginBottom: 2 }}>Slept</Text>
        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textMuted }}>
          {log.actualBedtime ? fmt12(log.actualBedtime) : '—'}
        </Text>
      </View>
      <View style={{
        borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, minWidth: 44, alignItems: 'center',
        backgroundColor: onTarget ? 'rgba(46,204,113,0.14)' : 'rgba(243,156,18,0.14)',
      }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: onTarget ? theme.success : theme.warning }}>
          {hours.toFixed(1)}h
        </Text>
      </View>
    </View>
  );
}

// ─── Styles factory ───────────────────────────────────────────────────────────

function createStyles(theme: Theme) {
  return StyleSheet.create({
    safe:    { flex: 1, backgroundColor: theme.background },
    scroll:  { flex: 1 },
    content: { paddingHorizontal: 20, paddingBottom: 20 },

    header:   { paddingTop: 24, paddingBottom: 20 },
    title:    { fontSize: 28, fontWeight: '800', color: theme.text, letterSpacing: -0.3 },
    subtitle: { fontSize: 14, color: theme.textMuted, marginTop: 4 },

    scoreCard: {
      flexDirection: 'row', alignItems: 'center', gap: 16,
      backgroundColor: theme.surface,
      borderRadius: 20, borderWidth: 1, borderColor: theme.border,
      padding: 18, marginBottom: 18,
    },
    scoreLeft:    { alignItems: 'center', minWidth: 80 },
    scoreLabel:   { fontSize: 9, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.1, marginBottom: 4 },
    scoreNum:     { fontSize: 48, fontWeight: '900', lineHeight: 52 },
    scorePill:    { borderRadius: 10, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2, marginTop: 4 },
    scorePillText:{ fontSize: 11, fontWeight: '700' },
    scoreRight:   { flex: 1 },
    scoreDesc:    { fontSize: 12, color: theme.textMuted, lineHeight: 17, marginBottom: 10 },
    scoreTrack:   { height: 8, backgroundColor: theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)', borderRadius: 4, overflow: 'hidden', marginBottom: 4 },
    scoreBar:     { height: 8, borderRadius: 4 },
    scoreTickRow: { flexDirection: 'row', justifyContent: 'space-between' },
    scoreTick:    { fontSize: 9, color: theme.border },

    statsGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
    sectionLabel: { fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, marginBottom: 12 },

    chartCard: {
      backgroundColor: theme.surface, borderRadius: 16, borderWidth: 1, borderColor: theme.border,
      padding: 16, marginBottom: 12,
    },

    colorLegend: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginBottom: 24 },
    colorItem:   { flexDirection: 'row', alignItems: 'center', gap: 5 },
    colorDot:    { width: 8, height: 8, borderRadius: 4 },
    colorText:   { fontSize: 11, color: theme.textMuted },

    insightsSection: { marginBottom: 20 },
    insightCard: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 10,
      borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 8,
    },
    insightGreen:  { backgroundColor: 'rgba(46,204,113,0.08)',  borderColor: 'rgba(46,204,113,0.25)' },
    insightYellow: { backgroundColor: 'rgba(243,156,18,0.08)',  borderColor: 'rgba(243,156,18,0.25)' },
    insightRed:    { backgroundColor: 'rgba(231,76,60,0.08)',   borderColor: 'rgba(231,76,60,0.25)' },
    insightText:   { flex: 1, fontSize: 13, color: theme.textMuted, lineHeight: 19 },

    logSection: { marginBottom: 8 },
    logCard: {
      backgroundColor: theme.surface, borderRadius: 16, borderWidth: 1, borderColor: theme.border, overflow: 'hidden',
    },
    logHeader:     { backgroundColor: theme.border, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 },
    logHeaderText: { fontSize: 11, fontWeight: '700', color: theme.textMuted },
    logDivider:    { height: 1, backgroundColor: theme.border },

    emptyState: { alignItems: 'center', paddingTop: 64, gap: 12 },
    emptyTitle: { fontSize: 18, fontWeight: '600', color: theme.textMuted },
    emptySub:   { fontSize: 13, color: theme.textMuted, textAlign: 'center', paddingHorizontal: 32, lineHeight: 20 },
  });
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function WeeklySleepScreen() {
  const theme  = useTheme();
  const { t }  = useTranslation();
  const s      = useMemo(() => createStyles(theme), [theme]);

  const sleepLogs   = useSleepStore((st) => st.sleepLogs);
  const weeklyPlans = useSleepStore((st) => st.weeklyPlans);
  const { user }    = useAuthStore();
  const targetHours = user?.targetSleepHours ?? 7.5;

  const weekDates = useMemo(getWeekDates, []);
  const todayISO  = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }, []);

  const days = useMemo(() => weekDates.map(({ date, short, long }) => {
    const plan    = weeklyPlans.find(p => p.planDate === date);
    const log     = sleepLogs.find(l => l.date === date);
    const actual  = log?.actualHours  ?? 0;
    const planned = plan?.expectedHours ?? 0;
    const hours   = actual > 0 ? actual : planned;
    return { date, short, long, hours, actual, planned, hasActual: actual > 0, isToday: date === todayISO };
  }), [weekDates, weeklyPlans, sleepLogs, todayISO]);

  const daysWithData = days.filter(d => d.hours > 0);
  const avgHours = daysWithData.length
    ? daysWithData.reduce((sum, d) => sum + d.hours, 0) / daysWithData.length
    : 0;

  const bestDay  = daysWithData.reduce<typeof days[0] | null>((b, d) => (!b || d.hours > b.hours) ? d : b, null);
  const worstDay = daysWithData.reduce<typeof days[0] | null>((w, d) => (!w || d.hours < w.hours) ? d : w, null);

  const onTargetCount = daysWithData.filter(d => d.hours >= targetHours).length;
  const deficit       = Math.max(0, targetHours - avgHours);

  const weekScore = daysWithData.length
    ? Math.round(daysWithData.reduce((sum, d) => sum + nightScore(d.hours, targetHours), 0) / daysWithData.length)
    : 0;
  const grade = scoreGrade(weekScore, t as any);

  const sortedLogs = [...sleepLogs].sort((a, b) => b.date.localeCompare(a.date));
  const bars: BarDatum[] = days.map(d => ({ label: d.short, hours: d.hours, isActual: d.hasActual, isToday: d.isToday }));
  const hasAnyData = daysWithData.length > 0;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>

        <View style={s.header}>
          <Text style={s.title}>{t('weekly_title')}</Text>
          <Text style={s.subtitle}>{t('this_week_label')} · {weekDates[0].date.slice(5)} – {weekDates[6].date.slice(5)}</Text>
        </View>

        {!hasAnyData ? (
          <View style={s.emptyState}>
            <Ionicons name="bar-chart-outline" size={44} color={theme.border} />
            <Text style={s.emptyTitle}>{t('no_sleep_data')}</Text>
            <Text style={s.emptySub}>{t('no_sleep_data_sub')}</Text>
          </View>
        ) : (
          <>
            {/* ── Weekly Score ── */}
            <View style={s.scoreCard}>
              <View style={s.scoreLeft}>
                <Text style={s.scoreLabel}>{t('weekly_score_label')}</Text>
                <Text style={[s.scoreNum, { color: grade.color }]}>{weekScore}</Text>
                <View style={[s.scorePill, { backgroundColor: `${grade.color}22`, borderColor: `${grade.color}55` }]}>
                  <Text style={[s.scorePillText, { color: grade.color }]}>{grade.label}</Text>
                </View>
              </View>
              <View style={s.scoreRight}>
                <Text style={s.scoreDesc}>
                  Based on {daysWithData.length} night{daysWithData.length !== 1 ? 's' : ''} of data vs {targetHours}h target
                </Text>
                <View style={s.scoreTrack}>
                  <View style={[s.scoreBar, { width: `${weekScore}%`, backgroundColor: grade.color }]} />
                </View>
                <View style={s.scoreTickRow}>
                  {[0, 25, 50, 75, 100].map(v => (
                    <Text key={v} style={s.scoreTick}>{v}</Text>
                  ))}
                </View>
              </View>
            </View>

            {/* ── Stat cards ── */}
            <View style={s.statsGrid}>
              <StatCard icon="moon"                  label={t('avg_sleep')}  value={`${avgHours.toFixed(1)}h`}   sub={`${t('target_label')} ${targetHours}h`} color={avgHours >= targetHours ? theme.success : theme.warning} />
              <StatCard icon="trophy-outline"        label={t('best_night')} value={bestDay ? `${bestDay.hours.toFixed(1)}h` : '—'} sub={bestDay ? bestDay.long.slice(0, 3) : undefined} color={theme.primaryLt} />
              <StatCard icon="checkmark-circle-outline" label={t('on_target')} value={`${onTargetCount}/${daysWithData.length}`} sub={`nights ≥ ${targetHours}h`} color={onTargetCount >= Math.ceil(daysWithData.length * 0.7) ? theme.success : theme.warning} />
              <StatCard icon="alert-circle-outline"  label="Sleep debt"      value={deficit > 0 ? `${deficit.toFixed(1)}h` : '0h'} sub={deficit > 0 ? 'avg shortfall' : 'On track!'} color={deficit > 0 ? theme.error : theme.success} />
            </View>

            {/* ── Bar Chart ── */}
            <Text style={s.sectionLabel}>SLEEP HOURS — THIS WEEK</Text>
            <View style={s.chartCard}>
              <SleepBarChart bars={bars} avgHours={avgHours} targetHours={targetHours} />
            </View>

            {/* ── Color legend ── */}
            <View style={s.colorLegend}>
              <View style={s.colorItem}><View style={[s.colorDot, { backgroundColor: theme.success }]} /><Text style={s.colorText}>≥ {targetHours}h</Text></View>
              <View style={s.colorItem}><View style={[s.colorDot, { backgroundColor: theme.warning }]} /><Text style={s.colorText}>5 – {targetHours}h</Text></View>
              <View style={s.colorItem}><View style={[s.colorDot, { backgroundColor: theme.error }]} /><Text style={s.colorText}>{'< 5h'}</Text></View>
            </View>

            {/* ── Insights ── */}
            {(bestDay || worstDay) && (
              <View style={s.insightsSection}>
                <Text style={s.sectionLabel}>INSIGHTS</Text>

                {bestDay && bestDay.hours >= targetHours && (
                  <View style={[s.insightCard, s.insightGreen]}>
                    <Ionicons name="star-outline" size={16} color={theme.success} />
                    <Text style={s.insightText}>
                      <Text style={{ color: theme.success, fontWeight: '700' }}>{t('best_night')}: </Text>
                      {bestDay.long} at <Text style={{ color: theme.success, fontWeight: '700' }}>{bestDay.hours.toFixed(1)}h</Text>
                      {bestDay.hasActual ? ' — great consistency!' : ' planned.'}
                    </Text>
                  </View>
                )}

                {worstDay && worstDay.hours < targetHours && (
                  <View style={[s.insightCard, s.insightYellow]}>
                    <Ionicons name="warning-outline" size={16} color={theme.warning} />
                    <Text style={s.insightText}>
                      <Text style={{ color: theme.warning, fontWeight: '700' }}>{t('worst_night')}: </Text>
                      {worstDay.long} at only <Text style={{ color: theme.warning, fontWeight: '700' }}>{worstDay.hours.toFixed(1)}h</Text>
                      {' — '}
                      {worstDay.hours < 5 ? 'seriously disrupts recovery.' : 'try sticking to your planned bedtime.'}
                    </Text>
                  </View>
                )}

                {deficit === 0 && daysWithData.length >= 5 && (
                  <View style={[s.insightCard, s.insightGreen]}>
                    <Ionicons name="checkmark-circle-outline" size={16} color={theme.success} />
                    <Text style={s.insightText}>
                      <Text style={{ color: theme.success, fontWeight: '700' }}>On track! </Text>
                      You met your {targetHours}h sleep goal every night this week.
                    </Text>
                  </View>
                )}

                {deficit > 1 && (
                  <View style={[s.insightCard, s.insightRed]}>
                    <Ionicons name="moon-outline" size={16} color={theme.error} />
                    <Text style={s.insightText}>
                      <Text style={{ color: theme.error, fontWeight: '700' }}>{deficit.toFixed(1)}h sleep debt </Text>
                      this week. Try going to bed 30 min earlier tonight.
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* ── Nightly breakdown ── */}
            {sortedLogs.length > 0 && (
              <View style={s.logSection}>
                <Text style={s.sectionLabel}>NIGHTLY BREAKDOWN</Text>
                <View style={s.logCard}>
                  <View style={s.logHeader}>
                    <Text style={[s.logHeaderText, { flex: 1 }]}>Date</Text>
                    <Text style={[s.logHeaderText, { minWidth: 76, textAlign: 'center' }]}>Bedtime</Text>
                    <Text style={[s.logHeaderText, { minWidth: 44, textAlign: 'right' }]}>Hours</Text>
                  </View>
                  {sortedLogs.map((log, idx) => (
                    <View key={log.id}>
                      {idx > 0 && <View style={s.logDivider} />}
                      <LogRow log={log} targetHours={targetHours} />
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}
