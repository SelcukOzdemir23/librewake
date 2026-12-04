# Contract: alarm-core additions for 002

These extend [001's module contract](../../001-alarm-core/contracts/alarm-core-module.md).
Errors use the same `AlarmCoreError` codes.

## Functions

| Function | Input | Result | Notes |
|---|---|---|---|
| `getReadiness()` | none | `ReadinessFacts` | Raw facts ([data-model](../data-model.md) Readiness). Never throws for a missing permission; reports it as missing. |
| `openReadinessFix(key)` | `ReadinessKey` | `{ opened: 'screen' \| 'fallback' \| 'none' }` | Opens the settings screen, the system dialog, or the manufacturer screen (research R3/R4). `fallback` means the app details page was opened. |
| `raiseAlarmVolume()` | none | `{ level: number, max: number }` | Sets the alarm volume to ceil(0.7 × max) with the system volume UI. Rejects with `VOLUME_FAILED` if not allowed; the caller then opens sound settings via `openReadinessFix('volume')`. |
| `confirmAutostart(on)` | `boolean` | `void` | Stores ManufacturerConfirmation (FR-009). |
| `getOnboarding()` | none | `OnboardingProgress` | |
| `saveOnboarding(progress)` | `OnboardingProgress` | `void` | Persists the whole record (FR-006). |
| `scheduleTest()` | none | `{ at: number }` | Rejects with `TEST_BLOCKED` while a real alarm is ringing or snoozed (FR-015). |
| `cancelTest()` | none | `void` | |
| `getTest()` | none | `TestAlarm` | |

New error codes: `VOLUME_FAILED`, `TEST_BLOCKED`.

## Changes to 001 shapes

- `RingState` gains `isTest: boolean`. For a test, `alarmId` is `"__test__"`,
  `snoozeAvailable` is false, and `label` is empty. The ring screen shows the test copy.
- `onRingStateChanged` and `onAlarmsChanged` behave as in 001. Finishing a test also emits
  `onReadinessChanged`.

## New event

| Event | Payload | When |
|---|---|---|
| `onReadinessChanged` | `{}` | A test succeeded or was cancelled, autostart evidence changed, or a fix completed. |

## Types (TS)

```ts
type ReadinessKey =
  | 'notifications' | 'exactAlarms' | 'fullScreen' | 'battery'
  | 'autostart' | 'overlay' | 'volume';

interface ReadinessFacts {
  notifications: { applies: boolean; granted: boolean };
  exactAlarms: { applies: boolean; granted: boolean };
  fullScreen: { applies: boolean; granted: boolean };
  battery: { applies: boolean; granted: boolean };
  overlay: { applies: boolean; granted: boolean };
  autostart: {
    applies: boolean;
    family: string | null;
    state: 'ok' | 'confirmed' | 'unknown' | 'failed';
  };
  volume: { level: number; max: number };
  test: { lastSuccessAt: number | null; state: TestAlarm['state'] };
}
```
