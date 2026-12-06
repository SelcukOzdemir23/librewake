/**
 * In-memory fake of the alarm-core native module, used by every Jest test (jest.setup.ts).
 * It follows contracts/alarm-core-module.md closely enough for store and UI tests, and
 * exposes `__fake` helpers to drive ring and permission state.
 */
import type {
  Alarm,
  AlarmCoreErrorCode,
  EmergencyResult,
  MissionSupport,
  OwnSound,
  OnboardingProgress,
  PermissionKey,
  PermissionStatus,
  ReadinessFacts,
  ReadinessKey,
  RingState,
  TestAlarm,
  WakeRecord,
} from '../src/AlarmCore.types';
import { MAX_ALARMS } from '../src/AlarmCore.types';
import { nextOccurrence } from '../../../src/features/alarm/nextOccurrence';

export * from '../src/AlarmCore.types';

export class AlarmCoreError extends Error {
  readonly code: AlarmCoreErrorCode | 'UNKNOWN';
  constructor(code: AlarmCoreErrorCode | 'UNKNOWN', message: string) {
    super(message);
    this.name = 'AlarmCoreError';
    this.code = code;
  }
}

type Listener<T> = (value: T) => void;

const allGranted = (): PermissionStatus => ({
  notifications: { granted: true },
  exactAlarms: { granted: true },
  fullScreen: { granted: true },
  overlay: { granted: true },
});

const readyFacts = (): ReadinessFacts => ({
  notifications: { applies: true, granted: true },
  activity: { applies: false, granted: true },
  emergencyPin: { applies: false, granted: true },
  exactAlarms: { applies: false, granted: true },
  fullScreen: { applies: false, granted: true },
  battery: { applies: true, granted: true },
  overlay: { applies: true, granted: true },
  autostart: { applies: false, family: null, state: 'unknown' },
  lockScreen: { applies: false, granted: true },
  volume: { level: 7, max: 7 },
  test: { lastSuccessAt: null, state: 'none', at: null },
});

const state = {
  readiness: readyFacts(),
  onboarding: null as OnboardingProgress | null,
  test: { state: 'none', at: null, lastSuccessAt: null } as TestAlarm,
  fixOpened: 'screen' as 'screen' | 'fallback' | 'none',
  readinessListeners: new Set<Listener<void>>(),
  alarms: new Map<string, Alarm>(),
  ring: null as RingState | null,
  missionSupport: { light: true, step: true } as MissionSupport,
  pin: null as string | null,
  ownSounds: [] as OwnSound[],
  history: [] as WakeRecord[],
  emergencyUsed: false,
  permissions: allGranted(),
  failNext: null as AlarmCoreErrorCode | null,
  now: () => new Date(),
  alarmListeners: new Set<Listener<void>>(),
  ringListeners: new Set<Listener<RingState | null>>(),
};

function sorted(): Alarm[] {
  return [...state.alarms.values()].sort(
    (a, b) => a.hour - b.hour || a.minute - b.minute || a.createdAt - b.createdAt,
  );
}

function maybeFail(): void {
  if (state.failNext) {
    const code = state.failNext;
    state.failNext = null;
    throw new AlarmCoreError(code, `fake failure: ${code}`);
  }
}

function nextTrigger(alarm: Alarm): number | null {
  return alarm.enabled ? nextOccurrence(alarm, state.now()).getTime() : null;
}

function setRing(next: RingState | null): void {
  state.ring = next;
  state.ringListeners.forEach((l) => l(next));
}

