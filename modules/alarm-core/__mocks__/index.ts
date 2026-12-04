/**
 * In-memory fake of the alarm-core native module, used by every Jest test (jest.setup.ts).
 * It follows contracts/alarm-core-module.md closely enough for store and UI tests, and
 * exposes `__fake` helpers to drive ring and permission state.
 */
import type {
  Alarm,
  AlarmCoreErrorCode,
  PermissionKey,
  PermissionStatus,
  RingState,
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

const state = {
  alarms: new Map<string, Alarm>(),
  ring: null as RingState | null,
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
  stopRinging: jest.fn(async () => setRing(null)),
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
  emitAlarmsChanged(): void {
    state.alarmListeners.forEach((l) => l());
  },
};
