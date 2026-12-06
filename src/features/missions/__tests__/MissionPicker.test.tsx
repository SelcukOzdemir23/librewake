import { useState } from 'react';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { AlarmCore, type Alarm } from '@/modules/alarm-core';
import { fakeAlarmCore } from '@/src/test/fakeAlarmCore';
import { renderWithProviders } from '@/src/test/render';
import { EditorSentence } from '@/src/features/alarm/components/EditorSentence';
import { AlarmBlock } from '@/src/features/alarm/components/AlarmBlock';
import { hasActivity, requestActivity } from '../activity';

jest.mock('../activity', () => ({
  hasActivity: jest.fn(async () => true),
  requestActivity: jest.fn(async () => 'granted'),
}));

const mockHas = hasActivity as jest.MockedFunction<typeof hasActivity>;
const mockRequest = requestActivity as jest.MockedFunction<typeof requestActivity>;

const start: Alarm = {
  id: 'a1',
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
};

let latest: Alarm = start;

function Harness({ initial = start }: { initial?: Alarm }) {
  const [alarm, setAlarm] = useState(initial);
  latest = alarm;
  return <EditorSentence alarm={alarm} onChange={setAlarm} />;
}

async function openPicker() {
  await fireEvent.press(screen.getByRole('button', { name: /^Change how it stops/ }));
  // Sensor support arrives asynchronously.
  await act(async () => {});
}

beforeEach(() => {
  fakeAlarmCore.reset();
  fakeAlarmCore.setPin('1234');
  latest = start;
  mockHas.mockResolvedValue(true);
  mockRequest.mockResolvedValue('granted');
});

describe('mission picker (003 US1)', () => {
  it('offers all four missions with a one-line explanation each', async () => {
    await renderWithProviders(<Harness />);
    await openPicker();
    for (const name of [
      'No mission. Hold the button to stop it.',
      'Light. Turn on the room light to stop it.',
      'Math. Solve a few sums to stop it.',
      'Steps. Walk a few steps to stop it.',
    ]) {
      expect(screen.getByRole('radio', { name })).toBeOnTheScreen();
    }
  });

  it('math defaults to Medium, 3 and keeps the count within 1–5', async () => {
    await renderWithProviders(<Harness />);
    await openPicker();
    await fireEvent.press(screen.getByTestId('mission-math'));
    expect(latest.mission).toEqual({ type: 'math', difficulty: 'medium', count: 3 });
    expect(screen.getByLabelText('Change how it stops, now stop after 3 sums')).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId('difficulty-hard'));
    expect(screen.getByText('For example 37 × 24')).toBeOnTheScreen();
    for (let i = 0; i < 5; i++) await fireEvent.press(screen.getByRole('button', { name: 'More' }));
    expect(latest.mission).toEqual({ type: 'math', difficulty: 'hard', count: 5 });
  });

  it('steps default to 30 and move in fives between 10 and 100', async () => {
    await renderWithProviders(<Harness />);
    await openPicker();
    await fireEvent.press(screen.getByTestId('mission-step'));
    expect(latest.mission).toEqual({ type: 'step', steps: 30 });
    for (let i = 0; i < 10; i++)
      await fireEvent.press(screen.getByRole('button', { name: 'Fewer' }));
    expect(latest.mission).toEqual({ type: 'step', steps: 10 });
    await fireEvent.press(screen.getByRole('button', { name: 'More' }));
    expect(latest.mission).toEqual({ type: 'step', steps: 15 });
  });

  it('hides missions whose sensor the phone lacks (FR-005)', async () => {
    fakeAlarmCore.setMissionSupport({ light: false, step: true });
    await renderWithProviders(<Harness />);
    await openPicker();
    expect(screen.queryByTestId('mission-light')).toBeNull();
    expect(screen.getByTestId('mission-step')).toBeOnTheScreen();
  });

  it('asks for the activity permission with a reason before choosing Step (FR-006)', async () => {
    mockHas.mockResolvedValue(false);
    await renderWithProviders(<Harness />);
    await openPicker();
    await fireEvent.press(screen.getByTestId('mission-step'));
    expect(latest.mission).toEqual({ type: 'none' });
    expect(screen.getByTestId('activity-ask')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Allow' }));
    expect(mockRequest).toHaveBeenCalled();
    expect(latest.mission).toEqual({ type: 'step', steps: 30 });
  });

  it('a refused permission keeps the previous mission and says why', async () => {
    mockHas.mockResolvedValue(false);
    mockRequest.mockResolvedValue('denied');
    await renderWithProviders(<Harness initial={{ ...start, mission: { type: 'light' } }} />);
    await openPicker();
    await fireEvent.press(screen.getByTestId('mission-step'));
    await fireEvent.press(screen.getByRole('button', { name: 'Allow' }));
    expect(latest.mission).toEqual({ type: 'light' });
    expect(screen.getByTestId('activity-denied')).toBeOnTheScreen();
  });
});

