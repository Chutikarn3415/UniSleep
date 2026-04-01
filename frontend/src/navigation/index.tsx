import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, MainTabParamList } from '@/types';
import { useAuthStore } from '@store/authStore';
import { useSleepStore } from '@store/sleepStore';
import { useScheduleStore } from '@store/scheduleStore';
import { useNotificationStore } from '@store/notificationStore';
import { notificationService } from '@services/notificationService';
import { useTheme } from '@/constants/themes';
import { useTranslation } from '@/constants/translations';

// Screens
import LoginScreen      from '@screens/LoginScreen';
import TodayScreen      from '@screens/TodayScreen';
import ScheduleScreen   from '@screens/ScheduleScreen';
import TasksScreen      from '@screens/TasksScreen';
import SleepPlanScreen  from '@screens/SleepPlanScreen';
import WeeklySleepScreen from '@screens/WeeklySleepScreen';
import SettingsScreen   from '@screens/SettingsScreen';

// ─── Navigator instances ──────────────────────────────────────────────────────
const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab   = createBottomTabNavigator<MainTabParamList>();

// ─── Tab icon map ─────────────────────────────────────────────────────────────
type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<keyof MainTabParamList, { active: IoniconName; inactive: IoniconName }> = {
  Today:       { active: 'bed',                  inactive: 'bed-outline' },
  Schedule:    { active: 'calendar',             inactive: 'calendar-outline' },
  Tasks:       { active: 'checkmark-circle',     inactive: 'checkmark-circle-outline' },
  SleepPlan:   { active: 'moon',                 inactive: 'moon-outline' },
  WeeklySleep: { active: 'bar-chart',            inactive: 'bar-chart-outline' },
  Settings:    { active: 'settings',             inactive: 'settings-outline' },
};

// ─── Splash / loading screen ──────────────────────────────────────────────────
function SplashScreen() {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Ionicons name="moon" size={56} color={theme.primaryLt} />
      <Text style={{ fontSize: 28, fontWeight: '700', color: theme.text, letterSpacing: -0.5 }}>UniSleep</Text>
      <ActivityIndicator color={theme.primaryLt} size="large" style={{ marginTop: 32 }} />
    </View>
  );
}

// ─── Sync loading screen (shown after login while data is being fetched) ──────
function SyncLoadingScreen({ step }: { step: string }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Ionicons name="moon" size={56} color={theme.primaryLt} />
      <Text style={{ fontSize: 28, fontWeight: '700', color: theme.text, letterSpacing: -0.5 }}>UniSleep</Text>
      <ActivityIndicator color={theme.primaryLt} size="large" style={{ marginTop: 32 }} />
      {!!step && <Text style={{ marginTop: 16, fontSize: 14, color: theme.textMuted, textAlign: 'center', paddingHorizontal: 32 }}>{step}</Text>}
    </View>
  );
}

// ─── Demo Mode banner ─────────────────────────────────────────────────────────
function DemoBanner() {
  const { clearSession } = useAuthStore();
  return (
    <View style={demoBannerStyles.bar}>
      <Ionicons name="flask-outline" size={13} color="#0E0618" />
      <Text style={demoBannerStyles.text}>Demo Mode — mock data only</Text>
      <TouchableOpacity onPress={clearSession} hitSlop={8}>
        <Text style={demoBannerStyles.exit}>Exit</Text>
      </TouchableOpacity>
    </View>
  );
}

const demoBannerStyles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#7B4FAF',
    paddingVertical: 5,
    paddingHorizontal: 16,
  },
  text: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#0E0618',
    textAlign: 'center',
  },
  exit: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0E0618',
    textDecorationLine: 'underline',
  },
});

// ─── Authenticated bottom-tab navigator ───────────────────────────────────────
function MainTabs() {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor:  theme.border,
          borderTopWidth:  1,
          height: Platform.OS === 'ios' ? 82 : 62,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor:   theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
        tabBarIcon: ({ focused, color, size }) => {
          const icons = TAB_ICONS[route.name];
          return (
            <Ionicons
              name={focused ? icons.active : icons.inactive}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Today"       component={TodayScreen}       options={{ title: t('tab_today') }} />
      <Tab.Screen name="Schedule"    component={ScheduleScreen}    options={{ title: t('tab_schedule') }} />
      <Tab.Screen name="Tasks"       component={TasksScreen}       options={{ title: t('tab_tasks') }} />
      <Tab.Screen name="SleepPlan"   component={SleepPlanScreen}   options={{ title: t('tab_sleep_plan') }} />
      <Tab.Screen name="WeeklySleep" component={WeeklySleepScreen} options={{ title: t('tab_overview') }} />
      <Tab.Screen name="Settings"    component={SettingsScreen}    options={{ title: t('tab_settings') }} />
    </Tab.Navigator>
  );
}

// ─── Main + optional demo banner ─────────────────────────────────────────────
function MainWithBanner() {
  const { isDemoMode, user } = useAuthStore();
  const todayPlan   = useSleepStore((s) => s.todayPlan);
  const classes     = useScheduleStore((s) => s.classes);
  const { eventReminders, bedtimeReminder, morningAlarm } = useNotificationStore();

  // Request permissions once on mount, then reschedule whenever anything changes
  useEffect(() => {
    if (isDemoMode || !user) return;

    const upcomingEvents  = classes.filter((c) => !c.isRecurring && !!c.eventDate);
    const targetSleepHours = user.targetSleepHours ?? 7.5;
    const todayBedtime    = todayPlan?.recommendedBedtime ?? null;
    const prefs = { eventReminders, bedtimeReminder, morningAlarm };

    notificationService.requestPermissions().then((granted) => {
      if (!granted) return;
      notificationService.scheduleAll(
        upcomingEvents,
        targetSleepHours,
        todayBedtime,
        prefs,
      ).catch(() => { /* non-critical — silently ignore scheduling failures */ });
    });
  }, [isDemoMode, user, classes, todayPlan, eventReminders, bedtimeReminder, morningAlarm]);

  return (
    <View style={{ flex: 1 }}>
      {isDemoMode && <DemoBanner />}
      <MainTabs />
    </View>
  );
}

// ─── Root navigator ───────────────────────────────────────────────────────────
export default function AppNavigator() {
  const { isAuthenticated, isLoading, isSyncing, syncStep } = useAuthStore();

  // Show splash while we're restoring a session from SecureStore
  if (isLoading) {
    return <SplashScreen />;
  }

  // Show sync loading screen after login while Calendar/Tasks/SleepPlan are fetched
  if (isSyncing) {
    return <SyncLoadingScreen step={syncStep} />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {isAuthenticated ? (
          <Stack.Screen name="Main"  component={MainWithBanner} />
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
