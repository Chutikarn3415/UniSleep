import { scheduleService } from '@services/scheduleService';
import { sleepService }    from '@services/sleepService';
import { useScheduleStore } from '@store/scheduleStore';
import { useSleepStore }    from '@store/sleepStore';

/**
 * Sync all user data from the backend after login or app resume.
 *
 * Sequence:
 *  1. POST /classes/sync  — triggers Google Calendar sync, returns updated classes
 *  2. POST /tasks/sync    — triggers Google Tasks sync, returns updated tasks
 *  3. POST /sleep-plans/generate — generates tonight's sleep plan
 *  4. GET  /sleep-plans/today    — fetches today's plan
 *  5. GET  /sleep-plans          — fetches the next 7 days of plans
 *
 * Steps 1 + 2 run in parallel. Step 3 runs after them (needs fresh class data).
 * Steps 4 + 5 run in parallel after step 3.
 *
 * @param onProgress Optional callback called with a human-readable step description
 *                   as the sync progresses. Used to update the loading screen.
 *
 * Exported as a plain async function so it can be called from hooks that can't
 * use other hooks (e.g. inside useCallback in useGoogleAuth).
 */
export async function syncData(onProgress?: (step: string) => void): Promise<void> {
  const { setClasses, setTasks } = useScheduleStore.getState();
  const { setTodayPlan, setWeeklyPlans, setSleepLogs } = useSleepStore.getState();

  console.log('[Sync] Starting full data sync...');

  // ── Step 1 + 2: Trigger Google syncs in parallel ─────────────────────────
  onProgress?.('Syncing your calendar...');
  // Fire both sync POSTs concurrently; errors are logged but don't block the fetch below.
  await Promise.all([
    scheduleService.syncFromGoogleCalendar().catch(e =>
      console.warn('[Sync] Calendar sync failed:', e?.message ?? e)
    ),
    scheduleService.syncFromGoogleTasks().catch(e =>
      console.warn('[Sync] Tasks sync failed:', e?.message ?? e)
    ),
  ]);

  // ── Step 1b + 2b: Fetch fresh data after syncs complete ───────────────────
  onProgress?.('Loading your schedule...');
  const [classes, tasks] = await Promise.all([
    scheduleService.getClasses().catch(e => {
      console.warn('[Sync] getClasses failed:', e?.message ?? e);
      return [];
    }),
    scheduleService.getTasks().catch(e => {
      console.warn('[Sync] getTasks failed:', e?.message ?? e);
      return [];
    }),
  ]);

  setClasses(classes);
  setTasks(tasks);
  console.log('[Sync] Classes:', classes.length, '| Tasks:', tasks.length);

  // ── Step 3: Generate sleep plan for tonight ───────────────────────────────
  onProgress?.('Generating your sleep plan...');
  await sleepService.generatePlan().catch(e =>
    console.warn('[Sync] Sleep plan generation failed:', e?.message ?? e)
  );

  // ── Step 4 + 5 + 6: Fetch today's plan, 7-day range, and sleep logs in parallel ──
  onProgress?.('Almost done...');
  const today    = new Date().toISOString().split('T')[0];
  const weekEnd  = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const logStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [todayPlan, weeklyPlans, sleepLogs] = await Promise.all([
    sleepService.getTodayPlan().catch(e => {
      console.warn('[Sync] getTodayPlan failed:', e?.message ?? e);
      return null;
    }),
    sleepService.getWeeklyPlans(today, weekEnd).catch(e => {
      console.warn('[Sync] getWeeklyPlans failed:', e?.message ?? e);
      return [];
    }),
    sleepService.getSleepLogs(logStart, today).catch(e => {
      console.warn('[Sync] getSleepLogs failed:', e?.message ?? e);
      return [];
    }),
  ]);

  if (todayPlan)   setTodayPlan(todayPlan);
  if (weeklyPlans) setWeeklyPlans(weeklyPlans);
  if (sleepLogs)   setSleepLogs(sleepLogs);

  console.log('[Sync] Sync complete. todayPlan present:', !!todayPlan,
              '| weeklyPlans:', weeklyPlans?.length ?? 0,
              '| sleepLogs:', sleepLogs?.length ?? 0);
}

/** Hook wrapper for use inside React components. */
export function useSync() {
  return { syncAll: syncData };
}
