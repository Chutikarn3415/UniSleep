import React, { useState, useMemo } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, Theme } from '@/constants/themes';
import { useTranslation } from '@/constants/translations';
import { useScheduleStore } from '@store/scheduleStore';
import { useSleepStore } from '@store/sleepStore';
import { useAuthStore } from '@store/authStore';
import { scheduleService } from '@services/scheduleService';
import { sleepService } from '@services/sleepService';
import type { ClassItem, DayOfWeek, SleepPlan } from '@/types';

// ─── Constants ────────────────────────────────────────────────────────────────

const DAYS: { key: DayOfWeek; short: string; label: string }[] = [
  { key: 'MONDAY',    short: 'Mon', label: 'Monday' },
  { key: 'TUESDAY',   short: 'Tue', label: 'Tuesday' },
  { key: 'WEDNESDAY', short: 'Wed', label: 'Wednesday' },
  { key: 'THURSDAY',  short: 'Thu', label: 'Thursday' },
  { key: 'FRIDAY',    short: 'Fri', label: 'Friday' },
  { key: 'SATURDAY',  short: 'Sat', label: 'Saturday' },
  { key: 'SUNDAY',    short: 'Sun', label: 'Sunday' },
];

const CLASS_ACCENTS = ['#7B4FAF', '#9B6FBF', '#8560B8', '#A07FC0', '#6B4F9F'];

