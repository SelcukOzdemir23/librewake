import { useState } from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import type { Alarm } from '@/modules/alarm-core';
import { renderWithProviders } from '@/src/test/render';
import { EditorSentence } from '../components/EditorSentence';

const start: Alarm = {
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
};

let latest: Alarm = start;

function Harness() {
  const [alarm, setAlarm] = useState(start);
  latest = alarm;
  return <EditorSentence alarm={alarm} onChange={setAlarm} />;
}

beforeEach(async () => {
  latest = start;
  await renderWithProviders(<Harness />);
});

describe('EditorSentence', () => {
  it('reads as one sentence with every part changeable', () => {
    expect(
      screen.getByLabelText(
        "Ring at 07:00 once, sound: Classic, snooze 5 min, hold to stop, don't ask if I'm awake. Add a label",
      ),
    ).toBeOnTheScreen();
    for (const name of [
      'Change alarm time, now 07:00',
      'Change repeat days, now once',
      'Change sound, now Classic',
      'Change snooze, now snooze 5 min',
      'Change how it stops, now hold to stop',
      "Change the awake check, now don't ask if I'm awake",
      'Change label, now none',
    ]) {
      expect(screen.getByRole('button', { name })).toBeOnTheScreen();
    }
  });

  it('days slot opens its sheet and a preset updates the sentence', async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Change repeat days, now once' }));
    await fireEvent.press(screen.getByTestId('days-weekdays'));
    expect(latest.repeatDays).toEqual([1, 2, 3, 4, 5]);
    expect(
      screen.getByRole('button', { name: 'Change repeat days, now on weekdays' }),
    ).toBeOnTheScreen();
  });

  it('single days can be combined and are kept sorted', async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Change repeat days, now once' }));
    await fireEvent.press(screen.getByTestId('day-5'));
    await fireEvent.press(screen.getByTestId('day-1'));
    expect(latest.repeatDays).toEqual([1, 5]);
    expect(
      screen.getByRole('button', { name: 'Change repeat days, now on Mon, Fri' }),
    ).toBeOnTheScreen();
  });

  it('snooze can be turned off', async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Change snooze, now snooze 5 min' }));
    await fireEvent.press(screen.getByTestId('snooze-off'));
    expect(latest.snoozeMinutes).toBeNull();
    expect(screen.getByRole('button', { name: 'Change snooze, now no snooze' })).toBeOnTheScreen();
  });

  it('the awake check is off by default and can be set to 1–10 minutes (004)', async () => {
    expect(latest.awakeCheckMinutes).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: "Change the awake check, now don't ask if I'm awake" }),
    );
    await fireEvent.press(screen.getByTestId('check-on'));
    expect(latest.awakeCheckMinutes).toBe(5);
    for (let i = 0; i < 7; i++) {
      await fireEvent.press(screen.getByRole('button', { name: 'One minute later' }));
    }
    expect(latest.awakeCheckMinutes).toBe(10);
    expect(
      screen.getByRole('button', {
        name: "Change the awake check, now ask if I'm awake 10 min later",
      }),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId('check-off'));
    expect(latest.awakeCheckMinutes).toBeNull();
  });

  it('label is limited to 40 characters (data-model.md Alarm.label)', async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Change label, now none' }));
    const input = screen.getByTestId('label-input');
    expect(input.props.maxLength).toBe(40);
    await fireEvent.changeText(input, 'x'.repeat(45));
    expect(latest.label).toHaveLength(40);
  });
});
