import { act, renderHook, screen } from '@testing-library/react-native';
import type { Alarm, RingState } from '@/modules/alarm-core';
import { renderWithProviders } from '@/src/test/render';
import { NextAlarmSentence } from '../components/NextAlarmSentence';
import { useNow } from '../useRingState';

const alarm = (over: Partial<Alarm>): Alarm => ({
  id: 'a',
  hour: 7,
  minute: 0,
  label: '',
  repeatDays: [],
  snoozeMinutes: 5,
  enabled: true,
  createdAt: 1,
  mission: { type: 'none' },
  awakeCheckMinutes: null,
  sound: 'classic',
  vibrate: true,
  ...over,
});

// Monday 7 December 2026, 23:40 local time.
const monday2340 = new Date(2026, 11, 7, 23, 40);

async function show(alarms: Alarm[], now: Date, ring: RingState | null = null) {
  await renderWithProviders(
    <NextAlarmSentence
      alarms={alarms}
      ring={ring}
      now={now}
      onEdit={jest.fn()}
      onAdd={jest.fn()}
    />,
  );
  return screen.getByTestId('next-alarm');
}

const sentenceOf = () => screen.getByTestId('next-alarm').children[0];

describe('NextAlarmSentence', () => {
  it('tomorrow: names the time and the sleep left', async () => {
    await show([alarm({})], monday2340);
    expect(
      screen.getByLabelText('Next alarm tomorrow at 07:00. Rings in 7 h 20 min.'),
    ).toBeOnTheScreen();
    expect(sentenceOf()).toBeTruthy();
  });

  it('today: uses "in" for the remaining time', async () => {
    await show([alarm({ hour: 9, minute: 30 })], new Date(2026, 11, 7, 8, 0));
    expect(
      screen.getByLabelText('Next alarm today at 09:30. Rings in 1 h 30 min.'),
    ).toBeOnTheScreen();
  });

  it('later in the week: names the weekday', async () => {
    // Weekend alarm seen on Monday night → Saturday.
    await show([alarm({ repeatDays: [6, 7] })], monday2340);
    expect(
      screen.getByLabelText('Next alarm on Saturday at 07:00. Rings in 4 d 7 h.'),
    ).toBeOnTheScreen();
  });

  it('picks the earliest enabled alarm and ignores disabled ones', async () => {
    await show(
      [alarm({ id: 'off', hour: 6, enabled: false }), alarm({ id: 'on', hour: 8 })],
      monday2340,
    );
    expect(screen.getByLabelText(/tomorrow at 08:00/)).toBeOnTheScreen();
  });

  it('none: says nothing is on and offers to set one', async () => {
    await show([alarm({ enabled: false })], monday2340);
    expect(screen.getByLabelText('No alarm is on. Set one')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Set a new alarm' })).toBeOnTheScreen();
  });

  it('snoozed: shows when it rings again', async () => {
    const ring: RingState = {
      alarmId: 'a',
      hour: 7,
      minute: 0,
      label: '',
      state: 'snoozed',
      snoozeAvailable: false,
      snoozeMinutes: 5,
      snoozeUntil: new Date(2026, 11, 8, 7, 5).getTime(),
      isTest: false,
      mission: null,
      emergency: 'none',
    };
    await show([alarm({ repeatDays: [1, 2, 3, 4, 5] })], new Date(2026, 11, 8, 7, 1), ring);
    expect(screen.getByLabelText('Snoozed. Ringing again at 07:05, in 4 min.')).toBeOnTheScreen();
  });

  it('the remaining time refreshes at least every minute (FR-021)', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 7, 8, 0));
    const { result } = await renderHook(() => useNow());
    const first = result.current.getTime();
    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(result.current.getTime()).toBeGreaterThanOrEqual(first + 60_000);
    jest.useRealTimers();
  });
});