export const AlarmCore = {
  getAlarms: jest.fn(async () => sorted()),
  saveAlarm: jest.fn(async (alarm: Alarm) => {
    maybeFail();
    if (!state.alarms.has(alarm.id) && state.alarms.size >= MAX_ALARMS) {
      throw new AlarmCoreError('LIMIT_REACHED', 'limit');
    }
    state.alarms.set(alarm.id, { ...alarm });
    return { alarm: { ...alarm }, nextTriggerAt: nextTrigger(alarm) };
  }),
  setEnabled: jest.fn(async (id: string, enabled: boolean) => {
    maybeFail();
    const alarm = state.alarms.get(id);
    if (!alarm) throw new AlarmCoreError('NOT_FOUND', id);
    const updated = { ...alarm, enabled };
    state.alarms.set(id, updated);
    return { nextTriggerAt: nextTrigger(updated) };
  }),
  deleteAlarm: jest.fn(async (id: string) => {
    maybeFail();
    if (!state.alarms.delete(id)) throw new AlarmCoreError('NOT_FOUND', id);
  }),
  getRingState: jest.fn(async () => state.ring),
  stopRinging: jest.fn(async () => {
    const ring = state.ring;
    if (ring?.mission) {
      throw new AlarmCoreError('MISSION_REQUIRED', 'finish the mission');
    }
    setRing(null);
  }),
  getMissionSupport: jest.fn(async () => ({ ...state.missionSupport })),
  getHistory: jest.fn(async () => state.history.map((r) => ({ ...r }))),
  clearHistory: jest.fn(async () => {
    state.history = [];
  }),
  listOwnSounds: jest.fn(async () => state.ownSounds.map((s) => ({ ...s }))),
  importSound: jest.fn(async (_uri: string, name: string) => {
    maybeFail();
    if (state.ownSounds.length >= 10) throw new AlarmCoreError('SOUND_LIMIT', 'limit');
    const sound = { id: `own${state.ownSounds.length + 1}`, name: name.replace(/\.[^.]+$/, '') };
    state.ownSounds.push(sound);
    return { ...sound };
  }),
  removeSound: jest.fn(async (id: string) => {
    state.ownSounds = state.ownSounds.filter((s) => s.id !== id);
    state.alarms.forEach((a, key) => {
      if (a.sound === `own:${id}`) state.alarms.set(key, { ...a, sound: 'classic' });
    });
  }),
  previewSound: jest.fn(async (_sound: string) => undefined),
  stopPreview: jest.fn(async () => undefined),
  hasEmergencyPin: jest.fn(async () => state.pin != null),
  setEmergencyPin: jest.fn(async (pin: string) => {
    if (!/^[0-9]{4}$/.test(pin)) throw new AlarmCoreError('INVALID_PIN', 'pin');
    if (state.ring) throw new AlarmCoreError('PIN_BUSY', 'ringing');
    state.pin = pin;
  }),
  emergencyStop: jest.fn(
    async (pin: string): Promise<{ result: EmergencyResult; pausedUntil: number | null }> => {
      if (state.pin == null) return { result: 'noPin', pausedUntil: null };
      if (state.emergencyUsed) return { result: 'usedToday', pausedUntil: null };
      if (pin !== state.pin) return { result: 'wrong', pausedUntil: null };
      state.emergencyUsed = true;
      setRing(null);
      return { result: 'stopped', pausedUntil: null };
    },
  ),
  startMathFallback: jest.fn(async () => {
    const ring = state.ring;
    if (!ring?.mission) return;
    setRing({
      ...ring,
      mission: {
        type: 'math',
        target: 3,
        progress: 0,
        difficulty: 'medium',
        sensorAvailable: true,
        fallback: true,
      },
    });
  }),
  completeMission: jest.fn(async () => {
    if (state.ring?.mission?.type !== 'math') {
      throw new AlarmCoreError('MISSION_REQUIRED', 'no math mission');
    }
    setRing(null);
  }),
  reportMissionActivity: jest.fn(async () => undefined),
  snooze: jest.fn(async () => {
    const ring = state.ring;
    if (!ring || !ring.snoozeAvailable || ring.snoozeMinutes == null) {
      throw new AlarmCoreError('SNOOZE_UNAVAILABLE', 'snooze');
    }
    const snoozeUntil = state.now().getTime() + ring.snoozeMinutes * 60_000;
    setRing(null);
    return { snoozeUntil };
  }),
  getPermissions: jest.fn(async () => ({ ...state.permissions })),
  openPermissionSettings: jest.fn(async (_key: PermissionKey) => undefined),
  getReadiness: jest.fn(async () => structuredClone(state.readiness)),
  openReadinessFix: jest.fn(async (_key: ReadinessKey) => ({ opened: state.fixOpened })),
  raiseAlarmVolume: jest.fn(async () => {
    maybeFail();
    const max = state.readiness.volume.max;
    state.readiness.volume.level = Math.ceil(max * 0.7);
    return { level: state.readiness.volume.level, max };
  }),
  confirmAutostart: jest.fn(async (on: boolean) => {
    if (on && state.readiness.autostart.state === 'unknown')
      state.readiness.autostart.state = 'confirmed';
  }),
  getOnboarding: jest.fn(async () => (state.onboarding ? structuredClone(state.onboarding) : null)),
  saveOnboarding: jest.fn(async (progress: OnboardingProgress) => {
    state.onboarding = structuredClone(progress);
  }),
  scheduleTest: jest.fn(async () => {
    maybeFail();
    const at = state.now().getTime() + 60_000;
    state.test = { ...state.test, state: 'pending', at };
    return { at };
  }),
  cancelTest: jest.fn(async () => {
    state.test = { ...state.test, state: 'cancelled', at: null };
  }),
  getTest: jest.fn(async () => ({ ...state.test })),
  addReadinessListener: jest.fn((listener: () => void) => {
    state.readinessListeners.add(listener);
    return { remove: () => state.readinessListeners.delete(listener) };
  }),
  addAlarmsChangedListener: jest.fn((listener: () => void) => {
    state.alarmListeners.add(listener);
    return { remove: () => state.alarmListeners.delete(listener) };
  }),
  addRingStateListener: jest.fn((listener: Listener<RingState | null>) => {
    state.ringListeners.add(listener);
    return { remove: () => state.ringListeners.delete(listener) };
  }),
};

