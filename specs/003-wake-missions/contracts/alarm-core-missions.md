# Contract: alarm-core additions for 003

These extend the 001 and 002 contracts.

| Function | Input | Result | Notes |
|---|---|---|---|
| `getMissionSupport()` | none | `{ light: boolean, step: boolean }` | Whether the phone has the sensor (FR-005). |
| `completeMission()` | none | `void` | For math only: ends the ring after the last correct answer. Rejects with `MISSION_REQUIRED` if the ringing alarm is not a math mission. |
| `reportMissionActivity()` | none | `void` | A math key press. Ducks the sound (FR-021) and resets the stall timer. |
| `stopRinging()` (changed) | none | `void` | For a mission alarm, allowed only while `emergencyAvailable` (interim emergency path). Otherwise it rejects with `MISSION_REQUIRED`. |

- **Error code:** `MISSION_REQUIRED`.
- **Types:** `Alarm.mission`, and `RingState.mission` plus `RingState.emergencyAvailable`,
  as defined in [data-model.md](../data-model.md).
- **Readiness:** `ReadinessFacts.activity` is a `GrantFact`. `ReadinessKey` gains
  `'activity'`.
- **Events:** `onRingStateChanged` fires on every progress change (throttled to at most
  4 times per second).
