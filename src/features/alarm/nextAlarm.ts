import type { Alarm, RingState } from '@/modules/alarm-core';
import { nextOccurrence } from './nextOccurrence';

export interface NextAlarm {
  alarm: Alarm;
  at: Date;
  /** True when this is a pending snooze rather than a scheduled occurrence. */
  snoozed: boolean;
}

/** The next time anything will ring: a pending snooze or the earliest enabled alarm. */
export function findNextAlarm(
  alarms: Alarm[],
  ring: RingState | null,
  now: Date,
): NextAlarm | null {
  let best: NextAlarm | null = null;
  for (const alarm of alarms) {
    if (!alarm.enabled) continue;
    const at = nextOccurrence(alarm, now);
    if (!best || at.getTime() < best.at.getTime()) best = { alarm, at, snoozed: false };
  }
  if (ring?.state === 'snoozed' && ring.snoozeUntil != null) {
    const alarm = alarms.find((a) => a.id === ring.alarmId);
    const at = new Date(ring.snoozeUntil);
    if (alarm && (!best || at.getTime() <= best.at.getTime())) best = { alarm, at, snoozed: true };
  }
  return best;
}

export type DayRelation = 'today' | 'tomorrow' | 'later';

export function dayRelation(at: Date, now: Date): DayRelation {
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(at) - startOf(now)) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return 'later';
}
