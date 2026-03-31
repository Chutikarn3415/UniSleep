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
import { COLORS } from '@/constants';
import { useSleepStore } from '@store/sleepStore';
import { useAuthStore } from '@store/authStore';
import type { SleepLog } from '@/types';

// ─── Constants ────────────────────────────────────────────────────────────────

const SCREEN_W  = Dimensions.get('window').width;
const CHART_H   = 160;   // pixel height of the bar area
const CHART_MAX = 10;    // y-axis ceiling (hours)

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

function dayName(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long' });
}

function dayShort(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' });
}

function bedtimeDiff(planned: string, actual: string | undefined): string {
  if (!actual) return '—';
  const toM = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const diff = toM(actual) - toM(planned);
  if (diff === 0) return 'On time';
  const abs = Math.abs(diff);
  const label = abs >= 60 ? `${Math.floor(abs / 60)}h ${abs % 60 > 0 ? (abs % 60) + 'm' : ''}`.trim()
                           : `${abs}m`;
  return diff > 0 ? `+${label} late` : `-${label} early`;
}

/** Get current week Mon–Sun as ISO date strings */
function getWeekDates(): Array<{ date: string; short: string; long: string }> {
  const today = new Date();
  const dow   = today.getDay(); // 0=Sun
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

/** Score a single night: 100 if ≥ target, drops 10pts per 30min shortfall, floor 0 */
function nightScore(hours: number, target: number): number {
  if (hours <= 0) return 0;
  if (hours >= target) return 100;
  const shortfallMins = (target - hours) * 60;
  return Math.max(0, Math.round(100 - (shortfallMins / 30) * 10));
}

function scoreGrade(score: number): { label: string; color: string } {
  if (score >= 90) return { label: 'Excellent',  color: COLORS.success };
  if (score >= 75) return { label: 'Good',        color: '#4fc3f7' };
  if (score >= 60) return { label: 'Fair',        color: COLORS.warning };
  return              { label: 'Poor',         color: COLORS.error };
}

// ─── Custom Bar Chart ─────────────────────────────────────────────────────────

interface BarDatum {
  label:    string;   // "Mon"
  hours:    number;   // display value
  isActual: boolean;  // actual vs planned
  isToday:  boolean;
}

function SleepBarChart({
  bars,
  avgHours,
  targetHours,
}: {
  bars:        BarDatum[];
  avgHours:    number;
  targetHours: number;
}) {
  const scale   = CHART_MAX;
  const toY     = (h: number) => CHART_H - Math.round((Math.min(h, scale) / scale) * CHART_H);
  const avgY    = toY(avgHours);
  const targetY = toY(targetHours);

  return (
    <View>
      {/* ── Bar area ── */}
      <View style={{ height: CHART_H, flexDirection: 'row', alignItems: 'flex-end',
                     paddingHorizontal: 2, gap: 3, position: 'relative' }}>

        {/* Average line (solid purple) */}
        {avgHours > 0 && (
          <View style={[ch.overlayLine, { top: avgY, backgroundColor: COLORS.primaryLt }]}
                pointerEvents="none" />
        )}

        {/* Target line (dashed-style: green, lower opacity) */}
        <View style={[ch.overlayLine, { top: targetY, backgroundColor: COLORS.success, opacity: 0.55 }]}
              pointerEvents="none" />

        {/* Bars */}
        {bars.map((b, i) => {
          const barH  = b.hours > 0 ? Math.max(Math.round((Math.min(b.hours, scale) / scale) * CHART_H), 4) : 0;
          const color = b.hours >= targetHours ? COLORS.success :
                        b.hours >= 5            ? COLORS.warning : COLORS.error;
          return (
            <View key={i} style={{ flex: 1, height: CHART_H, alignItems: 'center', justifyContent: 'flex-end' }}>
              {/* Value label above bar */}
              {b.hours > 0 && (
                <Text style={[ch.barValue, b.isToday && { color: COLORS.primaryLt }]}>
                  {b.hours.toFixed(1)}
                </Text>
              )}
              <View style={[
                ch.bar,
                {
                  height: barH,
                  backgroundColor: color,
                  opacity: b.isActual ? 1 : 0.38,
                  borderWidth: b.isToday ? 1.5 : 0,
                  borderColor: b.isToday ? COLORS.primaryLt : 'transparent',
                },
              ]} />
            </View>
          );
        })}
      </View>

      {/* Day labels */}
      <View style={ch.labelRow}>
        {bars.map((b, i) => (
          <Text key={i} style={[ch.barLabel, b.isToday && { color: COLORS.primaryLt, fontWeight: '700' }]}>
            {b.label}
          </Text>
        ))}
      </View>

      {/* Line legend */}
      <View style={ch.lineLegend}>
        {avgHours > 0 && (
          <View style={ch.lineLegendItem}>
            <View style={[ch.legendLine, { backgroundColor: COLORS.primaryLt }]} />
            <Text style={ch.lineLegendText}>Avg {avgHours.toFixed(1)}h</Text>
          </View>
        )}
        <View style={ch.lineLegendItem}>
          <View style={[ch.legendLine, { backgroundColor: COLORS.success, opacity: 0.7 }]} />
          <Text style={ch.lineLegendText}>Target {targetHours}h</Text>
        </View>
        <View style={ch.lineLegendItem}>
          <View style={[ch.legendBar, { backgroundColor: COLORS.primaryLt }]} />
          <Text style={ch.lineLegendText}>Actual</Text>
        </View>
        <View style={ch.lineLegendItem}>
          <View style={[ch.legendBar, { backgroundColor: COLORS.textMuted, opacity: 0.4 }]} />
          <Text style={ch.lineLegendText}>Planned</Text>
        </View>
      </View>
    </View>
  );
}

const ch = StyleSheet.create({
  overlayLine: {
    position: 'absolute', left: 0, right: 0, height: 1.5,
    borderRadius: 1, zIndex: 5,
  },
  bar: { width: '80%', borderRadius: 5 },
  barValue: { fontSize: 9, fontWeight: '600', color: COLORS.textMuted, marginBottom: 2 },
  labelRow: {
    flexDirection: 'row', paddingHorizontal: 2, gap: 3, marginTop: 6,
  },
  barLabel: { flex: 1, textAlign: 'center', fontSize: 10, color: COLORS.textMuted },
  lineLegend: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 12,
    justifyContent: 'center', marginTop: 12,
  },
  lineLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendLine: { width: 16, height: 2, borderRadius: 1 },
  legendBar:  { width: 10, height: 10, borderRadius: 3 },
  lineLegendText: { fontSize: 10, color: COLORS.textMuted },
});

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  icon, label, value, sub, color,
}: {
  icon:   React.ComponentProps<typeof Ionicons>['name'];
  label:  string;
  value:  string;
  sub?:   string;
  color?: string;
}) {
  return (
    <View style={st.card}>
      <View style={[st.icon, { backgroundColor: color ? `${color}22` : COLORS.border }]}>
        <Ionicons name={icon} size={18} color={color ?? COLORS.primaryLt} />
      </View>
      <Text style={[st.value, color ? { color } : {}]}>{value}</Text>
      <Text style={st.label}>{label}</Text>
      {sub ? <Text style={st.sub}>{sub}</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  card: {
    width: (SCREEN_W - 50) / 2,
    backgroundColor: COLORS.surface,
    borderRadius: 16, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, alignItems: 'center', gap: 4,
  },
  icon: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  value: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  label: { fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },
  sub:   { fontSize: 10, color: COLORS.textMuted, textAlign: 'center' },
});

// ─── Log Row ──────────────────────────────────────────────────────────────────

function LogRow({ log, targetHours }: { log: SleepLog; targetHours: number }) {
  const hours    = log.actualHours ?? 0;
  const onTarget = hours >= targetHours;
  const diffStr  = bedtimeDiff(log.plannedBedtime, log.actualBedtime);
  const isLate   = diffStr.startsWith('+');

  return (
    <View style={lg.row}>
      <View style={lg.left}>
        <Text style={lg.date}>{fmtShortDate(log.date)}</Text>
        <Text style={[lg.diff, isLate && { color: COLORS.warning }]}>{diffStr}</Text>
      </View>
      <View style={lg.mid}>
        <Text style={lg.midLabel}>Slept</Text>
        <Text style={lg.time}>{log.actualBedtime ? fmt12(log.actualBedtime) : '—'}</Text>
      </View>
      <View style={[
        lg.hoursBadge,
        { backgroundColor: onTarget ? 'rgba(46,204,113,0.14)' : 'rgba(243,156,18,0.14)' },
      ]}>
        <Text style={[lg.hoursText, { color: onTarget ? COLORS.success : COLORS.warning }]}>
          {hours.toFixed(1)}h
        </Text>
      </View>
    </View>
  );
}

const lg = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 12, gap: 10,
  },
  left:       { flex: 1 },
  date:       { fontSize: 13, fontWeight: '600', color: COLORS.text },
  diff:       { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  mid:        { alignItems: 'center', minWidth: 76 },
  midLabel:   { fontSize: 10, color: COLORS.textMuted, marginBottom: 2 },
  time:       { fontSize: 13, fontWeight: '600', color: COLORS.textMuted },
  hoursBadge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, minWidth: 44, alignItems: 'center' },
  hoursText:  { fontSize: 13, fontWeight: '700' },
});

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function WeeklySleepScreen() {
  const sleepLogs   = useSleepStore((s) => s.sleepLogs);
  const weeklyPlans = useSleepStore((s) => s.weeklyPlans);
  const { user }    = useAuthStore();
  const targetHours = user?.targetSleepHours ?? 7.5;

  const weekDates = useMemo(getWeekDates, []);
  const todayISO  = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }, []);

  // ── Merge weeklyPlans + sleepLogs into per-day data ──────────────────────────
  const days = useMemo(() => weekDates.map(({ date, short, long }) => {
    const plan     = weeklyPlans.find(p => p.planDate === date);
    const log      = sleepLogs.find(l => l.date === date);
    const actual   = log?.actualHours  ?? 0;
    const planned  = plan?.expectedHours ?? 0;
    const hours    = actual > 0 ? actual : planned;
    return {
      date, short, long,
      hours,
      actual,
      planned,
      hasActual: actual > 0,
      isToday:   date === todayISO,
    };
  }), [weekDates, weeklyPlans, sleepLogs, todayISO]);

  // ── Statistics ───────────────────────────────────────────────────────────────
  const daysWithData = days.filter(d => d.hours > 0);
  const avgHours = daysWithData.length
    ? daysWithData.reduce((s, d) => s + d.hours, 0) / daysWithData.length
    : 0;

  const bestDay  = daysWithData.reduce<typeof days[0] | null>(
    (b, d) => (!b || d.hours > b.hours) ? d : b, null
  );
  const worstDay = daysWithData.reduce<typeof days[0] | null>(
    (w, d) => (!w || d.hours < w.hours) ? d : w, null
  );

  const onTargetCount = daysWithData.filter(d => d.hours >= targetHours).length;
  const deficit       = Math.max(0, targetHours - avgHours);

  // Weekly score: avg of per-night scores (only days with data)
  const weekScore = daysWithData.length
    ? Math.round(daysWithData.reduce((s, d) => s + nightScore(d.hours, targetHours), 0) / daysWithData.length)
    : 0;
  const grade = scoreGrade(weekScore);

  // Historical logs (all time, for breakdown table)
  const sortedLogs = [...sleepLogs].sort((a, b) => b.date.localeCompare(a.date));

  // Chart bars
  const bars: BarDatum[] = days.map(d => ({
    label:    d.short,
    hours:    d.hours,
    isActual: d.hasActual,
    isToday:  d.isToday,
  }));

  const hasAnyData = daysWithData.length > 0;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={s.header}>
          <Text style={s.title}>Sleep Overview</Text>
          <Text style={s.subtitle}>This week · {weekDates[0].date.slice(5)} – {weekDates[6].date.slice(5)}</Text>
        </View>

        {!hasAnyData ? (
          <View style={s.emptyState}>
            <Ionicons name="bar-chart-outline" size={44} color={COLORS.border} />
            <Text style={s.emptyTitle}>No sleep data yet</Text>
            <Text style={s.emptySub}>
              Your sleep plans and logs will appear here once the week begins.
            </Text>
          </View>
        ) : (
          <>
            {/* ── Weekly Score ── */}
            <View style={s.scoreCard}>
              <View style={s.scoreLeft}>
                <Text style={s.scoreLabel}>WEEKLY SCORE</Text>
                <Text style={[s.scoreNum, { color: grade.color }]}>{weekScore}</Text>
                <View style={[s.scorePill, { backgroundColor: `${grade.color}22`, borderColor: `${grade.color}55` }]}>
                  <Text style={[s.scorePillText, { color: grade.color }]}>{grade.label}</Text>
                </View>
              </View>
              <View style={s.scoreRight}>
                <Text style={s.scoreDesc}>
                  Based on {daysWithData.length} night{daysWithData.length !== 1 ? 's' : ''} of data
                  vs {targetHours}h target
                </Text>
                {/* Mini score bar */}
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

            {/* ── Stat cards (2×2) ── */}
            <View style={s.statsGrid}>
              <StatCard
                icon="moon"
                label="Avg sleep"
                value={`${avgHours.toFixed(1)}h`}
                sub={`Target ${targetHours}h`}
                color={avgHours >= targetHours ? COLORS.success : COLORS.warning}
              />
              <StatCard
                icon="trophy-outline"
                label="Best night"
                value={bestDay ? `${bestDay.hours.toFixed(1)}h` : '—'}
                sub={bestDay ? bestDay.long.slice(0, 3) : undefined}
                color={COLORS.primaryLt}
              />
              <StatCard
                icon="checkmark-circle-outline"
                label="On target"
                value={`${onTargetCount}/${daysWithData.length}`}
                sub={`nights ≥ ${targetHours}h`}
                color={onTargetCount >= Math.ceil(daysWithData.length * 0.7) ? COLORS.success : COLORS.warning}
              />
              <StatCard
                icon="alert-circle-outline"
                label="Sleep debt"
                value={deficit > 0 ? `${deficit.toFixed(1)}h` : '0h'}
                sub={deficit > 0 ? 'avg shortfall' : 'On track!'}
                color={deficit > 0 ? COLORS.error : COLORS.success}
              />
            </View>

            {/* ── Bar Chart ── */}
            <Text style={s.sectionLabel}>SLEEP HOURS — THIS WEEK</Text>
            <View style={s.chartCard}>
              <SleepBarChart bars={bars} avgHours={avgHours} targetHours={targetHours} />
            </View>

            {/* ── Color legend ── */}
            <View style={s.colorLegend}>
              <View style={s.colorItem}>
                <View style={[s.colorDot, { backgroundColor: COLORS.success }]} />
                <Text style={s.colorText}>≥ {targetHours}h target</Text>
              </View>
              <View style={s.colorItem}>
                <View style={[s.colorDot, { backgroundColor: COLORS.warning }]} />
                <Text style={s.colorText}>5 – {targetHours}h fair</Text>
              </View>
              <View style={s.colorItem}>
                <View style={[s.colorDot, { backgroundColor: COLORS.error }]} />
                <Text style={s.colorText}>{'< 5h poor'}</Text>
              </View>
            </View>

            {/* ── Insights ── */}
            {(bestDay || worstDay) && (
              <View style={s.insightsSection}>
                <Text style={s.sectionLabel}>INSIGHTS</Text>

                {bestDay && bestDay.hours >= targetHours && (
                  <View style={[s.insightCard, s.insightGreen]}>
                    <Ionicons name="star-outline" size={16} color={COLORS.success} />
                    <Text style={s.insightText}>
                      <Text style={{ color: COLORS.success, fontWeight: '700' }}>Best night: </Text>
                      {bestDay.long} at{' '}
                      <Text style={{ color: COLORS.success, fontWeight: '700' }}>
                        {bestDay.hours.toFixed(1)}h
                      </Text>
                      {bestDay.hasActual ? ' — great consistency!' : ' planned.'}
                    </Text>
                  </View>
                )}

                {worstDay && worstDay.hours < targetHours && (
                  <View style={[s.insightCard, s.insightYellow]}>
                    <Ionicons name="warning-outline" size={16} color={COLORS.warning} />
                    <Text style={s.insightText}>
                      <Text style={{ color: COLORS.warning, fontWeight: '700' }}>Worst night: </Text>
                      {worstDay.long} at only{' '}
                      <Text style={{ color: COLORS.warning, fontWeight: '700' }}>
                        {worstDay.hours.toFixed(1)}h
                      </Text>
                      {' — '}
                      {worstDay.hours < 5
                        ? 'seriously disrupts recovery.'
                        : 'try sticking to your planned bedtime.'}
                    </Text>
                  </View>
                )}

                {deficit === 0 && daysWithData.length >= 5 && (
                  <View style={[s.insightCard, s.insightGreen]}>
                    <Ionicons name="checkmark-circle-outline" size={16} color={COLORS.success} />
                    <Text style={s.insightText}>
                      <Text style={{ color: COLORS.success, fontWeight: '700' }}>On track! </Text>
                      You met your {targetHours}h sleep goal every night this week.
                    </Text>
                  </View>
                )}

                {deficit > 1 && (
                  <View style={[s.insightCard, s.insightRed]}>
                    <Ionicons name="moon-outline" size={16} color={COLORS.error} />
                    <Text style={s.insightText}>
                      <Text style={{ color: COLORS.error, fontWeight: '700' }}>
                        {deficit.toFixed(1)}h sleep debt{' '}
                      </Text>
                      this week. Try going to bed 30 min earlier tonight.
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* ── Nightly breakdown (log table) ── */}
            {sortedLogs.length > 0 && (
              <View style={s.logSection}>
                <Text style={s.sectionLabel}>NIGHTLY BREAKDOWN</Text>
                <View style={s.logCard}>
                  {/* Header */}
                  <View style={[lg.row, s.logHeader]}>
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

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: COLORS.background },
  scroll:  { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 20 },

  header:   { paddingTop: 24, paddingBottom: 20 },
  title:    { fontSize: 28, fontWeight: '800', color: COLORS.text, letterSpacing: -0.3 },
  subtitle: { fontSize: 14, color: COLORS.textMuted, marginTop: 4 },

  // Weekly score card
  scoreCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: COLORS.surface,
    borderRadius: 20, borderWidth: 1, borderColor: COLORS.border,
    padding: 18, marginBottom: 18,
  },
  scoreLeft:    { alignItems: 'center', minWidth: 80 },
  scoreLabel:   { fontSize: 9, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 1.1, marginBottom: 4 },
  scoreNum:     { fontSize: 48, fontWeight: '900', lineHeight: 52 },
  scorePill: {
    borderRadius: 10, borderWidth: 1,
    paddingHorizontal: 8, paddingVertical: 2, marginTop: 4,
  },
  scorePillText: { fontSize: 11, fontWeight: '700' },
  scoreRight:    { flex: 1 },
  scoreDesc:     { fontSize: 12, color: COLORS.textMuted, lineHeight: 17, marginBottom: 10 },
  scoreTrack: {
    height: 8, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 4, overflow: 'hidden', marginBottom: 4,
  },
  scoreBar:    { height: 8, borderRadius: 4 },
  scoreTickRow: { flexDirection: 'row', justifyContent: 'space-between' },
  scoreTick:   { fontSize: 9, color: COLORS.border },

  // Stat grid
  statsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24,
  },

  // Section label
  sectionLabel: {
    fontSize: 11, fontWeight: '700', color: COLORS.textMuted,
    letterSpacing: 1.2, marginBottom: 12,
  },

  // Chart card
  chartCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16, borderWidth: 1, borderColor: COLORS.border,
    padding: 16, marginBottom: 12,
  },

  // Color legend
  colorLegend: {
    flexDirection: 'row', justifyContent: 'center', gap: 16,
    marginBottom: 24,
  },
  colorItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  colorDot:  { width: 8, height: 8, borderRadius: 4 },
  colorText: { fontSize: 11, color: COLORS.textMuted },

  // Insights
  insightsSection: { marginBottom: 20 },
  insightCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 8,
  },
  insightGreen:  { backgroundColor: 'rgba(46,204,113,0.08)',  borderColor: 'rgba(46,204,113,0.25)' },
  insightYellow: { backgroundColor: 'rgba(243,156,18,0.08)',  borderColor: 'rgba(243,156,18,0.25)' },
  insightRed:    { backgroundColor: 'rgba(231,76,60,0.08)',   borderColor: 'rgba(231,76,60,0.25)' },
  insightText:   { flex: 1, fontSize: 13, color: COLORS.textMuted, lineHeight: 19 },

  // Log table
  logSection: { marginBottom: 8 },
  logCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden',
  },
  logHeader:     { backgroundColor: COLORS.border, paddingVertical: 8 },
  logHeaderText: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  logDivider:    { height: 1, backgroundColor: COLORS.border },

  // Empty state
  emptyState: { alignItems: 'center', paddingTop: 64, gap: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: COLORS.textMuted },
  emptySub:   {
    fontSize: 13, color: COLORS.textMuted,
    textAlign: 'center', paddingHorizontal: 32, lineHeight: 20,
  },
});