describe('alarm block with a mission (FR-007)', () => {
  it('names the mission in words, not only by color', async () => {
    await renderWithProviders(
      <AlarmBlock
        alarm={{ ...start, mission: { type: 'step', steps: 20 } }}
        snoozedUntil={null}
        onToggle={() => undefined}
        onEdit={() => undefined}
        onDelete={() => undefined}
        onRequestDelete={() => undefined}
      />,
    );
    expect(screen.getByText('Once · stops after 20 steps')).toBeOnTheScreen();
  });
});

async function typePin(pin: string) {
  for (const digit of pin) await fireEvent.press(screen.getByTestId(`pin-${digit}`));
}

describe('emergency PIN with the first mission (005 US1)', () => {
  beforeEach(() => fakeAlarmCore.setPin(null));

  it('shows the settings first, then asks for the PIN twice when the sheet closes', async () => {
    await renderWithProviders(<Harness />);
    await openPicker();
    await fireEvent.press(screen.getByTestId('mission-math'));
    // Settings are visible straight away.
    expect(screen.getByTestId('difficulty-hard')).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('difficulty-hard'));
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByText('Set an emergency PIN')).toBeOnTheScreen();
    await typePin('2468');
    expect(screen.getByText('Enter the same 4 digits again.')).toBeOnTheScreen();
    await typePin('2468');
    expect(AlarmCore.setEmergencyPin).toHaveBeenCalledWith('2468');
    expect(latest.mission).toEqual({ type: 'math', difficulty: 'hard', count: 3 });
    expect(screen.queryByText('Set an emergency PIN')).toBeNull();
  });

  it('a mismatch starts again', async () => {
    await renderWithProviders(<Harness />);
    await openPicker();
    await fireEvent.press(screen.getByTestId('mission-light'));
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    await typePin('2468');
    await typePin('1357');
    expect(screen.getByText("The two PINs don't match. Start again.")).toBeOnTheScreen();
    expect(AlarmCore.setEmergencyPin).not.toHaveBeenCalled();
  });

  it('leaving the PIN step puts the previous mission back (FR-002)', async () => {
    await renderWithProviders(<Harness />);
    await openPicker();
    await fireEvent.press(screen.getByTestId('mission-light'));
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Not now' }));
    expect(latest.mission).toEqual({ type: 'none' });
  });

  it('with a PIN, the sheet just closes, and the PIN can be changed (FR-003)', async () => {
    fakeAlarmCore.setPin('2468');
    await renderWithProviders(<Harness />);
    await openPicker();
    await fireEvent.press(screen.getByTestId('mission-light'));
    expect(latest.mission).toEqual({ type: 'light' });
    await fireEvent.press(screen.getByTestId('pin-change'));
    expect(screen.getByText('New emergency PIN')).toBeOnTheScreen();
    await typePin('1111');
    await typePin('1111');
    expect(AlarmCore.setEmergencyPin).toHaveBeenLastCalledWith('1111');
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByText('Set an emergency PIN')).toBeNull();
  });
});
