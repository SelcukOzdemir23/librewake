import type { WakeRecord } from '@/modules/alarm-core';
import { dayStatuses, recentDays, recordSucceeded, streak } from '../history';

const at = (day: number, hour = 7) => new Date(2027, 0, day, hour, 0).getTime();

function rec(day: number, over: Partial<WakeRecord> = {}): WakeRecord {
  return {
    alarmId: 'a',
    label: '',
    mission: 'math',
    scheduledAt: at(day),
    endedAt: at(day) + 60_000,
    snoozed: false,
    outcome: 'mission',
    check: 'off',
    ...over,
  };
}

describe('wake history rules (007 FR-004, FR-005, SC-001)', () => {
  it('a ring succeeds only with the mission done, no snooze, check not unanswered', () => {
    expect(recordSucceeded(rec(1))).toBe(true);
    expect(recordSucceeded(rec(1, { check: 'confirmed' }))).toBe(true);
    expect(recordSucceeded(rec(1, { check: 'pending' }))).toBe(true);
    expect(recordSucceeded(rec(1, { snoozed: true }))).toBe(false);
    expect(recordSucceeded(rec(1, { outcome: 'emergency' }))).toBe(false);
    expect(recordSucceeded(rec(1, { outcome: 'missed' }))).toBe(false);
    expect(recordSucceeded(rec(1, { check: 'unanswered' }))).toBe(false);
  });

  it('one failed mission alarm makes the whole day fail', () => {
    const days = dayStatuses([
      rec(3),
      rec(3, { alarmId: 'b', snoozed: true, scheduledAt: at(3, 9) }),
    ]);
    expect(days.get('2027-01-03')).toBe('fail');
  });

  it('alarms without a mission and replaced rings never count', () => {
    const days = dayStatuses([
      rec(4, { mission: 'none', outcome: 'hold', snoozed: true }),
      rec(5, { outcome: 'replaced' }),
    ]);
    expect(days.size).toBe(0);
  });

  it('days without a counted alarm neither add nor break the streak', () => {
    const records = [rec(1), rec(2), rec(5), rec(6, { mission: 'none', snoozed: true })];
    expect(streak(records)).toEqual({ current: 3, best: 3 });
  });

  it('a failed day resets the current streak but keeps the best', () => {
    const records = [rec(1), rec(2), rec(3), rec(4, { outcome: 'emergency' }), rec(5)];
    expect(streak(records)).toEqual({ current: 1, best: 3 });
  });

  it('no history means no streak', () => {
    expect(streak([])).toEqual({ current: 0, best: 0 });
  });

  it('recent days run oldest to newest and end today', () => {
    const days = recentDays([rec(10), rec(9, { snoozed: true })], new Date(2027, 0, 10, 20), 3);
    expect(days).toEqual([
      { day: '2027-01-08', status: 'none' },
      { day: '2027-01-09', status: 'fail' },
      { day: '2027-01-10', status: 'success' },
    ]);
  });
});
