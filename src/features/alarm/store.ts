import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MissionConfig } from '@/src/features/missions/engine';

export type MissionType = 'none' | 'math' | 'step';
const MISSION_TYPES: readonly MissionType[] = ['none', 'math', 'step'];

export interface Alarm {
  id: string;
  hour: number;
  minute: number;
  label: string;
  repeatDays: number[];
  missionType: MissionType;
  missionConfig: MissionConfig;
  soundUri: string;
  isActive: boolean;
}

interface AlarmState {
  alarms: Alarm[];
  addAlarm: (alarm: Omit<Alarm, 'id'>) => string;
  updateAlarm: (id: string, updates: Partial<Alarm>) => void;
  removeAlarm: (id: string) => void;
  toggleAlarm: (id: string) => void;
}

/* ── Scheduling callback ───────────────────────────────
 * useAlarmScheduler hook'u tarafından set edilir.
 * Store action'ları tetiklendiğinde native scheduling
 * bu callback üzerinden yapılır.
 */
let _onSchedule: ((alarm: Alarm) => void) | null = null;
let _onCancel: ((alarmId: string) => void) | null = null;

/**
 * Scheduling callback'lerini dışarıdan set etmek için setter.
 * useAlarmScheduler hook'u tarafından çağrılır.
 */
export function setSchedulerCallbacks(
  onSchedule: ((alarm: Alarm) => void) | null,
  onCancel: ((alarmId: string) => void) | null,
): void {
  _onSchedule = onSchedule;
  _onCancel = onCancel;
}

function scheduleAlarm(alarm: Alarm): void {
  if (_onSchedule && alarm.isActive) {
    _onSchedule(alarm);
  }
}

function cancelAlarm(id: string): void {
  if (_onCancel) {
    _onCancel(id);
  }
}

export const useAlarmStore = create<AlarmState>()(
  persist(
    (set, get) => ({
      alarms: [],

      addAlarm: (alarm) => {
        const id = Date.now().toString();
        const newAlarm = { ...alarm, id };
        set((state) => ({
          alarms: [...state.alarms, newAlarm],
        }));
        scheduleAlarm(newAlarm);
        return id;
      },

      updateAlarm: (id, updates) =>
        set((state) => {
          const updated = state.alarms.map((a) =>
            a.id === id ? { ...a, ...updates } : a,
          );
          const alarm = updated.find((a) => a.id === id);
          if (alarm) {
            cancelAlarm(id);
            scheduleAlarm(alarm);
          }
          return { alarms: updated };
        }),

      removeAlarm: (id) =>
        set((state) => {
          cancelAlarm(id);
          return {
            alarms: state.alarms.filter((a) => a.id !== id),
          };
        }),

      toggleAlarm: (id) =>
        set((state) => {
          const updated = state.alarms.map((a) =>
            a.id === id ? { ...a, isActive: !a.isActive } : a,
          );
          const alarm = updated.find((a) => a.id === id);
          if (alarm) {
            if (alarm.isActive) {
              scheduleAlarm(alarm);
            } else {
              cancelAlarm(id);
            }
          }
          return { alarms: updated };
        }),
    }),
    {
      name: 'librewake-alarms',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => {
        return (state, error) => {
          if (error) {
            console.warn('Alarm store rehydration failed:', error);
          }
        };
      },
      merge: (persisted: unknown, current: AlarmState): AlarmState => {
        const p = persisted as { alarms?: Partial<Alarm>[] } | undefined;
        const alarms = (p?.alarms ?? []).map((a) => ({
          id: a.id ?? '',
          hour: a.hour ?? 7,
          minute: a.minute ?? 0,
          label: a.label ?? '',
          repeatDays: a.repeatDays ?? [],
          missionType: MISSION_TYPES.includes(a.missionType as MissionType)
            ? (a.missionType as MissionType)
            : ('none' as const),
          missionConfig: a.missionConfig ?? { difficulty: 'medium' },
          soundUri: a.soundUri ?? 'default',
          isActive: a.isActive ?? true,
        }));
        return { ...current, alarms };
      },
    },
  ),
);

/* ── Yardımcı fonksiyonlar ───────────────────────────── */
const DAY_LABELS = ['P', 'P', 'Ç', 'Ç', 'P', 'C', 'C'];
const DAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

export function formatRepeatDays(days: number[]): string {
  if (days.length === 7) return 'Her gün';
  if (days.length === 5 && days.every((d) => d >= 0 && d <= 4)) return 'Hafta içi';
  if (days.length === 2 && days.includes(5) && days.includes(6)) return 'Hafta sonu';
  if (days.length === 0) return 'Bir kere';
  return days.map((d) => DAY_LABELS[d]).join(' ');
}

export function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export { DAY_LABELS, DAY_NAMES };
