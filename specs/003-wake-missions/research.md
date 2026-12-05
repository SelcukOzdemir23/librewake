# Research: 003-wake-missions

## R1. Where missions run

- **Decision:** Sensor missions (Step, Light) run natively inside `RingService` as a
  `MissionSession`. The service registers the sensor, counts progress, decides completion,
  and ends the ring itself.
  - Math runs in JS (number pad and answer check). It reports key activity and calls
    `completeMission()` after the last correct answer.
  - Progress reaches the ring screen through `onRingStateChanged`, as part of `RingState`.
- **Rationale:**
  - Clarification: steps count with the screen off or the phone in a pocket. While the
    screen is off, JS may not run, but the foreground service with its partial wake lock
    keeps going.
  - Doing completion in the service gives one end-of-ring path, the same as
    `AlarmEngine.stop()`.
- **Alternatives:** expo-sensors in JS. Rejected: it stops with the screen and the React
  root.

## R2. Sensors

- **Step:** `Sensor.TYPE_STEP_COUNTER`. It is cumulative since boot. The service takes a
  baseline at the first event, and progress is `value - baseline`. Being a hardware step
  detector, it ignores shaking in place (SC-002). It needs `ACTIVITY_RECOGNITION` on
  API 29+, a runtime permission.
- **Light:** `Sensor.TYPE_LIGHT`. Brightness counts as bright at ≥ 60 lux; bright time
  accumulates while it stays ≥ 60 and resets when it dips below. The mission completes at
  3000 ms.
- **Availability:** `SensorManager.getDefaultSensor(type) != null`. The picker hides a
  mission that is unavailable (FR-005).
- **Stall:** if there is no progress for 60 s, or the sensor is missing or not permitted
  at ring time, the session sets `emergencyAvailable` (FR-016).

## R3. Sound while working (FR-021)

- **Decision:** `RingService.duck()` sets the player volume to 20% of the current ramp
  level. A 10 s timer restores it. Each progress event (a step, rising light, a math key
  via `reportMissionActivity()`) re-ducks and restarts the timer. The ramp keeps advancing
  underneath, so the restored level is the current ramp level.
- The ramp tick must apply the duck too: the volume it sets is `rampLevel × (ducked ? 0.2 :
  1)`. A pure `volumeFor(rampStep, ducked)` function carries this, with a JUnit test.
- Rising light means bright time increasing at ≥ 60 lux. Math key presses duck the sound
  but never feed the 60 s stall rule, which applies to sensor missions only (FR-016).

## R4. Emergency path until 005 (FR-017)

- **Decision:** For an alarm with a mission, `RingState.emergencyAvailable` gates the hold
  button, which is labelled "Emergency stop". Before that, a mission alarm shows no hold
  button. `stopRinging()` refuses a mission alarm while the emergency path is not
  available. The error code is `MISSION_REQUIRED`.
- **Constitution note:** Principle III asks for a PIN, once a day, for the emergency
  dismiss. That arrives in 005. Until then, the interim relaxation is recorded in plan.md.

## R5. Math generator

- **Decision:** Rewrite `src/features/missions/math/questions.ts` to match FR-010 exactly:
  - Easy: a ± b with 10–99, and the answer is positive.
  - Medium: a × b + c with a 2–9, b 10–99, c 1–99.
  - Hard: a × b with both 11–99.

  `Math.random` is injectable for tests. A property test checks 10,000 problems per level
  (SC-003).

## R6. Pre-unlock screen

- **Decision:** `LockedRingActivity` shows sensor-mission progress as text, from the same
  session. For Math, it offers only the emergency stop, because there is no native number
  pad. This case is rare: a restart and an alarm before the first unlock, on a phone with
  a PIN.

## R7. Alarm model migration

- **Decision:** `Alarm.mission` is an optional JSON object; a missing one means
  `{type:'none'}`. Kotlin validates the type and ranges, and old records load as `none`
  (spec Assumptions).
