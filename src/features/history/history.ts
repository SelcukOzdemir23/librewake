/**
 * Streak and day marks from wake records (007 FR-004, FR-005). Pure, so every rule is
 * unit-tested. A day is the local date of a ring's scheduled time.
 */
import { useCallback, useEffect, useState } from 'react';
import { AlarmCore, type WakeRecord } from '@/modules/alarm-core';

export type DayStatus = 'success' | 'fail' | 'none';

export function localDay(ms: number): string {
  const d = new Date(ms);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Counts toward the streak: a mission alarm whose ring was not cut short by another. */
function counts(r: WakeRecord): boolean {
  return r.mission !== 'none' && r.outcome !== 'replaced';
}

/** FR-004: mission done, no snooze, check confirmed or off (a pending check is not a failure yet). */
export function recordSucceeded(r: WakeRecord): boolean {
  return r.outcome === 'mission' && !r.snoozed && r.check !== 'unanswered';
}

/** Status of every counted day. */
export function dayStatuses(records: readonly WakeRecord[]): Map<string, 'success' | 'fail'> {
  const days = new Map<string, 'success' | 'fail'>();
  for (const r of records) {
    if (!counts(r)) continue;
    const day = localDay(r.scheduledAt);
    const ok = recordSucceeded(r);
    if (!ok) days.set(day, 'fail');
    else if (!days.has(day)) days.set(day, 'success');
  }
  return days;
}

export interface Streak {
  current: number;
  best: number;
}

/** FR-005: consecutive successful counted days; days without a counted alarm are skipped. */
export function streak(records: readonly WakeRecord[]): Streak {
  const days = [...dayStatuses(records).entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  let best = 0;
  let run = 0;
  for (const [, status] of days) {
    run = status === 'success' ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return { current: run, best };
}

/** The last [count] days, oldest first, ending today (FR-007). */
export function recentDays(
  records: readonly WakeRecord[],
  today: Date,
  count = 30,
): { day: string; status: DayStatus }[] {
  const statuses = dayStatuses(records);
  const out: { day: string; status: DayStatus }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i, 12);
    const day = localDay(d.getTime());
    out.push({ day, status: statuses.get(day) ?? 'none' });
  }
  return out;
}

/** Records from the native store; reload on focus and after a delete. */
export function useHistory(): { records: WakeRecord[] | null; reload: () => void } {
  const [records, setRecords] = useState<WakeRecord[] | null>(null);
  const reload = useCallback(() => {
    AlarmCore.getHistory()
      .then((list) => setRecords([...list].sort((a, b) => b.scheduledAt - a.scheduledAt)))
      .catch(() => setRecords([]));
  }, []);
  useEffect(reload, [reload]);
  return { records, reload };
}
