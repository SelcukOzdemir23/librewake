import { useCallback, useEffect, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { AlarmCore, type PermissionKey, type PermissionStatus } from '@/modules/alarm-core';

/** Most blocking first: no notification means no ring screen at all. */
const PRIORITY: PermissionKey[] = ['notifications', 'exactAlarms', 'fullScreen', 'overlay'];

export function missingPermissions(status: PermissionStatus | null): PermissionKey[] {
  if (!status) return [];
  return PRIORITY.filter((key) => !status[key].granted);
}

/** Ringing permissions, re-checked on mount and on every return to the foreground (FR-026). */
export function usePermissions() {
  const [status, setStatus] = useState<PermissionStatus | null>(null);

  const refresh = useCallback(async () => {
    try {
      setStatus(await AlarmCore.getPermissions());
    } catch {
      // Unknown status shows no notice; the next foreground retries.
    }
  }, []);

  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  return { status, missing: missingPermissions(status), refresh };
}

/**
 * Asks for the Android 13+ notification permission the first time an alarm is saved,
 * since the ring screen depends on it (FR-025). Returns whether it is granted afterwards.
 */
export async function requestNotificationsIfNeeded(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return true;
  const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
  if (await PermissionsAndroid.check(permission)) return true;
  const result = await PermissionsAndroid.request(permission);
  return result === PermissionsAndroid.RESULTS.GRANTED;
}
