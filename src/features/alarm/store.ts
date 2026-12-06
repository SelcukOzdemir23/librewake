import { create } from 'zustand';
import { AlarmCore, SNOOZE_DEFAULT, type Alarm, type SaveResult } from '@/modules/alarm-core';

/**
 * In-memory cache over the native alarm core (research R2). Nothing is persisted here:
 * the native side is the single source of truth and pushes changes via events.
 */
interface AlarmStoreState {
  alarms: Alarm[];
  loaded: boolean;
  load: () => Promise<void>;
  /** Rejects with AlarmCoreError; state is only updated on success. */
  save: (alarm: Alarm) => Promise<SaveResult>;
  setEnabled: (id: string, enabled: boolean) => Promise<number | null>;
  remove: (id: string) => Promise<void>;
  /** Keeps the cache in sync with native-side changes. Returns an unsubscribe function. */
  subscribe: () => () => void;
}

export const useAlarmStore = create<AlarmStoreState>((set, get) => ({
  alarms: [],
  loaded: false,

  load: async () => {
    const alarms = await AlarmCore.getAlarms();
    set({ alarms, loaded: true });
  },

  save: async (alarm) => {
    const result = await AlarmCore.saveAlarm(alarm);
    await get().load();
    return result;
  },

  setEnabled: async (id, enabled) => {
    const { nextTriggerAt } = await AlarmCore.setEnabled(id, enabled);
    set({ alarms: get().alarms.map((a) => (a.id === id ? { ...a, enabled } : a)) });
    return nextTriggerAt;
  },

  remove: async (id) => {
    await AlarmCore.deleteAlarm(id);
    set({ alarms: get().alarms.filter((a) => a.id !== id) });
  },

  subscribe: () => {
    const sub = AlarmCore.addAlarmsChangedListener(() => {
      get()
        .load()
        .catch(() => {
          // The next foreground refresh retries; the UI keeps the last known list.
        });
    });
    return () => sub.remove();
  },
}));

/** RFC 4122 v4 id. Local identifiers only, so Math.random is sufficient. */
function uuidV4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Defaults for a new alarm: one-time, snooze 5 min, enabled (spec FR-001). */
export function createAlarmDraft(
  hour: number,
  minute: number,
  now: () => number = Date.now,
): Alarm {
  return {
    id: uuidV4(),
    hour,
    minute,
    label: '',
    repeatDays: [],
    snoozeMinutes: SNOOZE_DEFAULT,
    enabled: true,
    createdAt: now(),
    mission: { type: 'none' },
    awakeCheckMinutes: null,
    sound: 'classic',
    vibrate: true,
  };
}
