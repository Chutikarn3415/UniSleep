import { useLanguageStore, Language } from '@store/languageStore';

// ─── Translation map ──────────────────────────────────────────────────────────

type TranslationKey = keyof typeof en;

const en = {
  // ── Navigation tabs
  tab_today:       'Today',
  tab_schedule:    'Schedule',
  tab_tasks:       'Tasks',
  tab_sleep_plan:  'Sleep Plan',
  tab_overview:    'Overview',
  tab_settings:    'Settings',

  // ── Login
  login_tagline:      'Sleep smarter.\nStudy better.',
  login_pill_smart:   'Smart bedtime',
  login_pill_class:   'Class-aware',
  login_pill_holiday: 'Thai holidays',
  login_get_started:  'Get started',
  login_card_sub:     'Sync your class schedule and let UniSleep\nplan the perfect bedtime every night.',
  login_google:       'Continue with Google',
  login_demo:         'Try Demo Mode',
  login_demo_hint:    'No account needed · mock data only',
  login_legal:        'By continuing, you agree to our',
  login_terms:        'Terms',
  login_privacy:      'Privacy Policy',
  login_bottom_hint:  'Designed for university students',

  // ── Greetings
  greet_morning:   'Good morning',
  greet_afternoon: 'Good afternoon',
  greet_evening:   'Good evening',

  // ── Today screen
  tonight_bedtime:    "TONIGHT'S BEDTIME",
  wake_prefix:        'Wake',
  hours_sleep_suffix: 'h sleep',
  conflict_label:     'Conflict',
  conflict_detail:    'Sleep goal may not be fully met tonight',
  no_plan_yet:        'No plan generated yet',
  why_this_time:      'WHY THIS TIME',
  todays_classes:     "TODAY'S CLASSES",
  todays_events:      "TODAY'S EVENTS",
  upcoming_events:    'UPCOMING EVENTS',
  due_soon:           'DUE SOON',
  no_classes_today:   'No classes today 🎉',
  nothing_due:        'Nothing due in the next 2 days',
  critical_alert:     'Critical Event Alert',
  label_today:        'today',
  label_tomorrow:     'tomorrow',
  leave_by:           'leave by',
  sleep_tonight_by:   'sleep tonight by',
  sleep_now_by:       'sleep now by',
  sleep_by_night:     'sleep by',
  night_before:       'the night before',
  sleep_by_badge:     'Sleep by',
  on_track:           'On track',

  // ── Schedule screen
  schedule_title:    'Schedule',
  add_class:         '+ Add Class',
  add_event:         '+ Add Event',
  this_week:         'This Week',
  upcoming_section:  'UPCOMING EVENTS',
  no_upcoming:       'No upcoming events',
  class_modal_add:   'Add Class',
  class_modal_edit:  'Edit Class',
  event_modal_add:   'Add Event',
  event_modal_edit:  'Edit Event',
  field_name:        'NAME',
  field_day:         'DAY',
  field_start:       'START TIME',
  field_end:         'END TIME',
  field_date:        'DATE',
  field_location:    'LOCATION (OPTIONAL)',
  recurring_class:   'Recurring weekly class',
  one_time_event:    'One-time event',
  save:              'Save',
  cancel:            'Cancel',
  delete_class:      'Delete class',
  delete_event:      'Delete event',
  delete_confirm:    'This will remove the class from your schedule.',
  delete_event_confirm: 'This will remove the event.',

  // ── Tasks screen
  tasks_title:       'Tasks',
  tasks_subtitle:    'Upcoming assignments & deadlines',
  filter_all:        'All',
  filter_pending:    'Pending',
  filter_in_progress:'In Progress',
  filter_done:       'Done',
  stat_total:        'Total',
  stat_high:         'High priority',
  stat_due_today:    'Due today',
  stat_workload:     'Workload',
  empty_all_clear:   'All clear!',
  empty_no_done:     'No completed tasks yet',
  empty_add_hint:    'No tasks to show. Add assignments to get started.',
  empty_status_hint: 'No tasks with status',
  add_task_cta:      'Add a task',
  modal_add_task:    'Add Task',
  modal_edit_task:   'Edit Task',
  field_task_title:  'TASK TITLE',
  field_due_date:    'DUE DATE',
  field_priority:    'PRIORITY',
  field_est_hours:   'ESTIMATED HOURS',
  task_placeholder:  'e.g. Complete Lab Report',
  save_changes:      'Save Changes',
  hold_to_edit:      'Hold to edit',
  due_prefix:        'Due',

  // ── Task groups
  group_today:     'Today',
  group_tomorrow:  'Tomorrow',
  group_this_week: 'This Week',
  group_later:     'Later',

  // ── Sleep Plan screen
  sleep_plan_title:    'Sleep Plan',
  sleep_plan_subtitle: 'Your personalised weekly bedtimes',
  avg_bedtime:         'Avg bedtime',
  avg_sleep:           'Avg sleep',
  on_target:           'On target',
  this_week_label:     'THIS WEEK',
  today_badge:         'Today',
  on_track_badge:      'On track',
  no_sleep_plan:       'No sleep plan yet',
  no_sleep_plan_sub:   'Your 7-day personalised plan will appear here once it has been generated.',
  plan_conflict:       'Conflict',

  // ── Weekly Sleep screen
  weekly_title:        'Sleep Overview',
  weekly_score_label:  'WEEKLY SLEEP SCORE',
  grade_excellent:     'Excellent',
  grade_good:          'Good',
  grade_fair:          'Fair',
  grade_poor:          'Poor',
  best_night:          'Best night',
  worst_night:         'Worst night',
  avg_label:           'Avg',
  target_label:        'Target',
  actual_label:        'Actual',
  planned_label:       'Planned',
  no_sleep_data:       'No sleep data yet',
  no_sleep_data_sub:   'Complete a few nights to see your overview.',
  bedtime_diff_label:  'Bedtime diff',
  on_time:             'On time',

  // ── Sleep Log modal
  log_sleep:           'Log Sleep',
  sleep_logged:        '✓ Logged',
  log_last_night:      'Did you log last night\'s sleep?',
  log_sleep_title:     'Log Your Sleep',
  log_sleep_sub:       'Track actual vs planned sleep',
  actual_bedtime_label:'ACTUAL BEDTIME',
  actual_wake_label:   'ACTUAL WAKE TIME',
  sleep_quality_label: 'SLEEP QUALITY',
  notes_label:         'NOTES (OPTIONAL)',
  notes_placeholder:   'How did you feel? Any disturbances?',
  log_save:            'Save Sleep Log',
  hours_calc_label:    'Calculated',
  log_yesterday_btn:   'Log Yesterday',

  // ── Settings screen
  settings_title:      'Settings',
  save_btn:            'Save',
  pref_sleep:          'SLEEP PREFERENCES',
  target_sleep:        'Target Sleep',
  weekday_wake:        'Weekday Wake',
  weekend_wake:        'Weekend Wake',
  notif_section:       'NOTIFICATIONS',
  event_reminders:     'Event Reminders',
  bedtime_reminder:    'Bedtime Reminder',
  morning_alarm:       'Morning Alarm',
  notif_hint:          'Event reminders fire the night before each upcoming event.\nMorning alarm fires 90 min before the event starts.',
  appearance_section:  'APPEARANCE',
  dark_mode:           'Dark Mode',
  language_section:    'LANGUAGE',
  about_section:       'ABOUT',
  version_label:       'Version',
  sign_out:            'Sign Out',
  sign_out_title:      'Sign Out',
  sign_out_confirm:    'Are you sure you want to sign out?',
  demo_save_alert:     'Sign in with Google to save preferences.',
  demo_mode_label:     'Demo Mode',
  saved_title:         'Saved',
  prefs_saved_msg:     'Your sleep preferences have been updated.',
  error_title:         'Error',
  save_error_msg:      'Failed to save preferences. Please try again.',
  weekday_picker_title:'Weekday Wake Time',
  weekend_picker_title:'Weekend Wake Time',
  picker_step_hint:    'Adjust in 15-minute steps',
  set_btn:             'Set',
  lang_english:        'English',
  lang_thai:           'ภาษาไทย',
} as const;

