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
import { useScheduleStore } from '@store/scheduleStore';
import { useAuthStore } from '@store/authStore';
import { scheduleService } from '@services/scheduleService';
import type { Task, TaskPriority, TaskStatus } from '@/types';
import { useTheme, Theme } from '@/constants/themes';
import { useTranslation } from '@/constants/translations';

// ─── Constants ────────────────────────────────────────────────────────────────

const PRIORITY_COLOR: Record<TaskPriority, string> = {
  HIGH: '#E05C7A', MEDIUM: '#f39c12', LOW: '#2ecc71',
};
const PRIORITY_BG: Record<TaskPriority, string> = {
  HIGH:   'rgba(224,92,122,0.14)',
  MEDIUM: 'rgba(243,156,18,0.14)',
  LOW:    'rgba(46,204,113,0.14)',
};
const STATUS_LABEL_EN: Record<TaskStatus, string> = {
  PENDING: 'Pending', IN_PROGRESS: 'In Progress', DONE: 'Done',
};
const STATUS_COLOR_KEY: Record<TaskStatus, 'textMuted' | 'warning' | 'success'> = {
  PENDING: 'textMuted', IN_PROGRESS: 'warning', DONE: 'success',
};

type FilterKey = 'ALL' | TaskStatus;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isoToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dateOffset(days: number): string {
  const d = new Date(); d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const PRIORITY_ORDER: Record<TaskPriority, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

function groupTasks(
  tasks: Task[],
  labels: { today: string; tomorrow: string; thisWeek: string; later: string },
): { label: string; items: Task[] }[] {
  const today     = isoToday();
  const tomorrow  = dateOffset(1);
  const endOfWeek = dateOffset(7);
  const buckets = [
    { label: labels.today,    test: (t: Task) => t.dueDate === today },
    { label: labels.tomorrow, test: (t: Task) => t.dueDate === tomorrow },
    { label: labels.thisWeek, test: (t: Task) => t.dueDate > tomorrow && t.dueDate <= endOfWeek },
    { label: labels.later,    test: (t: Task) => t.dueDate > endOfWeek },
  ];
  return buckets
    .map(({ label, test }) => ({
      label,
      items: tasks.filter(test).sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]),
    }))
    .filter((g) => g.items.length > 0);
}

// ─── Date picker strip ────────────────────────────────────────────────────────

