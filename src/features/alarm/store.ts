import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type MissionType = 'none' | 'math' | 'photo' | 'step';

export interface Alarm {
  id: string;
  hour: number;
  minute: number;
  label: string;
  repeatDays: number[];
  missionType: MissionType;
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

export const useAlarmStore = create<AlarmState>()(
  persist(
    (set) => ({
      alarms: [],

      addAlarm: (alarm) => {
        const id = Date.now().toString();
        set((state) => ({
          alarms: [...state.alarms, { ...alarm, id }],
        }));
        return id;
      },

      updateAlarm: (id, updates) =>
        set((state) => ({
          alarms: state.alarms.map((a) =>
            a.id === id ? { ...a, ...updates } : a,
          ),
        })),

      removeAlarm: (id) =>
        set((state) => ({
          alarms: state.alarms.filter((a) => a.id !== id),
        })),

      toggleAlarm: (id) =>
        set((state) => ({
          alarms: state.alarms.map((a) =>
            a.id === id ? { ...a, isActive: !a.isActive } : a,
          ),
        })),
    }),
    {
      name: 'librewake-alarms',
      storage: createJSONStorage(() => AsyncStorage),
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