// ─── Thai translations ────────────────────────────────────────────────────────

const th: Record<TranslationKey, string> = {
  // ── Navigation tabs
  tab_today:       'วันนี้',
  tab_schedule:    'ตาราง',
  tab_tasks:       'งาน',
  tab_sleep_plan:  'แผนนอน',
  tab_overview:    'ภาพรวม',
  tab_settings:    'ตั้งค่า',

  // ── Login
  login_tagline:      'นอนหลับอย่างชาญฉลาด\nเรียนรู้อย่างมีประสิทธิภาพ',
  login_pill_smart:   'เวลานอนอัจฉริยะ',
  login_pill_class:   'ตามตารางเรียน',
  login_pill_holiday: 'วันหยุดไทย',
  login_get_started:  'เริ่มต้นใช้งาน',
  login_card_sub:     'ซิงค์ตารางเรียนของคุณ\nให้ UniSleep วางแผนเวลานอนที่ดีที่สุด',
  login_google:       'เข้าสู่ระบบด้วย Google',
  login_demo:         'ลองโหมด Demo',
  login_demo_hint:    'ไม่ต้องมีบัญชี · ข้อมูลจำลองเท่านั้น',
  login_legal:        'เมื่อดำเนินการต่อ แสดงว่าคุณยอมรับ',
  login_terms:        'ข้อกำหนด',
  login_privacy:      'นโยบายความเป็นส่วนตัว',
  login_bottom_hint:  'ออกแบบสำหรับนักศึกษามหาวิทยาลัย',

  // ── Greetings
  greet_morning:   'อรุณสวัสดิ์',
  greet_afternoon: 'สวัสดีตอนบ่าย',
  greet_evening:   'สวัสดีตอนเย็น',

  // ── Today screen
  tonight_bedtime:    'เวลานอนคืนนี้',
  wake_prefix:        'ตื่น',
  hours_sleep_suffix: 'ชม.',
  conflict_label:     'มีความขัดแย้ง',
  conflict_detail:    'อาจไม่ถึงเป้าหมายการนอนหลับคืนนี้',
  no_plan_yet:        'ยังไม่มีแผนการนอน',
  why_this_time:      'ทำไมถึงเวลานี้',
  todays_classes:     'คาบเรียนวันนี้',
  todays_events:      'กิจกรรมวันนี้',
  upcoming_events:    'กิจกรรมที่กำลังมาถึง',
  due_soon:           'ครบกำหนดเร็วๆ นี้',
  no_classes_today:   'ไม่มีคาบเรียนวันนี้ 🎉',
  nothing_due:        'ไม่มีงานครบกำหนดใน 2 วันนี้',
  critical_alert:     'แจ้งเตือนกิจกรรมสำคัญ',
  label_today:        'วันนี้',
  label_tomorrow:     'พรุ่งนี้',
  leave_by:           'ออกก่อน',
  sleep_tonight_by:   'นอนคืนนี้ก่อน',
  sleep_now_by:       'นอนตอนนี้ก่อน',
  sleep_by_night:     'นอนก่อน',
  night_before:       'คืนก่อนหน้า',
  sleep_by_badge:     'นอนก่อน',
  on_track:           'อยู่ในเส้นทาง',

  // ── Schedule screen
  schedule_title:    'ตารางเรียน',
  add_class:         '+ เพิ่มคาบเรียน',
  add_event:         '+ เพิ่มกิจกรรม',
  this_week:         'สัปดาห์นี้',
  upcoming_section:  'กิจกรรมที่กำลังมาถึง',
  no_upcoming:       'ไม่มีกิจกรรมที่กำลังมาถึง',
  class_modal_add:   'เพิ่มคาบเรียน',
  class_modal_edit:  'แก้ไขคาบเรียน',
  event_modal_add:   'เพิ่มกิจกรรม',
  event_modal_edit:  'แก้ไขกิจกรรม',
  field_name:        'ชื่อ',
  field_day:         'วัน',
  field_start:       'เวลาเริ่ม',
  field_end:         'เวลาสิ้นสุด',
  field_date:        'วันที่',
  field_location:    'สถานที่ (ไม่บังคับ)',
  recurring_class:   'คาบเรียนซ้ำทุกสัปดาห์',
  one_time_event:    'กิจกรรมครั้งเดียว',
  save:              'บันทึก',
  cancel:            'ยกเลิก',
  delete_class:      'ลบคาบเรียน',
  delete_event:      'ลบกิจกรรม',
  delete_confirm:    'คาบเรียนนี้จะถูกลบออกจากตาราง',
  delete_event_confirm: 'กิจกรรมนี้จะถูกลบออก',

  // ── Tasks screen
  tasks_title:       'งาน',
  tasks_subtitle:    'งานและกำหนดส่งที่กำลังมาถึง',
  filter_all:        'ทั้งหมด',
  filter_pending:    'รอดำเนินการ',
  filter_in_progress:'กำลังดำเนินการ',
  filter_done:       'เสร็จแล้ว',
  stat_total:        'ทั้งหมด',
  stat_high:         'ความสำคัญสูง',
  stat_due_today:    'ครบกำหนดวันนี้',
  stat_workload:     'ภาระงาน',
  empty_all_clear:   'ทุกอย่างเรียบร้อย!',
  empty_no_done:     'ยังไม่มีงานที่เสร็จแล้ว',
  empty_add_hint:    'ไม่มีงาน กด + เพื่อเพิ่มงาน',
  empty_status_hint: 'ไม่มีงานที่มีสถานะ',
  add_task_cta:      'เพิ่มงาน',
  modal_add_task:    'เพิ่มงาน',
  modal_edit_task:   'แก้ไขงาน',
  field_task_title:  'ชื่องาน',
  field_due_date:    'กำหนดส่ง',
  field_priority:    'ความสำคัญ',
  field_est_hours:   'เวลาโดยประมาณ',
  task_placeholder:  'เช่น เขียนรายงานแล็บ',
  save_changes:      'บันทึก',
  hold_to_edit:      'กดค้างเพื่อแก้ไข',
  due_prefix:        'ครบ',

  // ── Task groups
  group_today:     'วันนี้',
  group_tomorrow:  'พรุ่งนี้',
  group_this_week: 'สัปดาห์นี้',
  group_later:     'ภายหลัง',

  // ── Sleep Plan screen
  sleep_plan_title:    'แผนการนอนหลับ',
  sleep_plan_subtitle: 'เวลานอนรายสัปดาห์ที่ปรับให้คุณ',
  avg_bedtime:         'นอนเฉลี่ย',
  avg_sleep:           'หลับเฉลี่ย',
  on_target:           'ตามเป้า',
  this_week_label:     'สัปดาห์นี้',
  today_badge:         'วันนี้',
  on_track_badge:      'ตามแผน',
  no_sleep_plan:       'ยังไม่มีแผนการนอน',
  no_sleep_plan_sub:   'แผน 7 วันจะปรากฏที่นี่หลังจากสร้างแผนแล้ว',
  plan_conflict:       'ขัดแย้ง',

  // ── Weekly Sleep screen
  weekly_title:        'ภาพรวมการนอนหลับ',
  weekly_score_label:  'คะแนนการนอนรายสัปดาห์',
  grade_excellent:     'ยอดเยี่ยม',
  grade_good:          'ดี',
  grade_fair:          'พอใช้',
  grade_poor:          'ควรปรับปรุง',
  best_night:          'คืนที่ดีที่สุด',
  worst_night:         'คืนที่แย่ที่สุด',
  avg_label:           'เฉลี่ย',
  target_label:        'เป้า',
  actual_label:        'จริง',
  planned_label:       'แผน',
  no_sleep_data:       'ยังไม่มีข้อมูลการนอน',
  no_sleep_data_sub:   'นอนครบสักไม่กี่คืนเพื่อดูภาพรวม',
  bedtime_diff_label:  'ต่างจากแผน',
  on_time:             'ตรงเวลา',

  // ── Sleep Log modal
  log_sleep:           'บันทึกการนอน',
  sleep_logged:        '✓ บันทึกแล้ว',
  log_last_night:      'คุณบันทึกการนอนคืนที่แล้วหรือยัง?',
  log_sleep_title:     'บันทึกการนอนหลับ',
  log_sleep_sub:       'ติดตามการนอนจริงเทียบกับแผน',
  actual_bedtime_label:'เวลานอนจริง',
  actual_wake_label:   'เวลาตื่นจริง',
  sleep_quality_label: 'คุณภาพการนอน',
  notes_label:         'บันทึก (ไม่บังคับ)',
  notes_placeholder:   'รู้สึกอย่างไร? มีอะไรรบกวนไหม?',
  log_save:            'บันทึกการนอน',
  hours_calc_label:    'คำนวณได้',
  log_yesterday_btn:   'บันทึกเมื่อคืน',

  // ── Settings screen
  settings_title:      'การตั้งค่า',
  save_btn:            'บันทึก',
  pref_sleep:          'การตั้งค่าการนอน',
  target_sleep:        'เป้าหมายการนอน',
  weekday_wake:        'ตื่นวันธรรมดา',
  weekend_wake:        'ตื่นวันหยุด',
  notif_section:       'การแจ้งเตือน',
  event_reminders:     'แจ้งเตือนกิจกรรม',
  bedtime_reminder:    'แจ้งเตือนเวลานอน',
  morning_alarm:       'นาฬิกาปลุกเช้า',
  notif_hint:          'แจ้งเตือนกิจกรรมคืนก่อนหน้ากิจกรรม\nนาฬิกาปลุกเช้าดังก่อนกิจกรรม 90 นาที',
  appearance_section:  'ธีม',
  dark_mode:           'โหมดมืด',
  language_section:    'ภาษา',
  about_section:       'เกี่ยวกับ',
  version_label:       'เวอร์ชัน',
  sign_out:            'ออกจากระบบ',
  sign_out_title:      'ออกจากระบบ',
  sign_out_confirm:    'แน่ใจหรือไม่ว่าต้องการออกจากระบบ?',
  demo_save_alert:     'กรุณาเข้าสู่ระบบด้วย Google เพื่อบันทึก',
  demo_mode_label:     'โหมด Demo',
  saved_title:         'บันทึกแล้ว',
  prefs_saved_msg:     'อัปเดตการตั้งค่าการนอนแล้ว',
  error_title:         'ข้อผิดพลาด',
  save_error_msg:      'บันทึกไม่สำเร็จ กรุณาลองใหม่',
  weekday_picker_title:'เวลาตื่นวันธรรมดา',
  weekend_picker_title:'เวลาตื่นวันหยุด',
  picker_step_hint:    'ปรับเป็นขั้น 15 นาที',
  set_btn:             'ตั้ง',
  lang_english:        'English',
  lang_thai:           'ภาษาไทย',
};

