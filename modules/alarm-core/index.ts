import { requireNativeModule, type EventSubscription, NativeModule } from 'expo-modules-core';
import type {
  Alarm,
  AlarmCoreErrorCode,
  AlarmCoreEvents,
  EmergencyResult,
  FixOpened,
  MissionSupport,
  OwnSound,
  OnboardingProgress,
  PermissionKey,
  PermissionStatus,
  ReadinessFacts,
  ReadinessKey,
  RingState,
  SaveResult,
  TestAlarm,
  WakeRecord,
} from './src/AlarmCore.types';

export * from './src/AlarmCore.types';

declare class AlarmCoreNative extends NativeModule<AlarmCoreEvents> {
  getAlarms(): Promise<Alarm[]>;
  saveAlarm(alarm: Alarm): Promise<SaveResult>;
  setEnabled(id: string, enabled: boolean): Promise<{ nextTriggerAt: number | null }>;
  deleteAlarm(id: string): Promise<void>;
  getRingState(): Promise<RingState | null>;
  stopRinging(): Promise<void>;
  snooze(): Promise<{ snoozeUntil: number }>;
  getPermissions(): Promise<PermissionStatus>;
  openPermissionSettings(key: PermissionKey): Promise<void>;
  getReadiness(): Promise<ReadinessFacts>;
  openReadinessFix(key: ReadinessKey): Promise<{ opened: FixOpened }>;
  raiseAlarmVolume(): Promise<{ level: number; max: number }>;
  confirmAutostart(on: boolean): Promise<void>;
  getOnboarding(): Promise<OnboardingProgress | null>;
  saveOnboarding(progress: OnboardingProgress): Promise<void>;
  scheduleTest(): Promise<{ at: number }>;
  cancelTest(): Promise<void>;
  getTest(): Promise<TestAlarm>;
  getMissionSupport(): Promise<MissionSupport>;
  completeMission(): Promise<void>;
  reportMissionActivity(): Promise<void>;
  hasEmergencyPin(): Promise<boolean>;
  setEmergencyPin(pin: string): Promise<void>;
  emergencyStop(pin: string): Promise<{ result: EmergencyResult; pausedUntil: number | null }>;
  startMathFallback(): Promise<void>;
  listOwnSounds(): Promise<OwnSound[]>;
  importSound(uri: string, name: string): Promise<OwnSound>;
  removeSound(id: string): Promise<void>;
  previewSound(sound: string): Promise<void>;
  stopPreview(): Promise<void>;
  getHistory(): Promise<WakeRecord[]>;
  clearHistory(): Promise<void>;
}

const native = requireNativeModule<AlarmCoreNative>('AlarmCore');

const CODES: readonly AlarmCoreErrorCode[] = [
  'INVALID_ALARM',
  'NOT_FOUND',
  'LIMIT_REACHED',
  'SNOOZE_UNAVAILABLE',
  'STORAGE_FAILED',
  'SCHEDULE_FAILED',
  'VOLUME_FAILED',
  'TEST_BLOCKED',
  'MISSION_REQUIRED',
  'INVALID_PIN',
  'PIN_BUSY',
  'SOUND_INVALID',
  'SOUND_TOO_BIG',
  'SOUND_LIMIT',
];

/** Typed error for every rejection of the native module (contracts/alarm-core-module.md). */
export class AlarmCoreError extends Error {
  readonly code: AlarmCoreErrorCode | 'UNKNOWN';
  constructor(code: AlarmCoreErrorCode | 'UNKNOWN', message: string) {
    super(message);
    this.name = 'AlarmCoreError';
    this.code = code;
  }
}

function toAlarmCoreError(error: unknown): AlarmCoreError {
  if (error instanceof AlarmCoreError) return error;
  const raw = error as { code?: unknown; message?: unknown } | null;
  const code = typeof raw?.code === 'string' ? raw.code : '';
  const message = typeof raw?.message === 'string' ? raw.message : String(error);
  const known = CODES.find((c) => c === code);
  return new AlarmCoreError(known ?? 'UNKNOWN', message);
}

async function call<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    throw toAlarmCoreError(error);
  }
}

export const AlarmCore = {
  getAlarms: () => call(() => native.getAlarms()),
  saveAlarm: (alarm: Alarm) => call(() => native.saveAlarm(alarm)),
  setEnabled: (id: string, enabled: boolean) => call(() => native.setEnabled(id, enabled)),
  deleteAlarm: (id: string) => call(() => native.deleteAlarm(id)),
  getRingState: () => call(() => native.getRingState()),
  stopRinging: () => call(() => native.stopRinging()),
  snooze: () => call(() => native.snooze()),
  getPermissions: () => call(() => native.getPermissions()),
  openPermissionSettings: (key: PermissionKey) => call(() => native.openPermissionSettings(key)),
  getReadiness: () => call(() => native.getReadiness()),
  openReadinessFix: (key: ReadinessKey) => call(() => native.openReadinessFix(key)),
  raiseAlarmVolume: () => call(() => native.raiseAlarmVolume()),
  confirmAutostart: (on: boolean) => call(() => native.confirmAutostart(on)),
  getOnboarding: () => call(() => native.getOnboarding()),
  saveOnboarding: (progress: OnboardingProgress) => call(() => native.saveOnboarding(progress)),
  scheduleTest: () => call(() => native.scheduleTest()),
  cancelTest: () => call(() => native.cancelTest()),
  getTest: () => call(() => native.getTest()),
  getMissionSupport: () => call(() => native.getMissionSupport()),
  completeMission: () => call(() => native.completeMission()),
  reportMissionActivity: () => call(() => native.reportMissionActivity()),
  hasEmergencyPin: () => call(() => native.hasEmergencyPin()),
  setEmergencyPin: (pin: string) => call(() => native.setEmergencyPin(pin)),
  emergencyStop: (pin: string) => call(() => native.emergencyStop(pin)),
  startMathFallback: () => call(() => native.startMathFallback()),
  listOwnSounds: () => call(() => native.listOwnSounds()),
  importSound: (uri: string, name: string) => call(() => native.importSound(uri, name)),
  removeSound: (id: string) => call(() => native.removeSound(id)),
  previewSound: (sound: string) => call(() => native.previewSound(sound)),
  stopPreview: () => call(() => native.stopPreview()),
  getHistory: () => call(() => native.getHistory()),
  clearHistory: () => call(() => native.clearHistory()),
  addReadinessListener: (listener: () => void): EventSubscription =>
    native.addListener('onReadinessChanged', () => listener()),
  addAlarmsChangedListener: (listener: () => void): EventSubscription =>
    native.addListener('onAlarmsChanged', () => listener()),
  addRingStateListener: (listener: (state: RingState | null) => void): EventSubscription =>
    native.addListener('onRingStateChanged', (event) => listener(event.ringState)),
};
