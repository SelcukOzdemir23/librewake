jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { useAlarmStore, type Alarm } from '../store';

const mockAlarm: Omit<Alarm, 'id'> = {
  hour: 7,
  minute: 30,
  label: 'Test Alarm',
  repeatDays: [0, 1, 2, 3, 4],
  missionType: 'math',
  missionConfig: { difficulty: 'medium' },
  soundUri: 'default',
  isActive: true,
};

describe('Alarm Store', () => {
  beforeEach(() => {
    useAlarmStore.setState({ alarms: [] });
  });

  it('adds an alarm', () => {
    const id = useAlarmStore.getState().addAlarm(mockAlarm);
    const state = useAlarmStore.getState();
    expect(state.alarms).toHaveLength(1);
    expect(state.alarms[0].id).toBe(id);
    expect(state.alarms[0].hour).toBe(7);
    expect(state.alarms[0].label).toBe('Test Alarm');
  });

  it('removes an alarm by id', () => {
    const id = useAlarmStore.getState().addAlarm(mockAlarm);
    expect(useAlarmStore.getState().alarms).toHaveLength(1);

    useAlarmStore.getState().removeAlarm(id);
    expect(useAlarmStore.getState().alarms).toHaveLength(0);
  });

  it('toggles an alarm active state', () => {
    const id = useAlarmStore.getState().addAlarm({ ...mockAlarm, isActive: true });
    expect(useAlarmStore.getState().alarms[0].isActive).toBe(true);

    useAlarmStore.getState().toggleAlarm(id);
    expect(useAlarmStore.getState().alarms[0].isActive).toBe(false);

    useAlarmStore.getState().toggleAlarm(id);
    expect(useAlarmStore.getState().alarms[0].isActive).toBe(true);
  });

  it('updates an alarm', () => {
    const id = useAlarmStore.getState().addAlarm(mockAlarm);
    useAlarmStore.getState().updateAlarm(id, { label: 'Updated', hour: 8 });
    const updated = useAlarmStore.getState().alarms[0];
    expect(updated.label).toBe('Updated');
    expect(updated.hour).toBe(8);
    expect(updated.minute).toBe(30); // unchanged
  });

  it('handles multiple alarms', () => {
    useAlarmStore.getState().addAlarm(mockAlarm);
    useAlarmStore.getState().addAlarm({ ...mockAlarm, hour: 8, label: 'Second' });
    useAlarmStore.getState().addAlarm({ ...mockAlarm, hour: 9, label: 'Third' });

    expect(useAlarmStore.getState().alarms).toHaveLength(3);
  });
});
