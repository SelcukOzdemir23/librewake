import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { setSchedulerCallbacks, useAlarmStore, type Alarm } from '../store';

let RNAlarmModule: any = null;
try {
  RNAlarmModule = require('react-native-alarmageddon');
} catch {
  // Module not available
}

/**
 * JavaScript'teki getDay() (0=Pazar) ile bizim repeatDays (0=Pazartesi)
 * arasındaki farkı düzeltir.
 */
const DAY_MAP: Record<number, number> = {
  0: 6,  // JS Pazar (0) → bizim Pazar (6)
  1: 0,  // JS Pazartesi (1) → bizim Pazartesi (0)
  2: 1,  // JS Salı (2) → bizim Salı (1)
  3: 2,  // JS Çarşamba (3) → bizim Çarşamba (2)
  4: 3,  // JS Perşembe (4) → bizim Perşembe (3)
  5: 4,  // JS Cuma (5) → bizim Cuma (4)
  6: 5,  // JS Cumartesi (6) → bizim Cumartesi (5)
};

/**
 * Bir sonraki alarm zamanını hesaplar.
 */
function getNextAlarmTime(hour: number, minute: number, repeatDays: number[]): Date {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0);

  if (repeatDays.length === 0) {
    if (next <= now) {
      next.setDate(next.getDate() + 1);
    }
    return next;
  }

  const currentJsDay = now.getDay(); // 0=Pazar, 6=Cumartesi
  const currentDay = DAY_MAP[currentJsDay]; // 0=Pazartesi, 6=Pazar
  const sortedDays = [...repeatDays].sort();

  for (let offset = 0; offset <= 7; offset++) {
    const targetDay = (currentDay + offset) % 7;
    if (sortedDays.includes(targetDay)) {
      const candidate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + offset,
        hour,
        minute,
        0,
      );
      if (offset === 0 && candidate <= now) {
        continue;
      }
      return candidate;
    }
  }

  next.setDate(next.getDate() + 1);
  return next;
}

async function scheduleAlarmNative(alarm: Alarm): Promise<void> {
  if (!RNAlarmModule || Platform.OS !== 'android') return;

  const alarmTime = getNextAlarmTime(alarm.hour, alarm.minute, alarm.repeatDays);

  try {
    await RNAlarmModule.scheduleAlarm({
      id: alarm.id,
      datetimeISO: alarmTime.toISOString(),
      title: alarm.label || 'LibreWake Alarm',
      body: `${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}`,
      snoozeEnabled: true,
      snoozeInterval: 5,
    });
  } catch (error) {
    console.warn('Failed to schedule alarm:', error);
  }
}

async function cancelAlarmNative(alarmId: string): Promise<void> {
  if (!RNAlarmModule || Platform.OS !== 'android') return;
  try {
    await RNAlarmModule.cancelAlarm(alarmId);
  } catch (error) {
    console.warn('Failed to cancel alarm:', error);
  }
}

export async function rescheduleAllAlarms(): Promise<void> {
  if (!RNAlarmModule || Platform.OS !== 'android') return;

  const alarms = useAlarmStore.getState().alarms;
  const activeAlarms = alarms.filter((a) => a.isActive);

  for (const alarm of activeAlarms) {
    await scheduleAlarmNative(alarm);
  }
}

export function useAlarmScheduler() {
  const router = useRouter();

  /**
   * Store callback'lerini bağla.
   */
  useEffect(() => {
    setSchedulerCallbacks(scheduleAlarmNative, cancelAlarmNative);

    return () => {
      setSchedulerCallbacks(null, null);
    };
  }, []);

  /**
   * Alarm state change listener — alarm çaldığında ring screen'e yönlendir.
   */
  useEffect(() => {
    if (!RNAlarmModule || Platform.OS !== 'android') return;

    let subscription: { remove: () => void } | null = null;

    try {
      const stateChangeHandler = RNAlarmModule.onAlarmStateChange((alarmId: string | null) => {
        if (alarmId) {
          router.push(`/ring?alarmId=${alarmId}`);
        }
      });

      if (stateChangeHandler && typeof stateChangeHandler.remove === 'function') {
        subscription = stateChangeHandler;
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('Alarm state listener failed:', error);
    }

    return () => {
      if (subscription?.remove) {
        subscription.remove();
      }
    };
  }, [router]);
}

export { getNextAlarmTime, scheduleAlarmNative, cancelAlarmNative };
