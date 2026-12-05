import type { OnboardingProgress, ReadinessFacts, StepKey } from '@/modules/alarm-core';
import { LOW_VOLUME } from '@/src/features/readiness/evaluate';

export type OnboardingMode = 'first' | 'reopen';

/** FR-003 order: intro, then readiness items most-blocking first, then the test. */
export const STEP_ORDER: StepKey[] = [
  'intro',
  'notifications',
  'exactAlarms',
  'fullScreen',
  'battery',
  'autostart',
  'lockScreen',
  'overlay',
  'volume',
  'test',
];

/** True when the phone already satisfies what this step asks for. */
export function isStepSatisfied(key: StepKey, facts: ReadinessFacts): boolean {
  switch (key) {
    case 'notifications':
    case 'exactAlarms':
    case 'fullScreen':
    case 'battery':
    case 'lockScreen':
    case 'overlay': {
      const fact = facts[key];
      return !fact.applies || fact.granted;
    }
    case 'autostart':
      return (
        !facts.autostart.applies ||
        facts.autostart.state === 'ok' ||
        facts.autostart.state === 'confirmed'
      );
    case 'volume':
      return facts.volume.max <= 0 || facts.volume.level >= LOW_VOLUME * facts.volume.max;
    case 'intro':
    case 'test':
      return false;
  }
}

/**
 * The steps to show, computed once when onboarding opens (002 research R8).
 * First run: intro plus every open item plus the test, minus steps already done or skipped
 * in this run (resume, FR-006). Reopen: every item still open, always ending with the
 * test step (it reads "This phone is ready" when nothing else is open).
 */
export function buildSteps(
  facts: ReadinessFacts,
  progress: OnboardingProgress | null,
  mode: OnboardingMode,
): StepKey[] {
  return STEP_ORDER.filter((key) => {
    if (mode === 'reopen') {
      if (key === 'intro') return false;
      if (key === 'test') return true;
      return !isStepSatisfied(key, facts);
    }
    const state = progress?.steps[key];
    if (state === 'done' || state === 'skipped') return false;
    if (key === 'intro' || key === 'test') return true;
    return !isStepSatisfied(key, facts);
  });
}
