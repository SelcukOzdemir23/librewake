import type { AutostartState, ReadinessFacts, ReadinessKey } from '@/modules/alarm-core';

export type ReadinessItem =
  | { kind: 'ready'; lastTestAt: number | null }
  | { kind: 'suggestTest' }
  | { kind: 'testPending'; at: number }
  | {
      kind: 'open';
      key: ReadinessKey;
      autostart?: Extract<AutostartState, 'unknown' | 'failed'>;
      family?: string | null;
      percent?: number;
    };

/** Below this share of max, the alarm volume counts as an open item (FR-019). */
export const LOW_VOLUME = 0.3;

const GRANT_ORDER = [
  'notifications',
  'activity',
  'emergencyPin',
  'exactAlarms',
  'fullScreen',
  'battery',
] as const;

/**
 * Picks the one thing home should say (002 FR-016). Order: notifications, activity (003
 * FR-018, only with an enabled Step alarm), emergency PIN (005, only with a mission alarm),
 * exact alarms,
 * full screen, battery, autostart, overlay, volume; then a test suggestion; then ready.
 * Null facts mean the check failed: say nothing rather than claim "ready" (FR-020).
 */
export function evaluateReadiness(facts: ReadinessFacts | null): ReadinessItem | null {
  if (!facts) return null;

  for (const key of GRANT_ORDER) {
    const fact = facts[key];
    if (fact.applies && !fact.granted) return { kind: 'open', key };
  }

  const { autostart } = facts;
  if (autostart.applies && (autostart.state === 'unknown' || autostart.state === 'failed')) {
    return { kind: 'open', key: 'autostart', autostart: autostart.state, family: autostart.family };
  }

  if (facts.lockScreen.applies && !facts.lockScreen.granted) {
    return { kind: 'open', key: 'lockScreen', family: autostart.family };
  }

  if (facts.overlay.applies && !facts.overlay.granted) return { kind: 'open', key: 'overlay' };

  const { level, max } = facts.volume;
  if (max > 0 && level < LOW_VOLUME * max) {
    return { kind: 'open', key: 'volume', percent: Math.round((level / max) * 100) };
  }

  if (facts.test.state === 'pending' && facts.test.at != null) {
    return { kind: 'testPending', at: facts.test.at };
  }
  if (facts.test.lastSuccessAt == null) return { kind: 'suggestTest' };
  return { kind: 'ready', lastTestAt: facts.test.lastSuccessAt };
}

/** Display names for manufacturer families (copy, not logic). */
export function makerName(family: string | null | undefined): string {
  switch (family) {
    case 'xiaomi':
      return 'Xiaomi';
    case 'huawei':
      return 'Huawei';
    case 'oppo':
      return 'OPPO';
    case 'vivo':
      return 'Vivo';
    default:
      return '';
  }
}
