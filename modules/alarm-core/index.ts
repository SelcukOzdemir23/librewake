import { requireNativeModule, type EventSubscription, NativeModule } from 'expo-modules-core';
import type {
  Alarm,
  AlarmCoreErrorCode,
  AlarmCoreEvents,
  PermissionKey,
  PermissionStatus,
  RingState,
  SaveResult,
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
}

const native = requireNativeModule<AlarmCoreNative>('AlarmCore');

const CODES: readonly AlarmCoreErrorCode[] = [
  'INVALID_ALARM',
  'NOT_FOUND',
  'LIMIT_REACHED',
  'SNOOZE_UNAVAILABLE',
  'STORAGE_FAILED',
  'SCHEDULE_FAILED',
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
  openPermissionSettings: (key: PermissionKey) =>
    call(() => native.openPermissionSettings(key)),
  addAlarmsChangedListener: (listener: () => void): EventSubscription =>
    native.addListener('onAlarmsChanged', () => listener()),
  addRingStateListener: (listener: (state: RingState | null) => void): EventSubscription =>
    native.addListener('onRingStateChanged', (event) => listener(event.ringState)),
};
