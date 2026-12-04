import type { Alarm } from '@/modules/alarm-core';

type Schedule = Pick<Alarm, 'hour' | 'minute' | 'repeatDays'>;

interface WallTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const HOUR = 3_600_000;
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** Wall-clock fields of an instant in `timeZone`. */
export function wallTime(epoch: number, timeZone: string): WallTime {
  const parts: Record<string, number> = {};
  for (const p of formatter(timeZone).formatToParts(new Date(epoch))) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value);
  }
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour % 24,
    minute: parts.minute,
  };
}

function sameWall(a: WallTime, b: WallTime): boolean {
  return (
    a.year === b.year &&
    a.month === b.month &&
    a.day === b.day &&
    a.hour === b.hour &&
    a.minute === b.minute
  );
}

function offsetAt(epoch: number, timeZone: string): number {
  const w = wallTime(epoch, timeZone);
  const asUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute);
  return asUtc - Math.floor(epoch / 60_000) * 60_000;
}

/**
 * Instant for a wall-clock time, resolved like java.time ZonedDateTime.of (research R4):
 * in a DST gap it moves forward by the gap length; in an overlap it takes the earlier offset.
 */
export function wallToEpoch(w: WallTime, timeZone: string): number {
  const utc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute);
  const before = utc - offsetAt(utc - 12 * HOUR, timeZone);
  const after = utc - offsetAt(utc + 12 * HOUR, timeZone);
  const valid = [before, after].filter((t) => sameWall(wallTime(t, timeZone), w));
  if (valid.length === 0) return before;
  return Math.min(...valid);
}

/**
 * Next wall-clock occurrence strictly after `now`.
 * Display-only twin of the Kotlin NextOccurrence; both pass the same fixtures.
 */
export function nextOccurrence(
  alarm: Schedule,
  now: Date,
  timeZone: string = deviceTimeZone(),
): Date {
  const today = wallTime(now.getTime(), timeZone);
  for (let offset = 0; offset <= 7; offset++) {
    const date = new Date(Date.UTC(today.year, today.month - 1, today.day + offset));
    const weekday = date.getUTCDay() === 0 ? 7 : date.getUTCDay();
    if (alarm.repeatDays.length > 0 && !alarm.repeatDays.some((d) => d === weekday)) continue;
    const candidate = wallToEpoch(
      {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
        hour: alarm.hour,
        minute: alarm.minute,
      },
      timeZone,
    );
    if (candidate > now.getTime()) return new Date(candidate);
  }
  throw new Error(`No occurrence found for ${alarm.hour}:${alarm.minute}`);
}
