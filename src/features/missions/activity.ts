import { PermissionsAndroid, Platform } from 'react-native';

export type ActivityRequest = 'granted' | 'denied' | 'blocked';

/**
 * 003 FR-006: the physical-activity permission the step counter needs (API 29+).
 * 'blocked' means Android will not ask again; the caller opens the app's settings.
 */
export async function requestActivity(): Promise<ActivityRequest> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 29) return 'granted';
  const permission = PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION;
  if (await PermissionsAndroid.check(permission)) return 'granted';
  const result = await PermissionsAndroid.request(permission);
  if (result === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
  return result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ? 'blocked' : 'denied';
}

export async function hasActivity(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 29) return true;
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION);
}
