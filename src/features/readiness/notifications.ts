import { PermissionsAndroid, Platform } from 'react-native';

export type NotificationRequest = 'granted' | 'denied' | 'blocked';

/**
 * Android 13+ runtime notification permission. 'blocked' means the system will not ask
 * again (or the OS has no runtime prompt), so the caller opens notification settings.
 */
export async function requestNotifications(): Promise<NotificationRequest> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return 'blocked';
  const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
  if (await PermissionsAndroid.check(permission)) return 'granted';
  const result = await PermissionsAndroid.request(permission);
  if (result === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
  return result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ? 'blocked' : 'denied';
}

/** Used after the first alarm is saved (001 FR-025); true when granted afterwards. */
export async function requestNotificationsIfNeeded(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return true;
  return (await requestNotifications()) === 'granted';
}
