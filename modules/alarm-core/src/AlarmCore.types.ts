/** Shapes shared with the Kotlin side. Source: specs/001-alarm-core/data-model.md. */

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

// --- 003: missions (specs/003-wake-missions/data-model.md) ---

export type MathDifficulty = 'easy' | 'medium' | 'hard';

export type Mission =
  | { type: 'none' }
  | { type: 'light' }
  | { type: 'math'; difficulty: MathDifficulty; count: number }
  | { type: 'step'; steps: number };

export type MissionType = Mission['type'];

export const MATH_COUNT_MIN = 1;
export const MATH_COUNT_MAX = 5;
export const STEPS_MIN = 10;
export const STEPS_MAX = 100;
export const STEPS_STEP = 5;
export const LIGHT_LUX = 60;
export const LIGHT_HOLD_MS = 3000;

/** Live progress of the ringing alarm's mission (data-model.md RingState.mission). */
export interface MissionProgress {
  type: Exclude<MissionType, 'none'>;
  /** count (math), steps (step) or 3000 ms (light). */
  target: number;
  /** Native progress for sensor missions; math progress lives in the ring screen. */
  progress: number;
  lux?: number | null;
  difficulty?: MathDifficulty;
  sensorAvailable: boolean;
  /** Sensor missions: missing, denied, or 60 s without progress. */
  stuck?: boolean;
  /** 005 FR-010: this ring switched to the Math fallback. */
  fallback?: boolean;
}

/** 005: what the emergency stop can do right now; 'none' for alarms without a mission. */
export type EmergencyState = 'available' | 'usedToday' | 'noPin' | 'paused' | 'none';

export type EmergencyResult = 'stopped' | 'wrong' | 'paused' | 'usedToday' | 'noPin';

export interface MissionSupport {
  light: boolean;
  step: boolean;
}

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
  /** 003: how the alarm is turned off. */
  mission: Mission;
  /** 004: null = no "Are you awake?" check, else the delay in minutes (1–10). */
  awakeCheckMinutes: number | null;
  /** 006: a bundled sound id or `own:<id>`. */
  sound: string;
  /** 006: vibrate while ringing. */
  vibrate: boolean;
}

// --- 006: sounds (specs/006-alarm-sounds/plan.md) ---

export const BUNDLED_SOUNDS = ['classic', 'rising', 'chime', 'pulse', 'bright', 'calm'] as const;
export type BundledSound = (typeof BUNDLED_SOUNDS)[number];
export const DEFAULT_SOUND: BundledSound = 'classic';
export const OWN_SOUND_PREFIX = 'own:';

export interface OwnSound {
  id: string;
  name: string;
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
  /** 002: a test alarm rides the real ring path. */
  isTest: boolean;
  /** 003: null for an alarm without a mission. */
  mission: MissionProgress | null;
  /** 005: the emergency PIN stop. */
  emergency: EmergencyState;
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
  | 'SCHEDULE_FAILED'
  | 'VOLUME_FAILED'
  | 'TEST_BLOCKED'
  | 'MISSION_REQUIRED'
  | 'INVALID_PIN'
  | 'PIN_BUSY'
  | 'SOUND_INVALID'
  | 'SOUND_TOO_BIG'
  | 'SOUND_LIMIT';

export const MAX_ALARMS = 50;
export const MAX_LABEL_LENGTH = 40;
export const SNOOZE_MIN = 1;
export const SNOOZE_MAX = 10;
export const SNOOZE_DEFAULT = 5;
export const CHECK_MIN = 1;
export const CHECK_MAX = 10;
export const CHECK_DEFAULT = 5;

// --- 002: readiness, onboarding, test alarm (specs/002-onboarding-readiness/contracts) ---

export type ReadinessKey =
  | 'notifications'
  | 'activity'
  | 'emergencyPin'
  | 'exactAlarms'
  | 'fullScreen'
  | 'battery'
  | 'autostart'
  | 'lockScreen'
  | 'overlay'
  | 'volume';

export type AutostartState = 'ok' | 'confirmed' | 'unknown' | 'failed';
export type TestState = 'none' | 'pending' | 'ringing' | 'succeeded' | 'cancelled';

export interface GrantFact {
  applies: boolean;
  granted: boolean;
}

export interface ReadinessFacts {
  notifications: GrantFact;
  /** 003 FR-018: physical activity, when an enabled alarm uses Step. */
  activity: GrantFact;
  /** 005 FR-005: a PIN, when an enabled alarm has a mission. */
  emergencyPin: GrantFact;
  exactAlarms: GrantFact;
  fullScreen: GrantFact;
  battery: GrantFact;
  overlay: GrantFact;
  autostart: { applies: boolean; family: string | null; state: AutostartState };
  /** MIUI show-on-lock-screen + background pop-ups (002 T033); applies only where readable. */
  lockScreen: GrantFact;
  volume: { level: number; max: number };
  test: { lastSuccessAt: number | null; state: TestState; at: number | null };
}

export interface TestAlarm {
  state: TestState;
  at: number | null;
  lastSuccessAt: number | null;
}

export type StepKey =
  | 'intro'
  | 'notifications'
  | 'exactAlarms'
  | 'fullScreen'
  | 'battery'
  | 'autostart'
  | 'lockScreen'
  | 'overlay'
  | 'volume'
  | 'test';

export type StepState = 'done' | 'skipped' | 'open';

export interface OnboardingProgress {
  status: 'not_started' | 'in_progress' | 'completed' | 'skipped';
  steps: Partial<Record<StepKey, StepState>>;
  updatedAt: number;
}

export type FixOpened = 'screen' | 'fallback' | 'none';

export type AlarmCoreEvents = {
  onAlarmsChanged: (event: Record<string, never>) => void;
  onRingStateChanged: (event: { ringState: RingState | null }) => void;
  onReadinessChanged: (event: Record<string, never>) => void;
};

// --- 007: wake-up history (specs/007-wake-history/spec.md FR-001) ---

export type WakeOutcome = 'mission' | 'hold' | 'emergency' | 'missed' | 'replaced';
export type WakeCheck = 'off' | 'pending' | 'confirmed' | 'unanswered';

export interface WakeRecord {
  alarmId: string;
  label: string;
  mission: MissionType;
  scheduledAt: number;
  endedAt: number;
  snoozed: boolean;
  outcome: WakeOutcome;
  check: WakeCheck;
}
