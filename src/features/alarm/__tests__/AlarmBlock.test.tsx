import { StyleSheet } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { AlarmCore, type Alarm } from '@/modules/alarm-core';
import { fakeAlarmCore } from '@/src/test/fakeAlarmCore';
import { renderWithProviders } from '@/src/test/render';
import { AlarmBlock } from '../components/AlarmBlock';
import { useAlarmStore } from '../store';
import Home from '@/app/(tabs)/index';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
}));

const alarm: Alarm = {
  id: 'a1',
  hour: 7,
  minute: 0,
  label: 'Gym',
  repeatDays: [1, 2, 3, 4, 5],
  snoozeMinutes: 5,
  enabled: true,
  createdAt: 1,
  mission: { type: 'none' },
  awakeCheckMinutes: null,
  sound: 'classic',
  vibrate: true,
};

function borderStyleOf(testID: string): string | undefined {
  // The bordered container is the parent of the pressable main area.
  const node = screen.getByTestId(testID).parent;
  return StyleSheet.flatten(node?.props.style)?.borderStyle;
}

describe('AlarmBlock', () => {
  it('shows time, repeat pattern in words and label; toggle calls back', async () => {
    const onToggle = jest.fn();
    await renderWithProviders(
      <AlarmBlock
        alarm={alarm}
        snoozedUntil={null}
        onToggle={onToggle}
        onEdit={jest.fn()}
        onDelete={jest.fn()}
        onRequestDelete={jest.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: '07:00, on weekdays. Gym' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('switch', { name: 'Alarm at 07:00' }));
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('disabled alarms use the dashed style, enabled ones do not (FR-019)', async () => {
    await renderWithProviders(
      <>
        <AlarmBlock
          alarm={alarm}
          snoozedUntil={null}
          onToggle={jest.fn()}
          onEdit={jest.fn()}
          onDelete={jest.fn()}
          onRequestDelete={jest.fn()}
        />
        <AlarmBlock
          alarm={{ ...alarm, id: 'off', enabled: false }}
          snoozedUntil={null}
          onToggle={jest.fn()}
          onEdit={jest.fn()}
          onDelete={jest.fn()}
          onRequestDelete={jest.fn()}
        />
      </>,
    );
    expect(borderStyleOf('alarm-off')).toBe('dashed');
    expect(borderStyleOf('alarm-a1')).not.toBe('dashed');
  });
});

describe('Swipe delete action', () => {
  it('the revealed delete button deletes right away', async () => {
    const onDelete = jest.fn();
    await renderWithProviders(
      <AlarmBlock
        alarm={alarm}
        snoozedUntil={null}
        onToggle={jest.fn()}
        onEdit={jest.fn()}
        onDelete={onDelete}
        onRequestDelete={jest.fn()}
      />,
    );
    await fireEvent.press(screen.getByTestId('delete-a1', { includeHiddenElements: true }));
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});

describe('Home delete flow', () => {
  beforeEach(async () => {
    fakeAlarmCore.reset();
    fakeAlarmCore.seed([alarm]);
    await useAlarmStore.getState().load();
  });

  it('asks for confirmation before deleting', async () => {
    await renderWithProviders(<Home />);
    await fireEvent(
      screen.getByRole('button', { name: '07:00, on weekdays. Gym' }),
      'accessibilityAction',
      { nativeEvent: { actionName: 'delete' } },
    );
    expect(AlarmCore.deleteAlarm).not.toHaveBeenCalled();
    await fireEvent.press(await screen.findByTestId('confirm-delete'));
    expect(AlarmCore.deleteAlarm).toHaveBeenCalledWith('a1');
  });

  it('keeping it does not delete', async () => {
    await renderWithProviders(<Home />);
    await fireEvent(
      screen.getByRole('button', { name: '07:00, on weekdays. Gym' }),
      'accessibilityAction',
      { nativeEvent: { actionName: 'delete' } },
    );
    await fireEvent.press(await screen.findByRole('button', { name: 'Keep it' }));
    expect(AlarmCore.deleteAlarm).not.toHaveBeenCalled();
  });
});