// Timeline layout
const TL_START   = 6;                       // 6 AM
const TL_END     = 24;                      // midnight
const TL_HOURS   = TL_END - TL_START;       // 18
const PX_PER_HR  = 56;
const PX_PER_MIN = PX_PER_HR / 60;
const TL_HEIGHT  = TL_HOURS * PX_PER_HR;   // 1008
const TIME_W     = 48;                      // width of time-label column
const BLK_GAP    = 6;                       // gap between time col and blocks

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt12(t: string): string {
  const [h, m] = t.split(':').map(Number);
  const p = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${p}`;
}

function durationLabel(start: string, end: string): string {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const mins = (eh * 60 + em) - (sh * 60 + sm);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function todayDow(): DayOfWeek {
  const map: DayOfWeek[] = ['SUNDAY','MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY'];
  const d = map[new Date().getDay()];
  return d === 'SUNDAY' ? 'MONDAY' : d;
}

function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function todayStr(): string { return isoDate(new Date()); }

const MONTH_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DOW_SHORT   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function fmtEventDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return `${DOW_SHORT[d.getDay()]}, ${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
}

function toMins(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function minsToY(mins: number): number {
  return (mins - TL_START * 60) * PX_PER_MIN;
}

/** Mon–Sun dates for the current week */
function getWeekDates(): Array<{ dow: DayOfWeek; date: string; dayNum: number; short: string }> {
  const today = new Date();
  const dow = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
  return DAYS.map((d, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return { dow: d.key, date: isoDate(day), dayNum: day.getDate(), short: d.short };
  });
}

// ─── Sleep Impact helpers ─────────────────────────────────────────────────────

function calcSleepImpact(
  startTime: string,
  targetSleepHours: number,
): { bedStr: string; severity: 'green' | 'yellow' | 'red' } {
  const [evH, evM] = startTime.split(':').map(Number);
  const bedMins = evH * 60 + evM - 60 - Math.round(targetSleepHours * 60);
  const norm = ((bedMins % 1440) + 1440) % 1440;
  const bH = Math.floor(norm / 60), bM = norm % 60;
  const bedStr = fmt12(`${String(bH).padStart(2,'0')}:${String(bM).padStart(2,'0')}`);
  const severity: 'green' | 'yellow' | 'red' = norm < 360 ? 'red' : norm >= 1380 ? 'yellow' : 'green';
  return { bedStr, severity };
}

const IMPACT_COLORS = {
  green:  { bg: 'rgba(46,204,113,0.12)',  text: '#2ecc71', border: 'rgba(46,204,113,0.25)' },
  yellow: { bg: 'rgba(243,156,18,0.12)',  text: '#f39c12', border: 'rgba(243,156,18,0.25)' },
  red:    { bg: 'rgba(231,76,60,0.12)',   text: '#e74c3c', border: 'rgba(231,76,60,0.25)' },
};

function SleepImpactBadge({ bedStr, severity, sleepByLabel }: { bedStr: string; severity: 'green' | 'yellow' | 'red'; sleepByLabel: string }) {
  const emoji = severity === 'green' ? '😴' : severity === 'yellow' ? '⚠️' : '🚨';
  const c = IMPACT_COLORS[severity];
  return (
    <View style={[badge.wrap, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={[badge.text, { color: c.text }]}>{emoji} {sleepByLabel} {bedStr}</Text>
    </View>
  );
}
const badge = StyleSheet.create({
  wrap: {
    borderRadius: 8, borderWidth: 1,
    paddingHorizontal: 8, paddingVertical: 4,
    alignSelf: 'flex-start', marginTop: 6,
  },
  text: { fontSize: 11, fontWeight: '700' },
});

// ─── TimeField ────────────────────────────────────────────────────────────────

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const theme = useTheme();
  const s = useMemo(() => createStyles(theme), [theme]);
  const [h, m] = value.split(':').map(Number);
  const fmt = (n: number) => String(n).padStart(2, '0');
  const setH = (delta: number) => onChange(`${fmt((h + delta + 24) % 24)}:${fmt(m)}`);
  const setM = (delta: number) => onChange(`${fmt(h)}:${fmt((m + delta + 60) % 60)}`);
  return (
    <View style={s.timeFieldWrap}>
      <Text style={s.fieldLabel}>{label}</Text>
      <View style={s.timeRow}>
        <View style={s.timeUnit}>
          <TouchableOpacity onPress={() => setH(1)}  style={s.timeArrow}><Ionicons name="chevron-up"   size={20} color={theme.primaryLt} /></TouchableOpacity>
          <Text style={s.timeNum}>{fmt(h)}</Text>
          <TouchableOpacity onPress={() => setH(-1)} style={s.timeArrow}><Ionicons name="chevron-down" size={20} color={theme.primaryLt} /></TouchableOpacity>
        </View>
        <Text style={s.timeColon}>:</Text>
        <View style={s.timeUnit}>
          <TouchableOpacity onPress={() => setM(5)}  style={s.timeArrow}><Ionicons name="chevron-up"   size={20} color={theme.primaryLt} /></TouchableOpacity>
          <Text style={s.timeNum}>{fmt(m)}</Text>
          <TouchableOpacity onPress={() => setM(-5)} style={s.timeArrow}><Ionicons name="chevron-down" size={20} color={theme.primaryLt} /></TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

// ─── ClassModal ───────────────────────────────────────────────────────────────

interface ClassModalProps {
  visible:   boolean;
  editItem?: ClassItem;
  onClose:   () => void;
  onSaved:   (item: ClassItem) => void;
}

function ClassModal({ visible, editItem, onClose, onSaved }: ClassModalProps) {
  const theme = useTheme();
  const s = useMemo(() => createStyles(theme), [theme]);
  const { t } = useTranslation();
  const isEdit = !!editItem;
  const { isDemoMode } = useAuthStore();

  const [name,      setName]      = useState(editItem?.name      ?? '');
  const [day,       setDay]       = useState<DayOfWeek>(editItem?.dayOfWeek ?? 'MONDAY');
  const [startTime, setStartTime] = useState(editItem?.startTime ?? '09:00');
  const [endTime,   setEndTime]   = useState(editItem?.endTime   ?? '10:00');
  const [isSaving,  setIsSaving]  = useState(false);
  const [error,     setError]     = useState('');

  React.useEffect(() => {
    if (visible) {
      setName(editItem?.name      ?? '');
      setDay(editItem?.dayOfWeek  ?? 'MONDAY');
      setStartTime(editItem?.startTime ?? '09:00');
      setEndTime(editItem?.endTime     ?? '10:00');
      setError('');
    }
  }, [visible, editItem]);

  const handleClose = () => { setError(''); onClose(); };

  const handleSave = async () => {
    if (!name.trim()) { setError('Class name is required.'); return; }
    if (startTime >= endTime) { setError('End time must be after start time.'); return; }
    setError(''); setIsSaving(true);
    try {
      let saved: ClassItem;
      if (isDemoMode) {
        saved = {
          id: editItem?.id ?? `demo-${Date.now()}`,
          userId: 'demo', name: name.trim(),
          dayOfWeek: day, startTime, endTime,
          isRecurring: true,
        };
      } else if (isEdit && editItem) {
        saved = await scheduleService.updateClass(editItem.id, { name: name.trim(), dayOfWeek: day, startTime, endTime });
      } else {
        saved = await scheduleService.createClass({ name: name.trim(), dayOfWeek: day, startTime, endTime });
      }
      onSaved(saved);
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <KeyboardAvoidingView style={s.modalRoot} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.modalHeader}>
          <Text style={s.modalTitle}>{isEdit ? t('class_modal_edit') : t('class_modal_add')}</Text>
          <TouchableOpacity onPress={handleClose} style={s.modalClose}>
            <Ionicons name="close" size={22} color={theme.textMuted} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={s.modalContent} keyboardShouldPersistTaps="handled">
          <Text style={s.fieldLabel}>{t('field_name')}</Text>
          <TextInput
            style={s.textInput}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Data Structures"
            placeholderTextColor={theme.border}
            returnKeyType="done"
          />

          <Text style={[s.fieldLabel, { marginTop: 20 }]}>{t('field_day')}</Text>
          <View style={s.dayPills}>
            {DAYS.map((d) => (
              <TouchableOpacity
                key={d.key}
                style={[s.dayPill, d.key === day && s.dayPillSelected]}
                onPress={() => setDay(d.key)}
                activeOpacity={0.7}
              >
                <Text style={[s.dayPillText, d.key === day && s.dayPillTextSelected]}>{d.short}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={s.timesRow}>
            <TimeField label={t('field_start')} value={startTime} onChange={setStartTime} />
            <View style={s.timeSep} />
            <TimeField label={t('field_end')}   value={endTime}   onChange={setEndTime}   />
          </View>

          <View style={s.repeatRow}>
            <Ionicons name="repeat" size={16} color={theme.primaryLt} />
            <Text style={s.repeatText}>{t('recurring_class')}</Text>
          </View>

          {error ? <Text style={s.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={[s.submitBtn, isSaving && s.submitBtnDisabled]}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.8}
          >
            {isSaving
              ? <ActivityIndicator color="#fff" />
              : <Text style={s.submitBtnText}>{isEdit ? t('save_changes') : t('class_modal_add')}</Text>}
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── WeekStrip ────────────────────────────────────────────────────────────────

interface WeekStripProps {
  selectedDow: DayOfWeek;
  onSelect:    (dow: DayOfWeek, date: string) => void;
  classes:     ClassItem[];
  weeklyPlans: SleepPlan[];
  todayDate:   string;
  weekDates:   ReturnType<typeof getWeekDates>;
}

function WeekStrip({ selectedDow, onSelect, classes, weeklyPlans, todayDate, weekDates }: WeekStripProps) {
  const theme = useTheme();
  const ws = useMemo(() => createWeekStripStyles(theme), [theme]);
  const MAX_BAR_H = 24;
  const MAX_SLEEP = 9;

  return (
    <View style={ws.card}>
      <Text style={ws.heading}>THIS WEEK</Text>
      <View style={ws.row}>
        {weekDates.map(({ dow, date, dayNum, short }) => {
          const isSel   = dow === selectedDow;
          const isToday = date === todayDate;
          const itemCount = classes.filter(c =>
            (c.isRecurring && c.dayOfWeek === dow) ||
            (!c.isRecurring && c.eventDate === date)
          ).length;
          const plan    = weeklyPlans.find(p => p.planDate === date);
          const sleepH  = plan?.expectedHours ?? 0;
          const barH    = sleepH > 0 ? Math.max(Math.round((sleepH / MAX_SLEEP) * MAX_BAR_H), 4) : 3;
          const barClr  = sleepH === 0
            ? (theme.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)')
            : sleepH >= 7  ? theme.success
            : sleepH >= 5  ? theme.warning
            : theme.error;

          return (
            <TouchableOpacity
              key={dow}
              style={[ws.cell, isSel && ws.cellSel]}
              onPress={() => onSelect(dow, date)}
              activeOpacity={0.75}
            >
              <Text style={[ws.dayName, isToday && ws.todayText, isSel && ws.selText]}>
                {short}
              </Text>
              <Text style={[ws.dayNum, isToday && ws.todayNum, isSel && ws.selText]}>
                {dayNum}
              </Text>
              {/* Sleep duration bar */}
              <View style={ws.barTrack}>
                <View style={[ws.bar, {
                  height: barH,
                  backgroundColor: isSel ? 'rgba(255,255,255,0.7)' : barClr,
                }]} />
              </View>
              {/* Count badge */}
              {itemCount > 0 ? (
                <View style={[ws.countBadge, isSel && ws.countBadgeSel]}>
                  <Text style={[ws.countText, isSel && ws.countTextSel]}>{itemCount}</Text>
                </View>
              ) : (
                <View style={ws.countPlaceholder} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Legend */}
      <View style={ws.legend}>
        <View style={ws.legendItem}>
          <View style={[ws.legendSwatch, { backgroundColor: theme.success }]} />
          <Text style={ws.legendText}>≥ 7h</Text>
        </View>
        <View style={ws.legendItem}>
          <View style={[ws.legendSwatch, { backgroundColor: theme.warning }]} />
          <Text style={ws.legendText}>5 – 7h</Text>
        </View>
        <View style={ws.legendItem}>
          <View style={[ws.legendSwatch, { backgroundColor: theme.error }]} />
          <Text style={ws.legendText}>{'< 5h'}</Text>
        </View>
        <Text style={ws.legendHint}>bar = planned sleep</Text>
      </View>
    </View>
  );
}

function createWeekStripStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      marginHorizontal: 16, marginBottom: 4,
      backgroundColor: theme.surface,
      borderRadius: 18, borderWidth: 1, borderColor: theme.border,
      paddingHorizontal: 12, paddingTop: 14, paddingBottom: 10,
    },
    heading: {
      fontSize: 10, fontWeight: '700', color: theme.textMuted,
      letterSpacing: 1.3, marginBottom: 12,
    },
    row: { flexDirection: 'row', justifyContent: 'space-between' },
    cell: {
      flex: 1, alignItems: 'center',
      paddingVertical: 8, paddingHorizontal: 2,
      borderRadius: 14, gap: 3,
    },
    cellSel:   { backgroundColor: theme.primary },
    dayName:   { fontSize: 10, fontWeight: '600', color: theme.textMuted },
    dayNum:    { fontSize: 15, fontWeight: '700', color: theme.text },
    selText:   { color: '#FFFFFF' },
    todayText: { color: theme.primaryLt },
    todayNum:  { color: theme.primaryLt, fontWeight: '800' },
    barTrack: {
      height: 28, width: 5,
      backgroundColor: theme.isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
      borderRadius: 3, justifyContent: 'flex-end', overflow: 'hidden',
    },
    bar: { width: 5, borderRadius: 3 },
    countBadge: {
      minWidth: 18, height: 16, borderRadius: 8,
      backgroundColor: theme.isDark ? 'rgba(123,79,175,0.22)' : 'rgba(107,63,168,0.12)',
      borderWidth: 1, borderColor: theme.border,
      alignItems: 'center', justifyContent: 'center',
      paddingHorizontal: 4,
    },
    countBadgeSel:    { backgroundColor: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.35)' },
    countText:        { fontSize: 9, fontWeight: '700', color: theme.primaryLt },
    countTextSel:     { color: '#fff' },
    countPlaceholder: { height: 16 },

    legend: {
      flexDirection: 'row', alignItems: 'center', gap: 10,
      marginTop: 10, paddingTop: 8,
      borderTopWidth: 1, borderTopColor: theme.border,
    },
    legendItem:  { flexDirection: 'row', alignItems: 'center', gap: 4 },
    legendSwatch: { width: 8, height: 8, borderRadius: 2 },
    legendText:  { fontSize: 10, color: theme.textMuted },
    legendHint:  { fontSize: 10, color: theme.border, marginLeft: 'auto' },
  });
}

// ─── DayTimeline ──────────────────────────────────────────────────────────────

const HOUR_LABELS: Record<number, string> = {
  6: '6 AM', 7: '7 AM', 8: '8 AM', 9: '9 AM', 10: '10 AM', 11: '11 AM',
  12: '12 PM', 13: '1 PM', 14: '2 PM', 15: '3 PM', 16: '4 PM', 17: '5 PM',
  18: '6 PM', 19: '7 PM', 20: '8 PM', 21: '9 PM', 22: '10 PM', 23: '11 PM', 24: '12 AM',
};

interface DayTimelineProps {
  dayClasses:  ClassItem[];
  dayEvents:   ClassItem[];
  sleepPlan:   SleepPlan | null;
  isToday:     boolean;
  onLongPress: (item: ClassItem) => void;
}

function DayTimeline({ dayClasses, dayEvents, sleepPlan, isToday, onLongPress }: DayTimelineProps) {
  const theme = useTheme();
  const tl = useMemo(() => createDayTimelineStyles(theme), [theme]);
  const now     = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const showNow = isToday && nowMins >= TL_START * 60 && nowMins < TL_END * 60;

  // Sleep block: from bedtime → bottom of timeline (midnight)
  let sleepTop = 0, sleepBlockH = 0, showSleep = false;
  if (sleepPlan) {
    const bedM = toMins(sleepPlan.recommendedBedtime);
    // Show only if bedtime falls within the timeline window (6AM–midnight)
    if (bedM >= TL_START * 60 && bedM < TL_END * 60) {
      showSleep   = true;
      sleepTop    = minsToY(bedM);
      sleepBlockH = Math.max(TL_HEIGHT - sleepTop, 22);
    }
  }

  const isEmpty = dayClasses.length === 0 && dayEvents.length === 0 && !showSleep;

  return (
    <View style={tl.container}>
      <View style={{ height: TL_HEIGHT + PX_PER_HR, position: 'relative' }}>

        {/* ── Hour grid lines + labels ── */}
        {Array.from({ length: TL_HOURS + 1 }, (_, i) => TL_START + i).map(h => (
          <View key={h} style={[tl.hourRow, { top: minsToY(h * 60) }]}>
            <Text style={tl.hourLabel}>{HOUR_LABELS[h]}</Text>
            <View style={tl.gridLine} />
          </View>
        ))}

        {/* ── Empty hint ── */}
        {isEmpty && (
          <View style={[tl.emptyHint, { top: minsToY(9 * 60) + 8 }]}>
            <Ionicons name="calendar-outline" size={28} color={theme.border} />
            <Text style={tl.emptyHintTitle}>Free day</Text>
            <Text style={tl.emptyHintSub}>Tap + to add a class</Text>
          </View>
        )}

        {/* ── Sleep window block ── */}
        {showSleep && sleepPlan && (
          <View style={[tl.block, {
            top: sleepTop, height: sleepBlockH,
            left: TIME_W + BLK_GAP, right: 0,
            backgroundColor: 'rgba(15,40,90,0.82)',
            borderColor: '#2980b9',
          }]}>
            <View style={[tl.blockBar, { backgroundColor: '#3498db' }]} />
            <View style={tl.blockBody}>
              <View style={tl.blockTitleRow}>
                <Ionicons name="moon" size={10} color="#7FB3D3" />
                <Text style={[tl.blockTitle, { color: '#A8D4EE' }]} numberOfLines={1}>
                  Sleep · {fmt12(sleepPlan.recommendedBedtime)}
                </Text>
              </View>
              {sleepBlockH >= 44 && (
                <Text style={[tl.blockSub, { color: '#7FB3D3' }]}>
                  wake {fmt12(sleepPlan.wakeTime)} · {sleepPlan.expectedHours}h
                </Text>
              )}
              {sleepBlockH >= 22 && sleepBlockH < 44 && (
                <Text style={[tl.blockSub, { color: '#7FB3D3' }]}>
                  → wake {fmt12(sleepPlan.wakeTime)}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* ── Class blocks (recurring weekly) ── */}
        {dayClasses.map((cls, idx) => {
          const startM = toMins(cls.startTime);
          const endM   = toMins(cls.endTime);
          if (startM < TL_START * 60 || startM >= TL_END * 60) return null;
          const top     = minsToY(startM);
          const blockH  = Math.max((Math.min(endM, TL_END * 60) - startM) * PX_PER_MIN, 22);
          const accent  = CLASS_ACCENTS[idx % CLASS_ACCENTS.length];
          return (
            <TouchableOpacity
              key={cls.id}
              style={[tl.block, {
                top, height: blockH,
                left: TIME_W + BLK_GAP, right: 0,
                backgroundColor: 'rgba(123,79,175,0.22)',
                borderColor: accent,
              }]}
              onLongPress={() => onLongPress(cls)}
              activeOpacity={0.8}
              delayLongPress={400}
            >
              <View style={[tl.blockBar, { backgroundColor: accent }]} />
              <View style={tl.blockBody}>
                <Text style={[tl.blockTitle, { color: '#fff' }]} numberOfLines={1}>{cls.name}</Text>
                {blockH >= 42 && (
                  <Text style={[tl.blockSub, { color: theme.textMuted }]}>
                    {fmt12(cls.startTime)} – {fmt12(cls.endTime)}
                    {cls.location ? `  ·  ${cls.location}` : `  ·  ${durationLabel(cls.startTime, cls.endTime)}`}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        {/* ── One-time event blocks ── */}
        {dayEvents.map((evt) => {
          const startM = toMins(evt.startTime);
          const endM   = toMins(evt.endTime);
          if (startM < TL_START * 60 || startM >= TL_END * 60) return null;
          const top    = minsToY(startM);
          const blockH = Math.max((Math.min(endM, TL_END * 60) - startM) * PX_PER_MIN, 22);
          return (
            <TouchableOpacity
              key={evt.id}
              style={[tl.block, {
                top, height: blockH,
                left: TIME_W + BLK_GAP, right: 0,
                backgroundColor: 'rgba(224,92,122,0.14)',
                borderColor: '#E05C7A',
              }]}
              onLongPress={() => onLongPress(evt)}
              activeOpacity={0.8}
              delayLongPress={400}
            >
              <View style={[tl.blockBar, { backgroundColor: '#E05C7A' }]} />
              <View style={tl.blockBody}>
                <Text style={[tl.blockTitle, { color: '#F08098' }]} numberOfLines={1}>{evt.name}</Text>
                {blockH >= 42 && (
                  <Text style={[tl.blockSub, { color: '#E05C7A', opacity: 0.75 }]}>
                    {fmt12(evt.startTime)} – {fmt12(evt.endTime)}
                    {evt.location ? `  ·  ${evt.location}` : ''}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}

        {/* ── Current time indicator ── */}
        {showNow && (
          <View style={[tl.nowRow, { top: minsToY(nowMins) }]}>
            <View style={tl.nowDot} />
            <View style={tl.nowLine} />
          </View>
        )}

      </View>
    </View>
  );
}

function createDayTimelineStyles(theme: Theme) {
  return StyleSheet.create({
    container: { paddingHorizontal: 16, paddingTop: 4 },

    hourRow: {
      position: 'absolute', left: 0, right: 0,
      flexDirection: 'row', alignItems: 'center',
    },
    hourLabel: {
      width: TIME_W, fontSize: 9, fontWeight: '600',
      color: theme.textMuted, textAlign: 'right', paddingRight: 8,
    },
    gridLine: {
      flex: 1, height: StyleSheet.hairlineWidth,
      backgroundColor: theme.isDark ? 'rgba(58,31,92,0.8)' : 'rgba(107,63,168,0.15)',
    },

    block: {
      position: 'absolute',
      borderRadius: 8, borderWidth: 1,
      overflow: 'hidden', flexDirection: 'row',
    },
    blockBar:      { width: 3, alignSelf: 'stretch' },
    blockBody:     { flex: 1, paddingHorizontal: 6, paddingVertical: 4, justifyContent: 'center' },
    blockTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    blockTitle:    { fontSize: 11, fontWeight: '700', lineHeight: 14, flex: 1 },
    blockSub:      { fontSize: 10, marginTop: 2, lineHeight: 13 },

    emptyHint: {
      position: 'absolute', left: TIME_W + BLK_GAP, right: 0,
      alignItems: 'center', gap: 6,
    },
    emptyHintTitle: { fontSize: 15, fontWeight: '600', color: theme.textMuted },
    emptyHintSub:   { fontSize: 12, color: theme.border },

    nowRow: {
      position: 'absolute', left: 0, right: 0,
      flexDirection: 'row', alignItems: 'center',
      zIndex: 20,
    },
    nowDot: {
      width: 8, height: 8, borderRadius: 4,
      backgroundColor: theme.error,
      marginLeft: TIME_W - 4,
    },
    nowLine: { flex: 1, height: 2, backgroundColor: theme.error },
  });
}

// ─── UpcomingRow ──────────────────────────────────────────────────────────────

interface UpcomingRowProps {
  item:             ClassItem;
  targetSleepHours: number;
  onLongPress:      () => void;
}

function UpcomingRow({ item, targetSleepHours, onLongPress }: UpcomingRowProps) {
  const theme = useTheme();
  const s = useMemo(() => createStyles(theme), [theme]);
  const { t } = useTranslation();
  const impact = calcSleepImpact(item.startTime, targetSleepHours);
  return (
    <TouchableOpacity
      style={s.upcomingRow}
      onLongPress={onLongPress}
      activeOpacity={0.8}
      delayLongPress={400}
    >
      <View style={s.upcomingDateBadge}>
        <Text style={s.upcomingDateText}>{item.eventDate ? fmtEventDate(item.eventDate) : '—'}</Text>
      </View>
      <View style={s.upcomingBody}>
        <Text style={s.upcomingName} numberOfLines={1}>{item.name}</Text>
        <Text style={s.upcomingTime}>
          {fmt12(item.startTime)} — {fmt12(item.endTime)}
          {item.location ? `  ·  ${item.location}` : ''}
        </Text>
        <SleepImpactBadge bedStr={impact.bedStr} severity={impact.severity} sleepByLabel={t('sleep_by_badge')} />
      </View>
      <Ionicons name="calendar-outline" size={16} color={theme.textMuted} style={{ marginLeft: 8 }} />
    </TouchableOpacity>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function ScheduleScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const s = useMemo(() => createStyles(theme), [theme]);

  const [selectedDow,  setSelectedDow]  = useState<DayOfWeek>(todayDow());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr());
  const [modalVisible, setModalVisible] = useState(false);
  const [editItem,     setEditItem]     = useState<ClassItem | undefined>(undefined);

  const classes        = useScheduleStore((s) => s.classes);
  const addClass       = useScheduleStore((s) => s.addClass);
  const updateClass    = useScheduleStore((s) => s.updateClass);
  const deleteClass    = useScheduleStore((s) => s.deleteClass);
  const weeklyPlans    = useSleepStore((s) => s.weeklyPlans);
  const setTodayPlan   = useSleepStore((s) => s.setTodayPlan);
  const setWeeklyPlans = useSleepStore((s) => s.setWeeklyPlans);
  const { isDemoMode, user } = useAuthStore();

  const targetSleepHours = user?.targetSleepHours ?? 7.5;
  const today     = todayStr();
  const weekDates = useMemo(getWeekDates, []);

  const handleSelectDay = (dow: DayOfWeek, date: string) => {
    setSelectedDow(dow);
    setSelectedDate(date);
  };

  // Recurring classes for selected day-of-week
  const dayClasses = [...classes]
    .filter(c => c.isRecurring && c.dayOfWeek === selectedDow)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // One-time events on the selected date
  const dayEvents = [...classes]
    .filter(c => !c.isRecurring && c.eventDate === selectedDate)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Sleep plan for the selected date
  const sleepPlan = weeklyPlans.find(p => p.planDate === selectedDate) ?? null;

  // Future one-time events (upcoming section)
  const upcomingEvents = [...classes]
    .filter(c => !c.isRecurring && !!c.eventDate && c.eventDate > today)
    .sort((a, b) => {
      const dc = (a.eventDate ?? '').localeCompare(b.eventDate ?? '');
      return dc !== 0 ? dc : a.startTime.localeCompare(b.startTime);
    });

  const selectedDayLabel  = DAYS.find(d => d.key === selectedDow)?.label ?? '';
  const isSelectedToday   = selectedDate === today;
  const hasConflict       = sleepPlan?.hasConflict ?? false;

  const totalClassH = dayClasses.reduce((sum, c) => {
    const [sh, sm] = c.startTime.split(':').map(Number);
    const [eh, em] = c.endTime.split(':').map(Number);
    return sum + (eh * 60 + em - (sh * 60 + sm)) / 60;
  }, 0);

  const openAddModal  = () => { setEditItem(undefined); setModalVisible(true); };
  const openEditModal = (item: ClassItem) => { setEditItem(item); setModalVisible(true); };

  const handleLongPress = (item: ClassItem) => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({
        options: ['Cancel', 'Edit', 'Delete'],
        destructiveButtonIndex: 2, cancelButtonIndex: 0,
        title: item.name,
      }, (idx) => {
        if (idx === 1) openEditModal(item);
        if (idx === 2) confirmDelete(item);
      });
    } else {
      Alert.alert(item.name, 'What would you like to do?', [
        { text: 'Edit',   onPress: () => openEditModal(item) },
        { text: 'Delete', style: 'destructive', onPress: () => confirmDelete(item) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const confirmDelete = (item: ClassItem) => {
    Alert.alert('Delete', `Remove "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          if (!isDemoMode) {
            try { await scheduleService.deleteClass(item.id); } catch { /* ignore */ }
          }
          deleteClass(item.id);
        },
      },
    ]);
  };

  const handleModalSaved = async (item: ClassItem) => {
    if (editItem) updateClass(item.id, item);
    else          addClass(item);
    setModalVisible(false);
    setEditItem(undefined);

    if (!isDemoMode) {
      try {
        const t    = new Date().toISOString().split('T')[0];
        const wEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        await sleepService.generatePlan();
        const [todayPl, weekPl] = await Promise.all([
          sleepService.getTodayPlan().catch(() => null),
          sleepService.getWeeklyPlans(t, wEnd).catch(() => []),
        ]);
        if (todayPl) setTodayPlan(todayPl);
        if (weekPl)  setWeeklyPlans(weekPl);
      } catch { /* non-critical */ }
    }
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <ClassModal
        visible={modalVisible}
        editItem={editItem}
        onClose={() => { setModalVisible(false); setEditItem(undefined); }}
        onSaved={handleModalSaved}
      />

      {/* ── Header ── */}
      <View style={s.headerRow}>
        <View>
          <Text style={s.title}>{t('schedule_title')}</Text>
          <Text style={s.subtitle}>Timeline view</Text>
        </View>
        <TouchableOpacity style={s.addBtn} onPress={openAddModal} activeOpacity={0.8}>
          <Ionicons name="add" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* ── Week strip ── */}
      <WeekStrip
        selectedDow={selectedDow}
        onSelect={handleSelectDay}
        classes={classes}
        weeklyPlans={weeklyPlans}
        todayDate={today}
        weekDates={weekDates}
      />

      {/* ── Scrollable content ── */}
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Day header */}
        <View style={s.dayHeader}>
          <View style={{ flex: 1 }}>
            <View style={s.dayTitleRow}>
              <Text style={s.dayLabel}>{selectedDayLabel}</Text>
              {isSelectedToday && (
                <View style={s.todayPill}>
                  <Text style={s.todayPillText}>{t('today_badge')}</Text>
                </View>
              )}
            </View>
            {(dayClasses.length > 0 || dayEvents.length > 0) && (
              <Text style={s.daySummary}>
                {[
                  dayClasses.length > 0 && `${dayClasses.length} class${dayClasses.length !== 1 ? 'es' : ''} · ${totalClassH.toFixed(1)}h`,
                  dayEvents.length > 0  && `${dayEvents.length} event${dayEvents.length !== 1 ? 's' : ''}`,
                  hasConflict && '⚠️ conflict',
                ].filter(Boolean).join('  ·  ')}
              </Text>
            )}
          </View>
          {/* Sleep chip */}
          {sleepPlan && (
            <View style={[s.sleepChip, hasConflict && s.sleepChipWarn]}>
              <Ionicons name="moon" size={12} color={hasConflict ? theme.warning : '#7FB3D3'} />
              <Text style={[s.sleepChipText, hasConflict && { color: theme.warning }]}>
                {fmt12(sleepPlan.recommendedBedtime)}
              </Text>
            </View>
          )}
        </View>

        {/* Legend row */}
        <View style={s.legendRow}>
          <View style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: theme.primaryLt }]} />
            <Text style={s.legendText}>Class</Text>
          </View>
          <View style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: '#E05C7A' }]} />
            <Text style={s.legendText}>Event</Text>
          </View>
          <View style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: '#3498db' }]} />
            <Text style={s.legendText}>Sleep</Text>
          </View>
          {isSelectedToday && (
            <View style={s.legendItem}>
              <View style={[s.legendLine]} />
              <Text style={s.legendText}>Now</Text>
            </View>
          )}
        </View>

        {/* Timeline */}
        <DayTimeline
          dayClasses={dayClasses}
          dayEvents={dayEvents}
          sleepPlan={sleepPlan}
          isToday={isSelectedToday}
          onLongPress={handleLongPress}
        />

        {/* Upcoming one-time events */}
        {upcomingEvents.length > 0 && (
          <View style={s.upcomingSection}>
            <View style={s.upcomingHeader}>
              <Ionicons name="time-outline" size={14} color={theme.textMuted} />
              <Text style={s.upcomingLabel}>{t('upcoming_section')}</Text>
            </View>
            {upcomingEvents.map(evt => (
              <UpcomingRow
                key={evt.id}
                item={evt}
                targetSleepHours={targetSleepHours}
                onLongPress={() => handleLongPress(evt)}
              />
            ))}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function createStyles(theme: Theme) {
  return StyleSheet.create({
    safe:    { flex: 1, backgroundColor: theme.background },
    scroll:  { flex: 1 },
    content: { paddingBottom: 20 },

    // Header
    headerRow: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12,
    },
    title:    { fontSize: 28, fontWeight: '800', color: theme.text, letterSpacing: -0.3 },
    subtitle: { fontSize: 14, color: theme.textMuted, marginTop: 2 },
    addBtn: {
      width: 42, height: 42, borderRadius: 21,
      backgroundColor: theme.primary,
      alignItems: 'center', justifyContent: 'center',
    },

    // Day header
    dayHeader: {
      flexDirection: 'row', alignItems: 'center',
      paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10,
      gap: 12,
    },
    dayTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    dayLabel:    { fontSize: 20, fontWeight: '700', color: theme.text },
    todayPill: {
      backgroundColor: 'rgba(123,79,175,0.18)',
      borderRadius: 10, borderWidth: 1, borderColor: theme.primaryLt,
      paddingHorizontal: 8, paddingVertical: 2,
    },
    todayPillText: { fontSize: 11, fontWeight: '600', color: theme.primaryLt },
    daySummary:    { fontSize: 12, color: theme.textMuted, marginTop: 3 },

    sleepChip: {
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: 'rgba(15,40,90,0.6)',
      borderRadius: 20, borderWidth: 1, borderColor: '#2980b9',
      paddingHorizontal: 10, paddingVertical: 5,
    },
    sleepChipWarn: {
      backgroundColor: 'rgba(243,156,18,0.10)',
      borderColor: theme.warning,
    },
    sleepChipText: { fontSize: 12, color: '#7FB3D3', fontWeight: '600' },

    // Legend row
    legendRow: {
      flexDirection: 'row', alignItems: 'center', gap: 14,
      paddingHorizontal: 20, paddingBottom: 10,
    },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    legendDot:  { width: 8, height: 8, borderRadius: 4 },
    legendLine: { width: 14, height: 2, borderRadius: 1, backgroundColor: theme.error },
    legendText: { fontSize: 11, color: theme.textMuted },

    // Upcoming section
    upcomingSection: {
      marginTop: 28, marginHorizontal: 16,
      backgroundColor: theme.surface,
      borderRadius: 16, borderWidth: 1, borderColor: theme.border,
      overflow: 'hidden',
    },
    upcomingHeader: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10,
      borderBottomWidth: 1, borderBottomColor: theme.border,
    },
    upcomingLabel: { fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2 },
    upcomingRow: {
      flexDirection: 'row', alignItems: 'flex-start',
      paddingHorizontal: 16, paddingVertical: 12,
      borderBottomWidth: 1, borderBottomColor: theme.border,
    },
    upcomingDateBadge: {
      backgroundColor: 'rgba(123,79,175,0.12)',
      borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4,
      marginRight: 12, minWidth: 80, alignItems: 'center', marginTop: 2,
    },
    upcomingDateText: { fontSize: 11, fontWeight: '700', color: theme.primaryLt },
    upcomingBody:     { flex: 1 },
    upcomingName:     { fontSize: 14, fontWeight: '600', color: theme.text, marginBottom: 2 },
    upcomingTime:     { fontSize: 12, color: theme.textMuted },

    // Modal
    modalRoot: { flex: 1, backgroundColor: theme.background },
    modalHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: 20, paddingVertical: 16,
      borderBottomWidth: 1, borderBottomColor: theme.border,
    },
    modalTitle: { fontSize: 20, fontWeight: '700', color: theme.text },
    modalClose: {
      width: 36, height: 36, borderRadius: 18,
      backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center',
    },
    modalContent: { paddingHorizontal: 20, paddingTop: 20 },
    fieldLabel: {
      fontSize: 11, fontWeight: '700', color: theme.textMuted,
      letterSpacing: 1.2, marginBottom: 8,
    },
    textInput: {
      backgroundColor: theme.surface, borderRadius: 12,
      borderWidth: 1, borderColor: theme.border,
      paddingHorizontal: 14, paddingVertical: 13,
      fontSize: 15, color: theme.text,
    },
    dayPills:         { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    dayPill: {
      paddingHorizontal: 14, paddingVertical: 8,
      borderRadius: 20, borderWidth: 1, borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    dayPillSelected:     { backgroundColor: theme.primary, borderColor: theme.primaryLt },
    dayPillText:         { fontSize: 13, fontWeight: '600', color: theme.textMuted },
    dayPillTextSelected: { color: '#fff' },
    timesRow:      { flexDirection: 'row', marginTop: 20 },
    timeSep:       { width: 20 },
    timeFieldWrap: { flex: 1 },
    timeRow:       { flexDirection: 'row', alignItems: 'center', gap: 8 },
    timeUnit:      { alignItems: 'center', gap: 2 },
    timeArrow:     { padding: 4 },
    timeNum: {
      fontSize: 34, fontWeight: '800', color: theme.text,
      width: 52, textAlign: 'center',
    },
    timeColon: { fontSize: 28, fontWeight: '800', color: theme.textMuted, marginBottom: 4 },
    repeatRow: {
      flexDirection: 'row', alignItems: 'center', gap: 8,
      marginTop: 20, paddingVertical: 12,
      backgroundColor: 'rgba(123,79,175,0.10)',
      borderRadius: 10, paddingHorizontal: 12,
    },
    repeatText:        { fontSize: 13, color: theme.primaryLt, fontWeight: '500' },
    errorText:         { fontSize: 13, color: theme.error, marginTop: 12 },
    submitBtn: {
      backgroundColor: theme.primary, borderRadius: 14,
      paddingVertical: 16, alignItems: 'center', marginTop: 24,
    },
    submitBtnDisabled: { opacity: 0.6 },
    submitBtnText:     { color: '#fff', fontSize: 16, fontWeight: '700' },
  });
}
