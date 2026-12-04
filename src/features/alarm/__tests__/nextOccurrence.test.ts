import fixtures from '@/specs/001-alarm-core/contracts/next-occurrence.fixtures.json';
import { nextOccurrence, wallTime, wallToEpoch } from '../nextOccurrence';
import type { IsoWeekday } from '@/modules/alarm-core';

interface FixtureCase {
  name: string;
  zone: string;
  now: string;
  alarm: { hour: number; minute: number; repeatDays: number[] };
  expected: string;
  expectedOffset?: string;
}

function parseWall(iso: string) {
  const [date, time] = iso.split('T');
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute, second] = time.split(':').map(Number);
  return { year, month, day, hour, minute, second };
}

function formatWall(epoch: number, zone: string): string {
  const w = wallTime(epoch, zone);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${w.year}-${p(w.month)}-${p(w.day)}T${p(w.hour)}:${p(w.minute)}:00`;
}

function formatOffset(epoch: number, zone: string): string {
  const w = wallTime(epoch, zone);
  const minutes = (Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute) - epoch) / 60_000;
  const sign = minutes >= 0 ? '+' : '-';
  const abs = Math.abs(minutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

describe('nextOccurrence (shared fixtures)', () => {
  it.each((fixtures.cases as FixtureCase[]).map((c) => [c.name, c] as const))('%s', (_, c) => {
    const w = parseWall(c.now);
    const now = new Date(wallToEpoch(w, c.zone) + w.second * 1000);
    const result = nextOccurrence(
      {
        hour: c.alarm.hour,
        minute: c.alarm.minute,
        repeatDays: c.alarm.repeatDays as IsoWeekday[],
      },
      now,
      c.zone,
    );
    expect(formatWall(result.getTime(), c.zone)).toBe(c.expected);
    if (c.expectedOffset) expect(formatOffset(result.getTime(), c.zone)).toBe(c.expectedOffset);
  });
});
