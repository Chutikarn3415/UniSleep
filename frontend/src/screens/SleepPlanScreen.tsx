import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useSleepStore } from '@store/sleepStore';
import { SleepPlan } from '@/types';
import { useTheme, Theme } from '@/constants/themes';
import { useTranslation } from '@/constants/translations';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt12(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const p = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${p}`;
}

function isToday(dateStr: string): boolean {
  return dateStr === new Date().toISOString().split('T')[0];
}

function toHourFraction(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h + m / 60;
}

function avgBedtime(plans: SleepPlan[]): string {
  if (plans.length === 0) return '--';
  const avg =
    plans.reduce((acc, p) => acc + toHourFraction(p.recommendedBedtime), 0) /
    plans.length;
  const h = Math.floor(avg) % 24;
  const m = Math.round((avg % 1) * 60);
  return fmt12(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
}

function avgHours(plans: SleepPlan[]): string {
  if (plans.length === 0) return '--';
  const avg = plans.reduce((acc, p) => acc + p.expectedHours, 0) / plans.length;
  return avg.toFixed(1) + ' h';
}

function nightsOnTarget(plans: SleepPlan[], target = 8): number {
  return plans.filter((p) => p.expectedHours >= target).length;
}

// ─── Styles factory ───────────────────────────────────────────────────────────

function createStyles(theme: Theme) {
  return StyleSheet.create({
    safe:    { flex: 1, backgroundColor: theme.background },
    scroll:  { flex: 1 },
    content: { paddingHorizontal: 20, paddingBottom: 48 },

    header:   { paddingTop: 24, paddingBottom: 20 },
    title:    { fontSize: 28, fontWeight: '800', color: theme.text, letterSpacing: -0.3 },
    subtitle: { fontSize: 14, color: theme.textMuted, marginTop: 4 },

    summaryRow: {
      flexDirection: 'row', backgroundColor: theme.surface,
      borderRadius: 16, borderWidth: 1, borderColor: theme.border,
      paddingVertical: 18, paddingHorizontal: 16,
      alignItems: 'center', marginBottom: 24,
    },
    statChip:  { flex: 1, alignItems: 'center' },
    statValue: { fontSize: 17, fontWeight: '700', color: theme.text, marginBottom: 3 },
    statLabel: { fontSize: 11, color: theme.textMuted, textAlign: 'center' },
    summaryDivider: { width: 1, height: 36, backgroundColor: theme.border },

    plansLabel:   { marginBottom: 10 },
    sectionLabel: {
      fontSize: 11, fontWeight: '700', color: theme.textMuted,
      letterSpacing: 1.4, textTransform: 'uppercase',
    },

    planCard: {
      backgroundColor: theme.surface, borderRadius: 16,
      borderWidth: 1, borderColor: theme.border,
      marginBottom: 12, overflow: 'hidden', flexDirection: 'row',
    },
    planCardToday: {
      borderColor: theme.primaryLt,
      backgroundColor: theme.isDark ? '#231144' : '#F0EAF8',
    },
    todayAccentBar: {
      width: 4, backgroundColor: theme.primary,
      borderTopLeftRadius: 16, borderBottomLeftRadius: 16,
    },
    planCardInner: { flex: 1, padding: 16 },

    planTopRow: {
      flexDirection: 'row', justifyContent: 'space-between',
      alignItems: 'flex-start', marginBottom: 12,
    },
    planDayCol:  { flex: 1, marginRight: 12 },
    planDayRow:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 3 },
    planDayName: { fontSize: 22, fontWeight: '700', color: theme.text, letterSpacing: -0.2 },
    planDayNameToday: { color: theme.primaryLt },
    todayBadge: {
      backgroundColor: theme.primary, borderRadius: 8,
      paddingHorizontal: 8, paddingVertical: 2,
    },
    todayBadgeText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
    planDateSmall: { fontSize: 12, color: theme.textMuted },

    planTimeCol: { alignItems: 'flex-end' },
    planBedtime: {
      fontSize: 22, fontWeight: '700', color: theme.primaryLt,
      letterSpacing: -0.3, marginBottom: 3,
    },
    planWakeRow:  { flexDirection: 'row', alignItems: 'center' },
    planWakeText: { fontSize: 12, color: theme.textMuted },

    planBottomRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    sleepHoursChip: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: theme.border, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4,
    },
    sleepHoursText: { fontSize: 12, fontWeight: '600', color: theme.textMuted },
    conflictBadge: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: 'rgba(224,92,122,0.14)', borderRadius: 10,
      paddingHorizontal: 10, paddingVertical: 4,
    },
    conflictBadgeText: { fontSize: 12, fontWeight: '600', color: theme.error },
    onTrackBadge: {
      flexDirection: 'row', alignItems: 'center',
      backgroundColor: 'rgba(46,204,113,0.14)', borderRadius: 10,
      paddingHorizontal: 10, paddingVertical: 4,
    },
    onTrackBadgeText: { fontSize: 12, fontWeight: '600', color: theme.success },

    reasonsBlock: {
      marginTop: 10, borderTopWidth: 1, borderTopColor: theme.border,
      paddingTop: 10, gap: 4,
    },
    reasonItem: { fontSize: 12, color: theme.textMuted, fontStyle: 'italic', lineHeight: 17 },

    emptyContainer: { alignItems: 'center', paddingTop: 64, gap: 12 },
    emptyTitle:     { fontSize: 18, fontWeight: '600', color: theme.textMuted },
    emptySub: {
      fontSize: 14, color: theme.textMuted,
      textAlign: 'center', paddingHorizontal: 32, lineHeight: 21,
    },
  });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatChip({ label, value, theme, styles }: {
  label: string; value: string;
  theme: Theme;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.statChip}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function PlanCard({ plan, styles, theme, t }: {
  plan: SleepPlan;
  styles: ReturnType<typeof createStyles>;
  theme: Theme;
  t: ReturnType<typeof useTranslation>['t'];
}) {
  const today = isToday(plan.planDate);
  const d = new Date(plan.planDate + 'T12:00:00');
  const dayName  = d.toLocaleDateString('en-US', { weekday: 'short' });
  const dateStr  = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <View style={[styles.planCard, today && styles.planCardToday]}>
      {today && <View style={styles.todayAccentBar} />}
      <View style={styles.planCardInner}>
        <View style={styles.planTopRow}>
          <View style={styles.planDayCol}>
            <View style={styles.planDayRow}>
              <Text style={[styles.planDayName, today && styles.planDayNameToday]}>{dayName}</Text>
              {today && (
                <View style={styles.todayBadge}>
                  <Text style={styles.todayBadgeText}>{t('today_badge')}</Text>
                </View>
              )}
            </View>
            <Text style={styles.planDateSmall}>{dateStr}</Text>
          </View>
          <View style={styles.planTimeCol}>
            <Text style={styles.planBedtime}>{fmt12(plan.recommendedBedtime)}</Text>
            <View style={styles.planWakeRow}>
              <Ionicons name="arrow-forward" size={11} color={theme.textMuted} style={{ marginRight: 3 }} />
              <Text style={styles.planWakeText}>{fmt12(plan.wakeTime)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.planBottomRow}>
          <View style={styles.sleepHoursChip}>
            <Ionicons name="time-outline" size={12} color={theme.textMuted} style={{ marginRight: 4 }} />
            <Text style={styles.sleepHoursText}>{plan.expectedHours.toFixed(1)} h</Text>
          </View>
          {plan.hasConflict ? (
            <View style={styles.conflictBadge}>
              <Ionicons name="warning" size={11} color={theme.error} style={{ marginRight: 3 }} />
              <Text style={styles.conflictBadgeText}>{t('plan_conflict')}</Text>
            </View>
          ) : (
            <View style={styles.onTrackBadge}>
              <Ionicons name="checkmark-circle" size={11} color={theme.success} style={{ marginRight: 3 }} />
              <Text style={styles.onTrackBadgeText}>{t('on_track_badge')}</Text>
            </View>
          )}
        </View>

        {plan.reasons.length > 0 && (
          <View style={styles.reasonsBlock}>
            {plan.reasons.map((r) => (
              <Text key={r.key} style={styles.reasonItem} numberOfLines={2}>· {r.detail}</Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function SleepPlanScreen() {
  const theme       = useTheme();
  const { t }       = useTranslation();
  const styles      = useMemo(() => createStyles(theme), [theme]);
  const weeklyPlans = useSleepStore((s) => s.weeklyPlans);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        <View style={styles.header}>
          <Text style={styles.title}>{t('sleep_plan_title')}</Text>
          <Text style={styles.subtitle}>{t('sleep_plan_subtitle')}</Text>
        </View>

        {weeklyPlans.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="moon-outline" size={52} color={theme.border} />
            <Text style={styles.emptyTitle}>{t('no_sleep_plan')}</Text>
            <Text style={styles.emptySub}>{t('no_sleep_plan_sub')}</Text>
          </View>
        ) : (
          <>
            <View style={styles.summaryRow}>
              <StatChip label={t('avg_bedtime')} value={avgBedtime(weeklyPlans)} theme={theme} styles={styles} />
              <View style={styles.summaryDivider} />
              <StatChip label={t('avg_sleep')} value={avgHours(weeklyPlans)} theme={theme} styles={styles} />
              <View style={styles.summaryDivider} />
              <StatChip
                label={t('on_target')}
                value={`${nightsOnTarget(weeklyPlans)} / ${weeklyPlans.length}`}
                theme={theme} styles={styles}
              />
            </View>

            <View style={styles.plansLabel}>
              <Text style={styles.sectionLabel}>{t('this_week_label')}</Text>
            </View>
            {weeklyPlans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} styles={styles} theme={theme} t={t} />
            ))}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
