import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlarmCore,
  type OnboardingProgress,
  type StepKey,
  type StepState,
} from '@/modules/alarm-core';

export const EMPTY_PROGRESS: OnboardingProgress = {
  status: 'not_started',
  steps: {},
  updatedAt: 0,
};

/** True while onboarding should still be shown on launch (FR-001, FR-007). */
export function needsOnboarding(progress: OnboardingProgress | null): boolean {
  return !progress || progress.status === 'not_started' || progress.status === 'in_progress';
}

/**
 * Loads and saves data-model.md OnboardingProgress through the native store, so progress
 * survives app restarts and updates (FR-006).
 */
export function useOnboarding() {
  const [progress, setProgress] = useState<OnboardingProgress | null>(null);
  const [loaded, setLoaded] = useState(false);
  const current = useRef<OnboardingProgress>(EMPTY_PROGRESS);

  useEffect(() => {
    let active = true;
    AlarmCore.getOnboarding()
      .then((p) => {
        if (!active) return;
        current.current = p ?? EMPTY_PROGRESS;
        setProgress(p);
        setLoaded(true);
      })
      .catch(() => {
        // Unreadable progress: start fresh rather than block the app.
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback(async (next: OnboardingProgress) => {
    current.current = next;
    setProgress(next);
    await AlarmCore.saveOnboarding(next);
  }, []);

  const markStep = useCallback(
    (key: StepKey, state: StepState) => {
      const prev = current.current;
      // A finished or skipped onboarding stays that way when steps are revisited (US5).
      const status = prev.status === 'not_started' ? 'in_progress' : prev.status;
      return persist({ status, steps: { ...prev.steps, [key]: state }, updatedAt: Date.now() });
    },
    [persist],
  );

  const setStatus = useCallback(
    (status: OnboardingProgress['status']) =>
      persist({ ...current.current, status, updatedAt: Date.now() }),
    [persist],
  );

  return { progress, loaded, markStep, setStatus };
}
