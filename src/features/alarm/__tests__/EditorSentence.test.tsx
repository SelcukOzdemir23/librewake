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
      screen.getByLabelText('Ring at 07:00 once, snooze 5 min, hold to stop. Add a label'),
    ).toBeOnTheScreen();
    for (const name of [
      'Change alarm time, now 07:00',
      'Change repeat days, now once',
      'Change snooze, now snooze 5 min',
      'Change how it stops, now hold to stop',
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

  it('label is limited to 40 characters (data-model.md Alarm.label)', async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Change label, now none' }));
    const input = screen.getByTestId('label-input');
    expect(input.props.maxLength).toBe(40);
    await fireEvent.changeText(input, 'x'.repeat(45));
    expect(latest.label).toHaveLength(40);
  });
});
