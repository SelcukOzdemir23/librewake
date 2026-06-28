import { Platform, Linking, Alert } from 'react-native';

/**
 * Android 14+ için SCHEDULE_EXACT_ALARM izin yönetimi.
 */

/**
 * SCHEDULE_EXACT_ALARM iznini kontrol eder ve gerekirse ister.
 * @returns true ise izin verilmiş veya istenmiş, false ise reddedilmiş.
 */
export async function ensureExactAlarmPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;

  try {
    const RNAlarmModule = require('react-native-alarmageddon');
    return await RNAlarmModule.ensurePermissions();
  } catch {
    return false;
  }
}

/**
 * Kullanıcıyı uygulama ayarları sayfasına yönlendirir.
 */
export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // ignore
  }
}

/**
 * İzin verilmediğinde gösterilecek bilgilendirici dialog.
 */
export function showPermissionInfo(onGoToSettings: () => void, onDismiss: () => void): void {
  Alert.alert(
    'Alarm İzni Gerekli',
    'Alarmın tam saatinde çalabilmesi için "Tam Zamanlı Alarm" iznini vermeniz gerekiyor.\n\n' +
      'Bu izin olmadan alarmlar gecikmeli çalabilir veya hiç çalmayabilir.',
    [
      { text: 'Vazgeç', style: 'cancel', onPress: onDismiss },
      { text: 'Ayarlara Git', onPress: onGoToSettings },
    ],
  );
}

/**
 * Alarm izni yoksa gösterilecek uyarı metni.
 */
export const PERMISSION_WARNING =
  'Alarmın tam saatinde çalması için "Tam Zamanlı Alarm" iznini vermeniz önerilir.';