function DatePicker({ value, onChange, theme }: {
  value: string; onChange: (v: string) => void; theme: Theme;
}) {
  const dates = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return {
      iso,
      day: d.toLocaleDateString('en-US', { weekday: 'short' }),
      num: d.getDate(),
      mon: d.toLocaleDateString('en-US', { month: 'short' }),
    };
  });

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
      {dates.map((d) => {
        const sel = d.iso === value;
        return (
          <TouchableOpacity
            key={d.iso}
            style={{
              alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10,
              backgroundColor: sel ? theme.primary : theme.surface,
              borderRadius: 14, borderWidth: 1,
              borderColor: sel ? theme.primaryLt : theme.border,
              minWidth: 56,
            }}
            onPress={() => onChange(d.iso)}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 11, fontWeight: '600', color: sel ? '#fff' : theme.textMuted, marginBottom: 2 }}>{d.day}</Text>
            <Text style={{ fontSize: 20, fontWeight: '800', lineHeight: 24, color: sel ? '#fff' : theme.text }}>{d.num}</Text>
            <Text style={{ fontSize: 10, color: sel ? '#fff' : theme.textMuted, marginTop: 1 }}>{d.mon}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// ─── Task Modal ───────────────────────────────────────────────────────────────

interface TaskModalProps {
  visible:   boolean;
  editItem?: Task;
  onClose:   () => void;
  onSaved:   (item: Task) => void;
}

function TaskModal({ visible, editItem, onClose, onSaved }: TaskModalProps) {
  const theme  = useTheme();
  const { t }  = useTranslation();
  const isEdit = !!editItem;
  const { isDemoMode } = useAuthStore();

  const [title,    setTitle]    = useState(editItem?.title    ?? '');
  const [dueDate,  setDueDate]  = useState(editItem?.dueDate  ?? isoToday());
  const [priority, setPriority] = useState<TaskPriority>(editItem?.priority ?? 'MEDIUM');
  const [estHours, setEstHours] = useState(editItem?.estimatedHours ?? 1);
  const [isSaving, setIsSaving] = useState(false);
  const [error,    setError]    = useState('');

  React.useEffect(() => {
    if (visible) {
      setTitle(editItem?.title ?? '');
      setDueDate(editItem?.dueDate ?? isoToday());
      setPriority(editItem?.priority ?? 'MEDIUM');
      setEstHours(editItem?.estimatedHours ?? 1);
      setError('');
    }
  }, [visible, editItem]);

  const handleClose = () => { setError(''); onClose(); };
  const adjHours = (delta: number) =>
    setEstHours((h) => Math.min(20, Math.max(0.5, parseFloat((h + delta).toFixed(1)))));

  const handleSave = async () => {
    if (!title.trim()) { setError('Task title is required.'); return; }
    setError('');
    setIsSaving(true);
    try {
      let saved: Task;
      if (isDemoMode) {
        saved = {
          id: editItem?.id ?? `demo-${Date.now()}`,
          userId: 'demo', title: title.trim(),
          dueDate, estimatedHours: estHours, priority,
          status: editItem?.status ?? 'PENDING',
        };
      } else if (isEdit && editItem) {
        saved = await scheduleService.updateTask(editItem.id, { title: title.trim(), dueDate, estimatedHours: estHours, priority });
      } else {
        saved = await scheduleService.createTask({ title: title.trim(), dueDate, estimatedHours: estHours, priority });
      }
      onSaved(saved);
    } catch {
      setError('Failed to save. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const PRIORITIES: TaskPriority[] = ['HIGH', 'MEDIUM', 'LOW'];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: theme.background }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: 20, paddingVertical: 16,
          borderBottomWidth: 1, borderBottomColor: theme.border,
        }}>
          <Text style={{ fontSize: 20, fontWeight: '700', color: theme.text }}>
            {isEdit ? t('modal_edit_task') : t('modal_add_task')}
          </Text>
          <TouchableOpacity onPress={handleClose} style={{
            width: 36, height: 36, borderRadius: 18,
            backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center',
          }}>
            <Ionicons name="close" size={22} color={theme.textMuted} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20 }} keyboardShouldPersistTaps="handled">
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, marginBottom: 8 }}>
            {t('field_task_title')}
          </Text>
          <TextInput
            style={{
              backgroundColor: theme.surface, borderRadius: 12, borderWidth: 1, borderColor: theme.border,
              paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: theme.text, minHeight: 50,
            }}
            value={title}
            onChangeText={setTitle}
            placeholder={t('task_placeholder')}
            placeholderTextColor={theme.border}
            returnKeyType="done"
            multiline
          />

          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, marginBottom: 8, marginTop: 20 }}>
            {t('field_due_date')}
          </Text>
          <DatePicker value={dueDate} onChange={setDueDate} theme={theme} />

          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, marginBottom: 8, marginTop: 20 }}>
            {t('field_priority')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {PRIORITIES.map((p) => {
              const sel = p === priority;
              return (
                <TouchableOpacity
                  key={p}
                  style={{
                    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                    gap: 6, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5,
                    borderColor: PRIORITY_COLOR[p],
                    backgroundColor: sel ? PRIORITY_COLOR[p] : 'transparent',
                  }}
                  onPress={() => setPriority(p)}
                  activeOpacity={0.7}
                >
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: sel ? '#fff' : PRIORITY_COLOR[p] }} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: sel ? '#fff' : PRIORITY_COLOR[p] }}>{p}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, marginBottom: 8, marginTop: 20 }}>
            {t('field_est_hours')}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <TouchableOpacity
              onPress={() => adjHours(-0.5)}
              style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center', opacity: estHours <= 0.5 ? 0.4 : 1 }}
              disabled={estHours <= 0.5}
            >
              <Text style={{ fontSize: 22, color: theme.text, lineHeight: 26, fontWeight: '600' }}>−</Text>
            </TouchableOpacity>
            <Text style={{ fontSize: 22, fontWeight: '800', color: theme.text, minWidth: 60, textAlign: 'center' }}>
              {estHours.toFixed(1)}h
            </Text>
            <TouchableOpacity
              onPress={() => adjHours(0.5)}
              style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center', opacity: estHours >= 20 ? 0.4 : 1 }}
              disabled={estHours >= 20}
            >
              <Text style={{ fontSize: 22, color: theme.text, lineHeight: 26, fontWeight: '600' }}>+</Text>
            </TouchableOpacity>
          </View>

          {error ? <Text style={{ fontSize: 13, color: theme.error, marginTop: 12 }}>{error}</Text> : null}

          <TouchableOpacity
            style={{
              backgroundColor: theme.primary, borderRadius: 14, paddingVertical: 16,
              alignItems: 'center', marginTop: 24, opacity: isSaving ? 0.6 : 1,
            }}
            onPress={handleSave}
            disabled={isSaving}
            activeOpacity={0.8}
          >
            {isSaving
              ? <ActivityIndicator color="#fff" />
              : <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                  {isEdit ? t('save_changes') : t('modal_add_task')}
                </Text>}
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ─── Task card ────────────────────────────────────────────────────────────────

