import { act, fireEvent, screen } from '@testing-library/react-native';
import { AlarmCore, type RingState } from '@/modules/alarm-core';
import { fakeAlarmCore } from '@/src/test/fakeAlarmCore';
import { renderWithProviders } from '@/src/test/render';
import { RingScreen } from '../RingScreen';

const ringing: RingState = {
  alarmId: 'a1',
  hour: 7,
  minute: 0,
  label: 'Gym',
  state: 'ringing',
  snoozeAvailable: true,
  snoozeMinutes: 5,
  snoozeUntil: null,
  isTest: false,
  mission: null,
  emergencyAvailable: false,
};

beforeEach(() => {
  jest.useFakeTimers();
  fakeAlarmCore.reset();
  fakeAlarmCore.ring(ringing);
});

afterEach(() => {
  jest.useRealTimers();
});

async function holdFor(ms: number) {
  const stop = screen.getByRole('button', { name: 'Stop alarm. Double tap and hold.' });
  await fireEvent(stop, 'pressIn');
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
  await fireEvent(stop, 'pressOut');
}

describe('RingScreen', () => {
  it('shows the label and the hold-to-stop hint', async () => {
    await renderWithProviders(<RingScreen />);
    expect(await screen.findByText('Gym')).toBeOnTheScreen();
    expect(screen.getByText('Hold to stop')).toBeOnTheScreen();
  });

  it('does not stop on a single tap', async () => {
    await renderWithProviders(<RingScreen />);
    await screen.findByText('Gym');
    await fireEvent.press(screen.getByRole('button', { name: 'Stop alarm. Double tap and hold.' }));
    expect(AlarmCore.stopRinging).not.toHaveBeenCalled();
  });

  it('does not stop when released after one second', async () => {
    await renderWithProviders(<RingScreen />);
    await screen.findByText('Gym');
    await holdFor(1000);
    expect(AlarmCore.stopRinging).not.toHaveBeenCalled();
  });

  it('stops once after a 1.5 second hold', async () => {
    await renderWithProviders(<RingScreen />);
    await screen.findByText('Gym');
    await holdFor(1600);
    expect(AlarmCore.stopRinging).toHaveBeenCalledTimes(1);
  });

  it('offers snooze with the alarm minutes and snoozes on press (T058)', async () => {
    await renderWithProviders(<RingScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Snooze 5 min' }));
    expect(AlarmCore.snooze).toHaveBeenCalledTimes(1);
  });

  it('hides snooze when it is not available', async () => {
    fakeAlarmCore.ring({ ...ringing, snoozeAvailable: false });
    await renderWithProviders(<RingScreen />);
    await screen.findByText('Gym');
    expect(screen.queryByRole('button', { name: /Snooze/ })).not.toBeOnTheScreen();
  });

  it('hides snooze when the alarm has snooze off', async () => {
    fakeAlarmCore.ring({ ...ringing, snoozeAvailable: false, snoozeMinutes: null });
    await renderWithProviders(<RingScreen />);
    await screen.findByText('Gym');
    expect(screen.queryByRole('button', { name: /Snooze/ })).not.toBeOnTheScreen();
  });

  it('says it is a test for a test alarm, with no snooze (FR-014)', async () => {
    fakeAlarmCore.ring({
      ...ringing,
      label: '',
      isTest: true,
      snoozeAvailable: false,
      snoozeMinutes: null,
    });
    await renderWithProviders(<RingScreen />);
    expect(await screen.findByText('This is a test.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Snooze/ })).not.toBeOnTheScreen();
  });

  it('stops through the screen reader activate action', async () => {
    await renderWithProviders(<RingScreen />);
    await screen.findByText('Gym');
    await fireEvent(
      screen.getByRole('button', { name: 'Stop alarm. Double tap and hold.' }),
      'accessibilityAction',
      { nativeEvent: { actionName: 'activate' } },
    );
    expect(AlarmCore.stopRinging).toHaveBeenCalledTimes(1);
  });
});
