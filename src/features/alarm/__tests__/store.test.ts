import { act } from '@testing-library/react-native';
import { AlarmCore, AlarmCoreError, type Alarm } from '@/modules/alarm-core';
import { fakeAlarmCore as __fake } from '@/src/test/fakeAlarmCore';
import { createAlarmDraft, useAlarmStore } from '../store';

const base: Alarm = {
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

beforeEach(() => {
  __fake.reset();
  useAlarmStore.setState({ alarms: [], loaded: false });
});

describe('alarm store', () => {
  it('loads alarms from the native core', async () => {
    __fake.seed([base, { ...base, id: 'a0', hour: 6, createdAt: 2 }]);
    await useAlarmStore.getState().load();
    expect(useAlarmStore.getState().alarms.map((a) => a.id)).toEqual(['a0', 'a1']);
    expect(useAlarmStore.getState().loaded).toBe(true);
  });

  it('saves a new alarm and returns the next trigger', async () => {
    const draft = createAlarmDraft(7, 30, () => 1000);
    const result = await useAlarmStore.getState().save(draft);
    expect(result.nextTriggerAt).toEqual(expect.any(Number));
    expect(useAlarmStore.getState().alarms).toHaveLength(1);
    expect(AlarmCore.saveAlarm).toHaveBeenCalledWith(draft);
  });

  it('new drafts default to one-time, snooze 5 minutes, enabled', () => {
    const draft = createAlarmDraft(6, 45, () => 42);
    expect(draft).toMatchObject({
      hour: 6,
      minute: 45,
      label: '',
      repeatDays: [],
      snoozeMinutes: 5,
      enabled: true,
      createdAt: 42,
      mission: { type: 'none' },
      awakeCheckMinutes: null,
      sound: 'classic',
      vibrate: true,
    });
    expect(draft.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(createAlarmDraft(6, 45).id).not.toBe(draft.id);
  });

  it('toggles and deletes', async () => {
    __fake.seed([base]);
    await useAlarmStore.getState().load();
    await useAlarmStore.getState().setEnabled('a1', false);
    expect(useAlarmStore.getState().alarms[0].enabled).toBe(false);
    await useAlarmStore.getState().remove('a1');
    expect(useAlarmStore.getState().alarms).toEqual([]);
  });

  it('surfaces native errors to the caller and keeps state', async () => {
    __fake.seed([base]);
    await useAlarmStore.getState().load();
    __fake.failNext('STORAGE_FAILED');
    await expect(useAlarmStore.getState().save({ ...base, hour: 9 })).rejects.toBeInstanceOf(
      AlarmCoreError,
    );
    expect(useAlarmStore.getState().alarms[0].hour).toBe(7);
  });

  it('refreshes when the native side changes alarms', async () => {
    const unsubscribe = useAlarmStore.getState().subscribe();
    __fake.seed([base]);
    await act(async () => {
      __fake.emitAlarmsChanged();
    });
    expect(useAlarmStore.getState().alarms).toHaveLength(1);
    unsubscribe();
  });
});
