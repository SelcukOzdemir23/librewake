import { useEffect } from 'react';
import { Platform, AppState, type AppStateStatus } from 'react-native';
import { rescheduleAllAlarms } from '@/src/features/alarm/hooks/useAlarmScheduler';

/**
 * Cihaz yeniden başladığında tüm aktif alarmların yeniden zamanlanmasını sağlar.
 * AppState değişikliklerini dinleyerek boot sonrası alarmları yeniden planlar.
 */
export function useBootRescheduler(): void {
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        rescheduleAllAlarms().catch(() => {});
      }
    });

    // İlk açılışta da çalıştır
    rescheduleAllAlarms().catch(() => {});

    return () => {
      subscription.remove();
    };
  }, []);
}
