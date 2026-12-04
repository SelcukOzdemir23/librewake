/** Shapes shared with the Kotlin side. Source: specs/001-alarm-core/data-model.md. */

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface Alarm {
  id: string;
  hour: number;
  minute: number;
  /** 0–40 characters after trim; empty means no label. */
  label: string;
  /** Unique and sorted. Empty means one-time. */
  repeatDays: IsoWeekday[];
  /** null = snooze off, otherwise 1–10 minutes. */
  snoozeMinutes: number | null;
  enabled: boolean;
  /** Epoch ms, set once on create. */
  createdAt: number;
}

export type OccurrenceState = 'scheduled' | 'ringing' | 'snoozed' | 'stopped' | 'missed';

export interface Occurrence {
  alarmId: string;
  scheduledAt: number;
  state: OccurrenceState;
  snoozeUsed: boolean;
  snoozeUntil: number | null;
}

export interface RingState {
  alarmId: string;
  hour: number;
  minute: number;
  label: string;
  state: 'ringing' | 'snoozed';
  snoozeAvailable: boolean;
  snoozeMinutes: number | null;
  snoozeUntil: number | null;
}

export interface SaveResult {
  alarm: Alarm;
  nextTriggerAt: number | null;
}

export type PermissionKey = 'notifications' | 'exactAlarms' | 'fullScreen' | 'overlay';

export type PermissionStatus = Record<PermissionKey, { granted: boolean }>;

export type AlarmCoreErrorCode =
  | 'INVALID_ALARM'
  | 'NOT_FOUND'
  | 'LIMIT_REACHED'
  | 'SNOOZE_UNAVAILABLE'
  | 'STORAGE_FAILED'
  | 'SCHEDULE_FAILED';

export const MAX_ALARMS = 50;
export const MAX_LABEL_LENGTH = 40;
export const SNOOZE_MIN = 1;
export const SNOOZE_MAX = 10;
export const SNOOZE_DEFAULT = 5;

export type AlarmCoreEvents = {
  onAlarmsChanged: (event: Record<string, never>) => void;
  onRingStateChanged: (event: { ringState: RingState | null }) => void;
};
