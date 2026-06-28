import { create } from 'zustand';

export interface Alarm {
  id: string;
  hour: number;
  minute: number;
  label: string;
  repeatDays: number[];
  missionType: 'none' | 'math' | 'photo' | 'step';
  soundUri: string;
  isActive: boolean;
}

interface AlarmState {
  alarms: Alarm[];
  addAlarm: (alarm: Omit<Alarm, 'id'>) => void;
  updateAlarm: (id: string, updates: Partial<Alarm>) => void;
  removeAlarm: (id: string) => void;
  toggleAlarm: (id: string) => void;
}

export const useAlarmStore = create<AlarmState>((set) => ({
  alarms: [],

  addAlarm: (alarm) =>
    set((state) => ({
      alarms: [...state.alarms, { ...alarm, id: Date.now().toString() }],
    })),

  updateAlarm: (id, updates) =>
    set((state) => ({
      alarms: state.alarms.map((a) =>
        a.id === id ? { ...a, ...updates } : a
      ),
    })),

  removeAlarm: (id) =>
    set((state) => ({
      alarms: state.alarms.filter((a) => a.id !== id),
    })),

  toggleAlarm: (id) =>
    set((state) => ({
      alarms: state.alarms.map((a) =>
        a.id === id ? { ...a, isActive: !a.isActive } : a
      ),
    })),
}));
