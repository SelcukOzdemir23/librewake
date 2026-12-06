---
description: "Task list for 005-emergency-pin"
---

# Tasks: Emergency PIN

Stories: US1 set the PIN, US2 emergency stop.

## Phase 1: Foundational

- [X] T001 Write `EmergencyTest.kt`, then `Emergency.kt`.
  - `PinHash`: PBKDF2 with salt, and a constant-time verify.
  - `EmergencyLogic`: availability per local day, 5 wrong → 30 s pause, recording a use. Covers `data-model.md` EmergencyUse (`EmergencyUse.lastUsedDay`, `EmergencyUse.wrongInRow`, `EmergencyUse.pausedUntil`) and EmergencyPin (`EmergencyPin.hash`, `EmergencyPin.salt`, `EmergencyPin.iterations`).
- [X] T002 `AlarmStore.kt`: emergency PIN and use records.
- [X] T003 `MissionSession.kt`: fallback to Math (Medium, 3), with a JUnit test.
- [X] T004 `AlarmEngine.kt`:
  - `hasPin`, `setPin` (`PIN_BUSY` while ringing), `emergencyStop(pin)`, `startMathFallback`.
  - `ringState().emergency` and `mission.fallback`.
  - `stopRinging` rejects mission alarms; `completeMission` accepts the fallback.
  - Remove `emergencyAvailable` and `checkStopAllowed`'s interim path.
- [X] T005 `RingService.kt`: switch to the fallback when the stop is unavailable and the sensor session is stuck.
- [X] T006 Bridge: `AlarmCoreModule.kt`, `index.ts`, types, and the Jest fake. Error codes `INVALID_PIN` and `PIN_BUSY`.
- [X] T007 Readiness `emergencyPin`: the fact in `Readiness.kt`, ordering in `evaluate.ts` (after `activity`) with a test, and the `ReadinessLine` fix opening `/pin`.
- [X] T008 TR/EN strings, JS and native.

## Phase 2: US1 - Set the PIN (P1)

- [X] T009 [US1] `src/features/emergency/PinPad.tsx` (digits, delete, 48dp, labelled) and `PinSetup.tsx` (enter, confirm, mismatch).
- [X] T010 [US1] `MissionPicker.tsx`: if no PIN, show `PinSetup` inline before applying the mission; add "Change emergency PIN". Also `app/pin.tsx`.
- [X] T011 [US1] Jest: PIN setup, mismatch, leaving the step keeps the mission, a second mission does not ask again.

## Phase 3: US2 - Emergency stop (P1)

- [X] T012 [US2] `RingScreen.tsx`: a quiet "Emergency stop" on mission alarms opening `EmergencySheet` (PIN pad → `emergencyStop`). Handles the `usedToday`, `paused` and `noPin` results (the last calls `startMathFallback`); shows the fallback math.
- [X] T013 [US2] `LockedRingActivity.kt`: native 4-digit pad for the emergency stop; "unlock to finish" when it is used up.
- [X] T014 [US2] Jest: the emergency button is always shown for mission alarms, right and wrong PIN, used today, no PIN → fallback.

## Phase 4: Polish

- [X] T015 Constitution 2.1.0 (remove the transition clause, amend the stack line); 003 docs noting that the interim path is gone; ROADMAP and DECISIONS; the device-validation checklist.
- [X] T016 Gates: tsc, lint, Jest, JUnit, release build.
