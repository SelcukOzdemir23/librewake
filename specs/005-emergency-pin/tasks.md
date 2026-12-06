---
description: "Task list for 005-emergency-pin"
---

# Tasks: Emergency PIN

Stories: US1 set the PIN, US2 emergency stop.

## Phase 1: Foundational

- [ ] T001 Write `EmergencyTest.kt`, then `Emergency.kt`.
  - `PinHash`: PBKDF2 with salt, and a constant-time verify.
  - `EmergencyLogic`: availability per local day, 5 wrong → 30 s pause, recording a use. Covers `data-model.md` EmergencyUse (`EmergencyUse.lastUsedDay`, `EmergencyUse.wrongInRow`, `EmergencyUse.pausedUntil`) and EmergencyPin (`EmergencyPin.hash`, `EmergencyPin.salt`, `EmergencyPin.iterations`).
- [ ] T002 `AlarmStore.kt`: emergency PIN and use records.
- [ ] T003 `MissionSession.kt`: fallback to Math (Medium, 3), with a JUnit test.
- [ ] T004 `AlarmEngine.kt`:
  - `hasPin`, `setPin` (`PIN_BUSY` while ringing), `emergencyStop(pin)`, `startMathFallback`.
  - `ringState().emergency` and `mission.fallback`.
  - `stopRinging` rejects mission alarms; `completeMission` accepts the fallback.
  - Remove `emergencyAvailable` and `checkStopAllowed`'s interim path.
- [ ] T005 `RingService.kt`: switch to the fallback when the stop is unavailable and the sensor session is stuck.
- [ ] T006 Bridge: `AlarmCoreModule.kt`, `index.ts`, types, and the Jest fake. Error codes `INVALID_PIN` and `PIN_BUSY`.
- [ ] T007 Readiness `emergencyPin`: the fact in `Readiness.kt`, ordering in `evaluate.ts` (after `activity`) with a test, and the `ReadinessLine` fix opening `/pin`.
- [ ] T008 TR/EN strings, JS and native.

## Phase 2: US1 - Set the PIN (P1)

- [ ] T009 [US1] `src/features/emergency/PinPad.tsx` (digits, delete, 48dp, labelled) and `PinSetup.tsx` (enter, confirm, mismatch).
- [ ] T010 [US1] `MissionPicker.tsx`: if no PIN, show `PinSetup` inline before applying the mission; add "Change emergency PIN". Also `app/pin.tsx`.
- [ ] T011 [US1] Jest: PIN setup, mismatch, leaving the step keeps the mission, a second mission does not ask again.

## Phase 3: US2 - Emergency stop (P1)

- [ ] T012 [US2] `RingScreen.tsx`: a quiet "Emergency stop" on mission alarms opening `EmergencySheet` (PIN pad → `emergencyStop`). Handles the `usedToday`, `paused` and `noPin` results (the last calls `startMathFallback`); shows the fallback math.
- [ ] T013 [US2] `LockedRingActivity.kt`: native 4-digit pad for the emergency stop; "unlock to finish" when it is used up.
- [ ] T014 [US2] Jest: the emergency button is always shown for mission alarms, right and wrong PIN, used today, no PIN → fallback.

## Phase 4: Polish

- [ ] T015 Constitution 2.1.0 (remove the transition clause, amend the stack line); 003 docs noting that the interim path is gone; ROADMAP and DECISIONS; the device-validation checklist.
- [ ] T016 Gates: tsc, lint, Jest, JUnit, release build.
