import { act, fireEvent, screen } from '@testing-library/react-native';
import { AlarmCore, type MissionProgress, type RingState } from '@/modules/alarm-core';
import { fakeAlarmCore } from '@/src/test/fakeAlarmCore';
import { renderWithProviders } from '@/src/test/render';
import { RingScreen } from '../RingScreen';

const ring = (mission: MissionProgress, over: Partial<RingState> = {}): RingState => ({
  alarmId: 'a1',
  hour: 7,
  minute: 0,
  label: '',
  state: 'ringing',
  snoozeAvailable: true,
  snoozeMinutes: 5,
  snoozeUntil: null,
  isTest: false,
  mission,
  emergency: 'available',
  ...over,
});

const math: MissionProgress = {
  type: 'math',
  target: 3,
  progress: 0,
  difficulty: 'easy',
  sensorAvailable: true,
};

/** Reads the shown problem and types its answer (or a wrong one). */
async function answer(correct: boolean) {
  const text = String(screen.getByTestId('math-problem').props.children);
  const m = /^(\d+) ([+−]) (\d+)$/.exec(text);
  if (!m) throw new Error(`unexpected problem ${text}`);
  const value = m[2] === '+' ? Number(m[1]) + Number(m[3]) : Number(m[1]) - Number(m[3]);
  for (const digit of String(correct ? value : value + 1)) {
    await fireEvent.press(screen.getByTestId(`pad-${digit}`));
  }
  await fireEvent.press(screen.getByTestId('pad-check'));
}

beforeEach(() => {
  fakeAlarmCore.reset();
});

describe('RingScreen with a mission (003)', () => {
  it('offers no hold-to-stop, only a quiet emergency stop (003 FR-008, 005 FR-006)', async () => {
    fakeAlarmCore.ring(ring(math));
    await renderWithProviders(<RingScreen />);
    await screen.findByTestId('mission-block-math');
    expect(screen.queryByText('Hold to stop')).toBeNull();
    expect(screen.getByRole('button', { name: 'Emergency stop' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Snooze 5 min' })).toBeOnTheScreen();
  });

  it('math: a wrong answer gives a new problem without progress', async () => {
    fakeAlarmCore.ring(ring(math));
    await renderWithProviders(<RingScreen />);
    await screen.findByTestId('mission-block-math');
    const before = screen.getByTestId('math-problem').props.children;
    await answer(false);
    expect(screen.getByText('0 / 3')).toBeOnTheScreen();
    expect(screen.getByText('Not quite. Here is a new one.')).toBeOnTheScreen();
    expect(screen.getByTestId('math-problem').props.children).not.toBe(before);
    expect(AlarmCore.reportMissionActivity).toHaveBeenCalled();
  });

  it('math: three correct answers end the ring natively', async () => {
    fakeAlarmCore.ring(ring(math));
    await renderWithProviders(<RingScreen />);
    await screen.findByTestId('mission-block-math');
    await answer(true);
    expect(screen.getByText('1 / 3')).toBeOnTheScreen();
    await answer(true);
    expect(AlarmCore.completeMission).not.toHaveBeenCalled();
    await answer(true);
    expect(AlarmCore.completeMission).toHaveBeenCalledTimes(1);
  });

  it('step: shows the big counter, and a hint once stuck', async () => {
    fakeAlarmCore.ring(ring({ type: 'step', target: 20, progress: 12, sensorAvailable: true }));
    await renderWithProviders(<RingScreen />);
    expect(await screen.findByText('12 / 20')).toBeOnTheScreen();
    expect(screen.getByText('Take 20 steps, the kitchen will do.')).toBeOnTheScreen();
    await act(async () =>
      fakeAlarmCore.ring(
        ring({ type: 'step', target: 20, progress: 12, sensorAvailable: true, stuck: true }),
      ),
    );
    expect(screen.getByText('Walk with the phone in your hand or pocket.')).toBeOnTheScreen();
  });

  it('a missing sensor says so', async () => {
    fakeAlarmCore.ring(
      ring({ type: 'step', target: 30, progress: 0, sensorAvailable: false, stuck: true }),
    );
    await renderWithProviders(<RingScreen />);
    expect(
      await screen.findByText(
        "This mission can't run on this phone right now. Use the emergency stop.",
      ),
    ).toBeOnTheScreen();
  });

  it('light: brightness against the target, and "bright enough" while counting', async () => {
    fakeAlarmCore.ring(
      ring({ type: 'light', target: 3000, progress: 0, lux: 12.4, sensorAvailable: true }),
    );
    await renderWithProviders(<RingScreen />);
    expect(await screen.findByText('12 / 60')).toBeOnTheScreen();
    expect(screen.getByText('Hold the phone toward the room.')).toBeOnTheScreen();
    await act(async () =>
      fakeAlarmCore.ring(
        ring({ type: 'light', target: 3000, progress: 1200, lux: 140, sensorAvailable: true }),
      ),
    );
    expect(screen.getByText('Bright enough. Hold it there.')).toBeOnTheScreen();
  });
});

const step: MissionProgress = { type: 'step', target: 20, progress: 0, sensorAvailable: true };

async function typePin(pin: string) {
  for (const digit of pin) await fireEvent.press(screen.getByTestId(`pin-${digit}`));
}

describe('emergency PIN on the ring screen (005)', () => {
  it('the right PIN stops the ring; a wrong one says so (FR-007)', async () => {
    fakeAlarmCore.setPin('2468');
    fakeAlarmCore.ring(ring(step));
    await renderWithProviders(<RingScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Emergency stop' }));
    await typePin('1111');
    expect(screen.getByText('Wrong PIN. Try again.')).toBeOnTheScreen();
    await typePin('2468');
    expect(AlarmCore.emergencyStop).toHaveBeenLastCalledWith('2468');
    expect(AlarmCore.stopRinging).not.toHaveBeenCalled();
  });

  it('once used today, it says so and shows no pad (FR-008)', async () => {
    fakeAlarmCore.setPin('2468');
    fakeAlarmCore.ring(ring(step, { emergency: 'usedToday' }));
    await renderWithProviders(<RingScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Emergency stop' }));
    expect(
      screen.getByText("Today's emergency stop is used. Finish the mission to stop the alarm."),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId('pin-1')).toBeNull();
  });

  it('without a PIN, the mission switches to Math (FR-010)', async () => {
    fakeAlarmCore.ring(ring(step, { emergency: 'noPin' }));
    await renderWithProviders(<RingScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Emergency stop' }));
    expect(AlarmCore.startMathFallback).toHaveBeenCalled();
    expect(
      await screen.findByText('The mission switched to sums so the alarm can be stopped.'),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('mission-block-math')).toBeOnTheScreen();
  });
});