function TaskCard({ task, onLongPress }: { task: Task; onLongPress: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();

  const STATUS_T: Record<TaskStatus, 'filter_pending' | 'filter_in_progress' | 'filter_done'> = {
    PENDING: 'filter_pending', IN_PROGRESS: 'filter_in_progress', DONE: 'filter_done',
  };
  const statusLabel = t(STATUS_T[task.status]);
  const statusColor = theme[STATUS_COLOR_KEY[task.status]];

  const today    = isoToday();
  const tomorrow = dateOffset(1);
  const dueColor = task.dueDate === today ? theme.error : task.dueDate === tomorrow ? theme.warning : theme.textMuted;
  const relDue   = task.dueDate === today ? t('group_today') : task.dueDate === tomorrow ? t('group_tomorrow') :
    new Date(task.dueDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <TouchableOpacity
      style={{
        flexDirection: 'row', backgroundColor: theme.surface,
        borderRadius: 14, borderWidth: 1, borderColor: theme.border,
        marginBottom: 8, overflow: 'hidden', opacity: task.status === 'DONE' ? 0.6 : 1,
      }}
      onLongPress={onLongPress}
      activeOpacity={0.85}
      delayLongPress={400}
    >
      <View style={{ width: 4, alignSelf: 'stretch', backgroundColor: PRIORITY_COLOR[task.priority] }} />
      <View style={{ flex: 1, padding: 14 }}>
        <View style={{ marginBottom: 10 }}>
          <Text style={{
            fontSize: 14, fontWeight: '500', color: theme.text, lineHeight: 20,
            ...(task.status === 'DONE' ? { textDecorationLine: 'line-through', color: theme.textMuted } : {}),
          }} numberOfLines={2}>
            {task.title}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: PRIORITY_BG[task.priority] }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: PRIORITY_COLOR[task.priority] }} />
            <Text style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.4, color: PRIORITY_COLOR[task.priority] }}>{task.priority}</Text>
          </View>
          <View style={{ borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: theme.border }}>
            <Text style={{ fontSize: 10, fontWeight: '600', color: statusColor }}>{statusLabel}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: theme.border, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 }}>
            <Ionicons name="time-outline" size={11} color={theme.textMuted} />
            <Text style={{ fontSize: 10, color: theme.textMuted, fontWeight: '600' }}>{task.estimatedHours}h</Text>
          </View>
          <Text style={{ fontSize: 11, fontWeight: '600', color: dueColor }}>{relDue}</Text>
          <Text style={{ fontSize: 10, color: theme.border, marginLeft: 'auto' }}>{t('hold_to_edit')}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Styles factory ───────────────────────────────────────────────────────────

