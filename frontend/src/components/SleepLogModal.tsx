import React, { useState, useMemo, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, Theme } from '@/constants/themes';
import { useTranslation } from '@/constants/translations';
import { useSleepStore } from '@store/sleepStore';
import { sleepService } from '@services/sleepService';

// ─── Time picker wheel (hour + minute drums) ──────────────────────────────────

function TimePicker({
  value,
  onChange,
  theme,
}: {
  value: string; // "HH:mm"
  onChange: (v: string) => void;
  theme: Theme;
}) {
  const [h, m] = value.split(':').map(Number);

  const bump = (field: 'h' | 'm', delta: number) => {
    if (field === 'h') {
      const nh = ((h + delta) % 24 + 24) % 24;
      onChange(`${String(nh).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    } else {
      const nm = ((m + delta) % 60 + 60) % 60;
      onChange(`${String(h).padStart(2, '0')}:${String(nm).padStart(2, '0')}`);
    }
  };

  const fmt12 = (hh: number, mm: number) => {
    const p = hh >= 12 ? 'PM' : 'AM';
    return { h12: `${hh % 12 === 0 ? 12 : hh % 12}`, mins: String(mm).padStart(2, '0'), period: p };
  };

  const { h12, mins, period } = fmt12(h, m);

  const colStyle = { alignItems: 'center' as const, width: 56 };
  const valStyle = { fontSize: 26, fontWeight: '700' as const, color: theme.text, minWidth: 36, textAlign: 'center' as const };
  const btnStyle = { padding: 8 };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      {/* Hour */}
      <View style={colStyle}>
        <TouchableOpacity style={btnStyle} onPress={() => bump('h', 1)}>
          <Ionicons name="chevron-up" size={20} color={theme.primary} />
        </TouchableOpacity>
        <Text style={valStyle}>{h12}</Text>
        <TouchableOpacity style={btnStyle} onPress={() => bump('h', -1)}>
          <Ionicons name="chevron-down" size={20} color={theme.primary} />
        </TouchableOpacity>
      </View>
      <Text style={{ fontSize: 26, fontWeight: '700', color: theme.text }}>:</Text>
      {/* Minute */}
      <View style={colStyle}>
        <TouchableOpacity style={btnStyle} onPress={() => bump('m', 5)}>
          <Ionicons name="chevron-up" size={20} color={theme.primary} />
        </TouchableOpacity>
        <Text style={valStyle}>{mins}</Text>
        <TouchableOpacity style={btnStyle} onPress={() => bump('m', -5)}>
          <Ionicons name="chevron-down" size={20} color={theme.primary} />
        </TouchableOpacity>
      </View>
      {/* AM/PM */}
      <View style={colStyle}>
        <TouchableOpacity style={btnStyle} onPress={() => bump('h', 12)}>
          <Ionicons name="chevron-up" size={20} color={theme.primary} />
        </TouchableOpacity>
        <Text style={[valStyle, { fontSize: 16 }]}>{period}</Text>
        <TouchableOpacity style={btnStyle} onPress={() => bump('h', -12)}>
          <Ionicons name="chevron-down" size={20} color={theme.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Star rating ──────────────────────────────────────────────────────────────

function StarRating({
  value,
  onChange,
  theme,
}: {
  value: number;
  onChange: (v: number) => void;
  theme: Theme;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity key={star} onPress={() => onChange(star)} hitSlop={6}>
          <Ionicons
            name={star <= value ? 'star' : 'star-outline'}
            size={32}
            color={star <= value ? '#F4C542' : theme.border}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function createStyles(theme: Theme) {
  return StyleSheet.create({
    overlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
    sheet:     { backgroundColor: theme.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40 },
    handle:    { width: 40, height: 4, backgroundColor: theme.border, borderRadius: 2, alignSelf: 'center', marginTop: 12, marginBottom: 4 },
    header:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: theme.border },
    title:     { flex: 1, fontSize: 18, fontWeight: '700', color: theme.text },
    subtitle:  { fontSize: 12, color: theme.textMuted, marginTop: 1 },
    closeBtn:  { padding: 4 },
    scroll:    { maxHeight: 520 },
    content:   { paddingHorizontal: 20, paddingTop: 16, gap: 20 },

    section:   { gap: 8 },
    label:     { fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, textTransform: 'uppercase' },

    pickerCard:{ backgroundColor: theme.background, borderRadius: 14, borderWidth: 1, borderColor: theme.border, paddingVertical: 12 },

    calcRow:   { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: theme.background, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: theme.border },
    calcText:  { fontSize: 14, color: theme.textMuted },
    calcHours: { fontSize: 14, fontWeight: '700', color: theme.primaryLt },

    notesInput:{
      backgroundColor: theme.background, borderRadius: 12,
      borderWidth: 1, borderColor: theme.border,
      padding: 12, color: theme.text, fontSize: 14, lineHeight: 20,
      minHeight: 72, textAlignVertical: 'top',
    },

    saveBtn: {
      marginHorizontal: 20, marginTop: 20,
      backgroundColor: theme.primary, borderRadius: 14,
      paddingVertical: 15, alignItems: 'center',
    },
    saveBtnText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
    saveBtnDisabled: { opacity: 0.5 },
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function calcHours(bedtime: string, wakeTime: string): number {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  let bedMins  = bh * 60 + bm;
  let wakeMins = wh * 60 + wm;
  if (wakeMins <= bedMins) wakeMins += 24 * 60;
  return Math.round(((wakeMins - bedMins) / 60) * 10) / 10;
}

// ─── Modal ────────────────────────────────────────────────────────────────────

export interface SleepLogModalProps {
  visible: boolean;
  onClose: () => void;
  /** ISO date "YYYY-MM-DD" for the sleep night being logged */
  date: string;
  plannedBedtime: string;  // "HH:mm" — prefill
  plannedWakeTime: string; // "HH:mm" — prefill
}

export default function SleepLogModal({
  visible,
  onClose,
  date,
  plannedBedtime,
  plannedWakeTime,
}: SleepLogModalProps) {
  const theme   = useTheme();
  const { t }   = useTranslation();
  const styles  = useMemo(() => createStyles(theme), [theme]);
  const addSleepLog = useSleepStore((s) => s.addSleepLog);

  const [bedtime,  setBedtime]  = useState(plannedBedtime);
  const [wakeTime, setWakeTime] = useState(plannedWakeTime);
  const [quality,  setQuality]  = useState(0);
  const [notes,    setNotes]    = useState('');
  const [saving,   setSaving]   = useState(false);

  // Reset state each time the modal opens
  const handleShow = useCallback(() => {
    setBedtime(plannedBedtime);
    setWakeTime(plannedWakeTime);
    setQuality(0);
    setNotes('');
  }, [plannedBedtime, plannedWakeTime]);

  const hours = calcHours(bedtime, wakeTime);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const saved = await sleepService.logActualSleep({
        date,
        plannedBedtime,
        actualBedtime:  bedtime,
        actualWakeTime: wakeTime,
        quality:        quality > 0 ? quality : undefined,
        notes:          notes.trim() || undefined,
      });
      addSleepLog(saved);
      onClose();
    } catch (e: any) {
      Alert.alert(t('error_title'), e?.message ?? 'Failed to save sleep log.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onShow={handleShow}
      onRequestClose={onClose}
    >
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} onPress={() => {}}>
          <View style={styles.sheet}>
            <View style={styles.handle} />

            {/* Header */}
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{t('log_sleep_title')}</Text>
                <Text style={styles.subtitle}>{t('log_sleep_sub')}</Text>
              </View>
              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <Ionicons name="close" size={22} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
              {/* Actual bedtime */}
              <View style={styles.section}>
                <Text style={styles.label}>{t('actual_bedtime_label')}</Text>
                <View style={styles.pickerCard}>
                  <TimePicker value={bedtime} onChange={setBedtime} theme={theme} />
                </View>
              </View>

              {/* Actual wake time */}
              <View style={styles.section}>
                <Text style={styles.label}>{t('actual_wake_label')}</Text>
                <View style={styles.pickerCard}>
                  <TimePicker value={wakeTime} onChange={setWakeTime} theme={theme} />
                </View>
              </View>

              {/* Calculated hours */}
              <View style={styles.calcRow}>
                <Ionicons name="time-outline" size={16} color={theme.textMuted} />
                <Text style={styles.calcText}>{t('hours_calc_label')}:</Text>
                <Text style={styles.calcHours}>{hours.toFixed(1)} h</Text>
              </View>

              {/* Quality */}
              <View style={styles.section}>
                <Text style={styles.label}>{t('sleep_quality_label')}</Text>
                <StarRating value={quality} onChange={setQuality} theme={theme} />
              </View>

              {/* Notes */}
              <View style={styles.section}>
                <Text style={styles.label}>{t('notes_label')}</Text>
                <TextInput
                  style={styles.notesInput}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder={t('notes_placeholder')}
                  placeholderTextColor={theme.textMuted}
                  multiline
                  maxLength={300}
                />
              </View>
            </ScrollView>

            {/* Save button */}
            <TouchableOpacity
              style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving
                ? <ActivityIndicator color="#FFFFFF" />
                : <Text style={styles.saveBtnText}>{t('log_save')}</Text>
              }
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}
