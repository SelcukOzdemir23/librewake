---
description: "Task list for 003-wake-missions"
---

# Tasks: Wake-up Missions

**Input**: Design documents from `/specs/003-wake-missions/`

**Tests**: Required by constitution VIII. Test tasks come before the code they cover.

## Format: `[ID] [P?] [Story] Description`

Stories: US1 choose a mission, US2 math, US3 step, US4 light.

---

## Phase 1: Setup

- [X] T001 Add `android.permission.ACTIVITY_RECOGNITION` to `modules/alarm-core/android/src/main/AndroidManifest.xml` (research R2).
- [X] T002 [P] Add the TR/EN keys to `src/shared/i18n/en.ts` and `src/shared/i18n/tr.ts`. They cover mission names and one-line explanations, the editor sentence mission slot, picker settings labels, math/step/light ring instructions, progress announcements, "Emergency stop", the sensor-missing line, the 60 s stall hint, the activity permission explanation and refusal line, and the readiness `activity` item. Follow DESIGN.md §6 and keep the existing parity test green.
- [X] T003 [P] Add the mission color tokens (`missionLight`, `missionMath`, `missionStep`, `onMission`, `onMissionDim`) from DESIGN.md to `src/shared/theme/tokens.ts`, for light and dark.

---

## Phase 2: Foundational (blocks all stories)

- [X] T004 [P] Write `MissionTest.kt`, then implement `modules/alarm-core/android/src/main/java/app/librewake/alarmcore/Mission.kt`. It covers the sealed mission model, JSON read/write, and `fromMap` validation per `data-model.md` `Alarm.mission` (`Alarm.mission.type`, `Alarm.mission.difficulty`, `Alarm.mission.count`, `Alarm.mission.steps`). Invalid values are rejected with `INVALID_ALARM`; a missing value loads as `none` (research R7).
- [X] T005 Extend `Alarm.kt` and `AlarmStore.kt` with `mission`. Old records load as `none`. Extend `AlarmValidationTest.kt` with the round trip and the old-record case.
- [X] T006 [P] Write `MissionSessionTest.kt`, then implement the pure `MissionSession.kt` per `data-model.md` MissionSession (`MissionSession.target`, `MissionSession.progress`, `MissionSession.lastProgressAt`, `MissionSession.emergencyAvailable`, `MissionSession.sensorAvailable`). Cover:
  - the step baseline from the first event
  - light bright ms at ≥ 60 lux with a reset on a dip, complete at 3000
  - math progress via `answer()`
  - the stall at 60 s without progress, for `step` and `light` only; math never stalls
  - progress per `data-model.md` MissionSession: for light, only bright time increasing at ≥ 60 lux
  - an unavailable sensor makes the emergency path available at once
  - the session is memory-only; nothing is stored (FR-020)
  - `duckUntil` = last progress + 10 s
- [X] T007 Extend `AlarmEngine.kt`. `ringState` gains `mission` and `emergencyAvailable` per `data-model.md` RingState. Add `completeMission()`; `stop()` refuses a mission alarm unless the emergency path is available, with error code `MISSION_REQUIRED` (contracts). The test alarm never has a mission. Completion uses the same path as `stop()` (FR-015).
- [X] T008 Extend `RingService.kt`: create a `MissionSession` from the primary alarm's mission (spec edge case: two alarms at once) on ring start and discard it on stop, snooze, or replace (FR-014). Add `duck()`/restore at 20% of the current ramp level (research R3). The ramp tick must set `volumeFor(rampStep, ducked)` so it never undoes a duck; write that pure function with a JUnit test first. Add a 1 s tick for the stall and duck timers. Progress events reach `onRingStateChanged`, throttled to ≤ 4/s.
- [X] T009 Add to `AlarmCoreModule.kt`, `modules/alarm-core/index.ts`, `src/AlarmCore.types.ts`, and the Jest fake `modules/alarm-core/__mocks__/index.ts` (+ `src/test/fakeAlarmCore.ts` controls): the `Mission` type on `Alarm`, the new `RingState` fields, `getMissionSupport`, `completeMission`, `reportMissionActivity`, and the `MISSION_REQUIRED` error, per `contracts/alarm-core-missions.md`.
- [X] T010 [P] Write `src/features/missions/missions.ts`: the default mission per type, the token color and glyph name per type, and the i18n label and explanation keys.

**Checkpoint**: tsc, lint, Jest, JUnit and assembleDebug pass. Existing alarms still ring and stop as in 001.

---

## Phase 3: US1 - Choose a mission for an alarm (P1) 🎯 MVP