function createStyles(theme: Theme) {
  return StyleSheet.create({
    safe:    { flex: 1, backgroundColor: theme.background },
    scroll:  { flex: 1 },
    content: { paddingHorizontal: 20, paddingBottom: 20 },

    headerRow: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingTop: 24, paddingBottom: 16,
    },
    title:    { fontSize: 28, fontWeight: '800', color: theme.text, letterSpacing: -0.3 },
    subtitle: { fontSize: 14, color: theme.textMuted, marginTop: 4 },
    addBtn: {
      width: 42, height: 42, borderRadius: 21,
      backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center',
    },

    statsRow: {
      flexDirection: 'row', backgroundColor: theme.surface,
      borderRadius: 16, borderWidth: 1, borderColor: theme.border,
      paddingVertical: 16, paddingHorizontal: 12,
      alignItems: 'center', marginBottom: 16,
    },
    statItem:    { flex: 1, alignItems: 'center' },
    statValue:   { fontSize: 20, fontWeight: '700', color: theme.text, marginBottom: 2 },
    statLabel:   { fontSize: 10, color: theme.textMuted, textAlign: 'center' },
    statDivider: { width: 1, height: 32, backgroundColor: theme.border },

    filterTabs:        { flexGrow: 0, marginBottom: 20 },
    filterTabsContent: { gap: 8, paddingVertical: 2 },
    filterTab: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 14, paddingVertical: 8,
      borderRadius: 22, backgroundColor: theme.surface,
      borderWidth: 1, borderColor: theme.border,
    },
    filterTabActive:       { backgroundColor: theme.primary, borderColor: theme.primaryLt },
    filterTabText:         { fontSize: 13, fontWeight: '600', color: theme.textMuted },
    filterTabTextActive:   { color: '#FFFFFF' },
    filterCount: {
      backgroundColor: theme.border, borderRadius: 10,
      minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5,
    },
    filterCountActive:     { backgroundColor: 'rgba(255,255,255,0.2)' },
    filterCountText:       { fontSize: 11, fontWeight: '700', color: theme.textMuted },
    filterCountTextActive: { color: '#FFFFFF' },

    group:       { marginBottom: 8 },
    groupHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    groupLabel:  { fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2 },
    groupCount: {
      fontSize: 12, fontWeight: '600', color: theme.textMuted,
      backgroundColor: theme.surface, borderRadius: 10,
      paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderColor: theme.border,
    },

    emptyState:    { alignItems: 'center', paddingTop: 64, gap: 12 },
    emptyTitle:    { fontSize: 18, fontWeight: '600', color: theme.textMuted },
    emptySubtitle: { fontSize: 13, color: theme.textMuted, textAlign: 'center', paddingHorizontal: 32, lineHeight: 20 },
    emptyAddBtn: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      backgroundColor: theme.isDark ? 'rgba(123,79,175,0.15)' : 'rgba(107,63,168,0.10)',
      borderRadius: 20, borderWidth: 1, borderColor: theme.border,
      paddingHorizontal: 16, paddingVertical: 10, marginTop: 4,
    },
    emptyAddText: { fontSize: 14, color: theme.primaryLt, fontWeight: '600' },
  });
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function TasksScreen() {
  const theme  = useTheme();
  const { t }  = useTranslation();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [filter,       setFilter]       = useState<FilterKey>('ALL');
  const [modalVisible, setModalVisible] = useState(false);
  const [editItem,     setEditItem]     = useState<Task | undefined>(undefined);

  const tasks      = useScheduleStore((s) => s.tasks);
  const addTask    = useScheduleStore((s) => s.addTask);
  const updateTask = useScheduleStore((s) => s.updateTask);
  const deleteTask = useScheduleStore((s) => s.deleteTask);
  const { isDemoMode } = useAuthStore();

  const filtered = filter === 'ALL' ? tasks : tasks.filter((t) => t.status === filter);
  const groupLabels = {
    today: t('group_today'), tomorrow: t('group_tomorrow'),
    thisWeek: t('group_this_week'), later: t('group_later'),
  };
  const groups = groupTasks(filtered, groupLabels);

  const total     = tasks.length;
  const highCount = tasks.filter((t) => t.priority === 'HIGH' && t.status !== 'DONE').length;
  const dueToday  = tasks.filter((t) => t.dueDate === isoToday() && t.status !== 'DONE').length;
  const totalHrs  = tasks.reduce((s, t) => s + (t.status !== 'DONE' ? t.estimatedHours : 0), 0);

  const openAddModal  = () => { setEditItem(undefined); setModalVisible(true); };
  const openEditModal = (item: Task) => { setEditItem(item); setModalVisible(true); };

  const handleLongPress = (task: Task) => {
    const isDone = task.status === 'DONE';
    const options = isDone
      ? ['Cancel', 'Edit', 'Mark Pending', 'Delete']
      : ['Cancel', 'Edit', 'Mark Done', 'Delete'];
    const destructive = options.length - 1;

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, destructiveButtonIndex: destructive, cancelButtonIndex: 0, title: task.title },
        (idx) => {
          if (idx === 1) openEditModal(task);
          if (idx === 2) toggleDone(task);
          if (idx === 3) confirmDelete(task);
        },
      );
    } else {
      Alert.alert(task.title, 'What would you like to do?', [
        { text: 'Edit',   onPress: () => openEditModal(task) },
        { text: isDone ? 'Mark Pending' : 'Mark Done', onPress: () => toggleDone(task) },
        { text: 'Delete', style: 'destructive', onPress: () => confirmDelete(task) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const toggleDone = async (task: Task) => {
    const newStatus: TaskStatus = task.status === 'DONE' ? 'PENDING' : 'DONE';
    if (isDemoMode) {
      updateTask(task.id, { ...task, status: newStatus });
    } else {
      try {
        const updated = await scheduleService.updateTask(task.id, { status: newStatus });
        updateTask(task.id, updated);
      } catch {
        Alert.alert('Error', 'Could not update task status.');
      }
    }
  };

  const confirmDelete = (task: Task) => {
    Alert.alert('Delete Task', `Remove "${task.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          if (!isDemoMode) {
            try { await scheduleService.deleteTask(task.id); } catch { /* ignore */ }
          }
          deleteTask(task.id);
        },
      },
    ]);
  };

  const handleModalSaved = (item: Task) => {
    if (editItem) updateTask(item.id, item);
    else          addTask(item);
    setModalVisible(false);
    setEditItem(undefined);
  };

  const FILTERS: { key: FilterKey; label: string }[] = [
    { key: 'ALL',         label: t('filter_all') },
    { key: 'PENDING',     label: t('filter_pending') },
    { key: 'IN_PROGRESS', label: t('filter_in_progress') },
    { key: 'DONE',        label: t('filter_done') },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <TaskModal
        visible={modalVisible}
        editItem={editItem}
        onClose={() => { setModalVisible(false); setEditItem(undefined); }}
        onSaved={handleModalSaved}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* ── Header ── */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>{t('tasks_title')}</Text>
            <Text style={styles.subtitle}>{t('tasks_subtitle')}</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={openAddModal} activeOpacity={0.8}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* ── Stats row ── */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{total}</Text>
            <Text style={styles.statLabel}>{t('stat_total')}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, highCount > 0 && { color: theme.error }]}>{highCount}</Text>
            <Text style={styles.statLabel}>{t('stat_high')}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, dueToday > 0 && { color: theme.warning }]}>{dueToday}</Text>
            <Text style={styles.statLabel}>{t('stat_due_today')}</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{totalHrs.toFixed(1)}h</Text>
            <Text style={styles.statLabel}>{t('stat_workload')}</Text>
          </View>
        </View>

        {/* ── Filter tabs ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterTabsContent}
          style={styles.filterTabs}
        >
          {FILTERS.map((f) => {
            const count    = f.key === 'ALL' ? tasks.length : tasks.filter((t) => t.status === f.key).length;
            const isActive = f.key === filter;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterTab, isActive && styles.filterTabActive]}
                onPress={() => setFilter(f.key)}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>{f.label}</Text>
                <View style={[styles.filterCount, isActive && styles.filterCountActive]}>
                  <Text style={[styles.filterCountText, isActive && styles.filterCountTextActive]}>{count}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ── Task groups ── */}
        {groups.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-circle-outline" size={44} color={theme.border} />
            <Text style={styles.emptyTitle}>
              {filter === 'DONE' ? t('empty_no_done') : t('empty_all_clear')}
            </Text>
            <Text style={styles.emptySubtitle}>
              {filter === 'ALL'
                ? t('empty_add_hint')
                : `${t('empty_status_hint')} "${STATUS_LABEL_EN[filter as TaskStatus]}".`}
            </Text>
            {filter === 'ALL' && (
              <TouchableOpacity style={styles.emptyAddBtn} onPress={openAddModal} activeOpacity={0.8}>
                <Ionicons name="add-circle-outline" size={16} color={theme.primaryLt} />
                <Text style={styles.emptyAddText}>{t('add_task_cta')}</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          groups.map((group) => (
            <View key={group.label} style={styles.group}>
              <View style={styles.groupHeader}>
                <Text style={styles.groupLabel}>{group.label.toUpperCase()}</Text>
                <Text style={styles.groupCount}>{group.items.length}</Text>
              </View>
              {group.items.map((task) => (
                <TaskCard key={task.id} task={task} onLongPress={() => handleLongPress(task)} />
              ))}
            </View>
          ))
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}