/** Test-only controls. */
export const __fake = {
  reset(): void {
    state.alarms.clear();
    state.ring = null;
    state.permissions = allGranted();
    state.failNext = null;
    state.now = () => new Date();
    state.alarmListeners.clear();
    state.ringListeners.clear();
    state.readiness = readyFacts();
    state.onboarding = null;
    state.test = { state: 'none', at: null, lastSuccessAt: null };
    state.fixOpened = 'screen';
    state.readinessListeners.clear();
    state.missionSupport = { light: true, step: true };
    state.pin = null;
    state.emergencyUsed = false;
    state.ownSounds = [];
    state.history = [];
    Object.values(AlarmCore).forEach((fn) => fn.mockClear());
  },
  setNow(now: () => Date): void {
    state.now = now;
  },
  seed(alarms: Alarm[]): void {
    alarms.forEach((a) => state.alarms.set(a.id, { ...a }));
  },
  failNext(code: AlarmCoreErrorCode): void {
    state.failNext = code;
  },
  setPermissions(partial: Partial<PermissionStatus>): void {
    state.permissions = { ...state.permissions, ...partial };
  },
  ring(ring: RingState | null): void {
    setRing(ring);
  },
  setReadiness(update: (facts: ReadinessFacts) => void): void {
    update(state.readiness);
  },
  setHistory(records: WakeRecord[]): void {
    state.history = records.map((r) => ({ ...r }));
  },
  setOwnSounds(sounds: OwnSound[]): void {
    state.ownSounds = sounds.map((s) => ({ ...s }));
  },
  setPin(pin: string | null): void {
    state.pin = pin;
  },
  setEmergencyUsed(used: boolean): void {
    state.emergencyUsed = used;
  },
  setMissionSupport(support: MissionSupport): void {
    state.missionSupport = support;
  },
  setOnboarding(progress: OnboardingProgress | null): void {
    state.onboarding = progress;
  },
  setFixOpened(opened: 'screen' | 'fallback' | 'none'): void {
    state.fixOpened = opened;
  },
  emitReadinessChanged(): void {
    state.readinessListeners.forEach((l) => l());
  },
  emitAlarmsChanged(): void {
    state.alarmListeners.forEach((l) => l());
  },
};