- [X] T011 [P] [US1] Write the mission glyphs (sun, plus/minus, footstep) as simple `react-native-svg` shapes (already a dependency) in `src/features/missions/components/MissionGlyph.tsx`.
- [X] T012 [US1] Write `src/features/missions/components/MissionPicker.tsx`: a sheet with None/Light/Math/Step, a one-line explanation each, the math difficulty and count (1–5), and the steps (10–100 by 5). It hides missions that `getMissionSupport()` reports missing (FR-005). Choosing Step requests `ACTIVITY_RECOGNITION` via `PermissionsAndroid` on API 29+, after the one-sentence explanation; if refused it keeps the previous mission and shows the refusal line (FR-006).
- [X] T013 [US1] Add the mission slot to `src/features/alarm/components/EditorSentence.tsx` and wire it in `app/alarm/[id].tsx`. A new alarm defaults to `none` (FR-001, FR-004).
- [X] T014 [US1] Update `src/features/alarm/components/AlarmBlock.tsx`: the mission color and glyph, plus the mission name in words (FR-007).
- [X] T015 [US1] Write component tests `src/features/missions/__tests__/MissionPicker.test.tsx` and extend the editor tests. Cover: each type selectable with its defaults, ranges enforced, unsupported missions hidden, a refused Step keeps the previous choice, and the block shows the name and color.
- [X] T016 [US1] Readiness `activity` (FR-018), per `data-model.md` Readiness.activity: add the fact to `Readiness.kt` (applies when an enabled alarm uses Step on API 29+), extend `ReadinessKey`/`ReadinessFacts` and the fixtures, add priority after `notifications` in `src/features/readiness/evaluate.ts` with a test, and make the fix request the permission in `ReadinessLine.tsx`.

## Phase 4: US2 - Math mission at ring time (P1)

- [X] T017 [P] [US2] Rewrite `src/features/missions/math/questions.ts` per FR-010 and research R5, with injectable randomness. Extend `src/features/missions/math/__tests__/questions.test.ts` with a property test over 10,000 problems per level (whole, positive, in range) (SC-003).
- [X] T018 [P] [US2] Write `src/features/missions/components/MathPad.tsx`: digits 0–9, backspace and submit, each key a labelled button of at least 48dp (FR-019).
- [X] T019 [US2] Write `src/features/missions/components/MathMission.tsx`: one problem, the typed answer, "n / count" progress announced via `accessibilityLiveRegion`. A wrong answer gives a new problem; a correct answer advances; the last one calls `completeMission()`. Each key press calls `reportMissionActivity()`.
- [X] T020 [US2] Update `src/features/ring/RingScreen.tsx`: for mission alarms there is no hold-to-stop, only the mission UI. When `emergencyAvailable` is true, the hold control appears labelled "Emergency stop" (FR-008, FR-016, FR-017). Snooze is unchanged.
- [X] T021 [US2] Write `src/features/ring/__tests__/RingScreenMission.test.tsx`. Cover: no hold control for a mission alarm, emergency stop when available, math wrong → no progress, three correct → `completeMission` called, and snooze still offered.

## Phase 5: US3 - Step mission at ring time (P2)

- [X] T022 [US3] Write `MissionSensors.kt`: register `TYPE_STEP_COUNTER` when permitted, feed the session, and complete via the engine at target (FR-011). Missing sensor or permission → session `sensorAvailable = false`. Unregister on session end.
- [X] T023 [US3] Write `src/features/missions/components/MissionProgress.tsx` (step variant): "Take N steps", a large counter "x / N", a bar, the 60 s hint when emergency is available, and the sensor-missing line (FR-013).
- [X] T024 [US3] Show the Step UI in `RingScreen.tsx` and extend `RingScreenMission.test.tsx` with step progress and the sensor-missing state.

## Phase 6: US4 - Light mission at ring time (P2)

- [X] T025 [US4] Add `TYPE_LIGHT` to `MissionSensors.kt`. It feeds lux into the session; rising light counts as progress for ducking.
- [X] T026 [US4] Add the light variant to `MissionProgress.tsx`: the instruction sentence, a live brightness bar against 60 lux, and "bright enough" text while counting. Keep the ring screen's top area dark (spec Assumptions). Extend the ring screen test.

---

## Phase 7: Polish & Cross-Cutting

- [X] T027 Update `LockedRingActivity.kt`: sensor missions show their progress as text, and math offers only the emergency stop (research R6). Add strings to `values/` and `values-tr/`.
- [X] T028 [P] Write `specs/003-wake-missions/checklists/device-validation.md` from quickstart.md, with all rows open (owner policy: batched into the pre-release device session). Add the missing rows 2 and 6 to the "Open before the v1 release" list in `specs/002-onboarding-readiness/device-validation.md`.
- [X] T029 [P] Update `docs/ROADMAP.md` (003 status) and `docs/DECISIONS.md` (native sensor missions; interim emergency path until 005).
- [X] T030 Run the merge gates from AGENTS.md: `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm test`, prebuild, then `(cd android && ./gradlew :alarm-core:testDebugUnitTest assembleDebug)` with JDK 17.

---

## Dependencies

- Setup → Foundational → US1 → US2 → US3 → US4 → Polish.
- US2–US4 need the editor (US1) only to create test alarms; their native parts depend on Phase 2.
- US3 and US4 share `MissionSensors.kt` and `MissionProgress.tsx`, so they run in sequence.

## Parallel examples

- Phase 1: T002 ∥ T003.
- Phase 2: T004 ∥ T006 ∥ T010, then T005 → T007 → T008 → T009.
- US1: T011 alongside T012.
- US2: T017 ∥ T018, then T019 → T020 → T021.

## Implementation strategy

MVP = Phases 1–4 (choosing a mission + Math), which work on every phone. Step and Light
follow. Device checks are batched into the pre-release device session.