// ─── Date helpers ─────────────────────────────────────────────────────────────

const EN_MONTHS_LONG  = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const EN_MONTHS_SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const EN_DAYS_LONG    = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const EN_DAYS_SHORT   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

const TH_MONTHS_LONG  = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
const TH_MONTHS_SHORT = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const TH_DAYS_LONG    = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
const TH_DAYS_SHORT   = ['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];

/** "Monday, March 31, 2026"  /  "จันทร์ที่ 31 มีนาคม 2569" */
function formatDateFull(d: Date, lang: Language): string {
  if (lang === 'th') {
    const year = d.getFullYear() + 543;
    return `${TH_DAYS_LONG[d.getDay()]}ที่ ${d.getDate()} ${TH_MONTHS_LONG[d.getMonth()]} ${year}`;
  }
  return `${EN_DAYS_LONG[d.getDay()]}, ${EN_MONTHS_LONG[d.getMonth()]} ${d.getDate()}`;
}

/** "Mon, Mar 31"  /  "จ. 31 มี.ค." */
function formatDateShort(d: Date, lang: Language): string {
  if (lang === 'th') {
    return `${TH_DAYS_SHORT[d.getDay()]} ${d.getDate()} ${TH_MONTHS_SHORT[d.getMonth()]}`;
  }
  return `${EN_DAYS_SHORT[d.getDay()]}, ${EN_MONTHS_SHORT[d.getMonth()]} ${d.getDate()}`;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface TranslationHelpers {
  t:               (key: TranslationKey) => string;
  lang:            Language;
  formatDate:      (date: Date | string) => string;
  formatShortDate: (date: Date | string) => string;
  dayShort:        (index: number) => string;  // 0=Sun
  dayLong:         (index: number) => string;
  monthShort:      (index: number) => string;  // 0=Jan
}

function toDate(d: Date | string): Date {
  if (typeof d === 'string') return new Date(d + (d.length === 10 ? 'T12:00:00' : ''));
  return d;
}

export function useTranslation(): TranslationHelpers {
  const lang = useLanguageStore((s) => s.language);
  const map  = lang === 'th' ? th : en;

  return {
    t:               (key) => map[key],
    lang,
    formatDate:      (d) => formatDateFull(toDate(d), lang),
    formatShortDate: (d) => formatDateShort(toDate(d), lang),
    dayShort:        (i) => lang === 'th' ? TH_DAYS_SHORT[i]   : EN_DAYS_SHORT[i],
    dayLong:         (i) => lang === 'th' ? TH_DAYS_LONG[i]    : EN_DAYS_LONG[i],
    monthShort:      (i) => lang === 'th' ? TH_MONTHS_SHORT[i] : EN_MONTHS_SHORT[i],
  };
}
