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
  emergencyAvailable: false,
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
  it('offers no hold-to-stop for a mission alarm (FR-008)', async () => {
    fakeAlarmCore.ring(ring(math));
    await renderWithProviders(<RingScreen />);
    await screen.findByTestId('mission-block-math');
    expect(screen.queryByText('Hold to stop')).toBeNull();
    expect(screen.queryByTestId('emergency-stop')).toBeNull();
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

  it('step: shows the big counter and the emergency stop once offered (FR-016, FR-017)', async () => {
    jest.useFakeTimers();
    try {
      fakeAlarmCore.ring(ring({ type: 'step', target: 20, progress: 12, sensorAvailable: true }));
      await renderWithProviders(<RingScreen />);
      expect(await screen.findByText('12 / 20')).toBeOnTheScreen();
      expect(screen.getByText('Take 20 steps, the kitchen will do.')).toBeOnTheScreen();
      expect(screen.queryByTestId('emergency-stop')).toBeNull();

      await act(async () =>
        fakeAlarmCore.ring(
          ring(
            { type: 'step', target: 20, progress: 12, sensorAvailable: true },
            { emergencyAvailable: true },
          ),
        ),
      );
      expect(screen.getByText('Walk with the phone in your hand or pocket.')).toBeOnTheScreen();
      const stop = screen.getByRole('button', { name: 'Emergency stop. Double tap and hold.' });
      await fireEvent(stop, 'pressIn');
      await act(async () => {
        jest.advanceTimersByTime(1600);
      });
      expect(AlarmCore.stopRinging).toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it('a missing sensor says so and offers the emergency stop at once', async () => {
    fakeAlarmCore.ring(
      ring(
        { type: 'step', target: 30, progress: 0, sensorAvailable: false },
        { emergencyAvailable: true },
      ),
    );
    await renderWithProviders(<RingScreen />);
    expect(
      await screen.findByText(
        "This mission can't run on this phone right now. Use the emergency stop.",
      ),
    ).toBeOnTheScreen();
    expect(screen.getByTestId('emergency-stop')).toBeOnTheScreen();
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
