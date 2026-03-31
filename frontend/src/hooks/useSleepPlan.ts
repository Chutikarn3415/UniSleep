import { useEffect } from 'react';
import { sleepService } from '@services/sleepService';
import { useSleepStore } from '@store/sleepStore';

export function useSleepPlan() {
  const { todayPlan, setTodayPlan, isLoading, setLoading } = useSleepStore();

  useEffect(() => {
    // Phase 2: fetch today's plan on mount
  }, []);

  return { todayPlan, isLoading };
}
