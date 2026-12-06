---
description: "Task list for 004-awake-check"
---

# Tasks: "Are you awake?" Check

**Input**: Design documents from `/specs/004-awake-check/`

**Tests**: Required by constitution VIII. Test tasks come before the code they cover.

Stories: US1 confirm after a mission, US2 re-ring when unconfirmed.

## Phase 1: Setup

- [X] T001 Add the TR/EN strings to `modules/alarm-core/android/src/main/res/values/strings.xml` and `values-tr/strings.xml`: the check channel name and description, the question, the button, the countdown announcement, the pending, showing and unanswered notification texts (research R6, FR-013).
- [X] T002 Register `CheckActivity` in `modules/alarm-core/android/src/main/AndroidManifest.xml`: `showWhenLocked`, `turnScreenOn`, `directBootAware`, `excludeFromRecents`, its own `taskAffinity`, ring theme.

## Phase 2: Foundational

- [X] T003 Write `AwakeCheckTest.kt`, then implement `AwakeCheck.kt`: the record and JSON, plus the pure `AwakeCheckLogic` for every transition in `data-model.md` AwakeCheck (`AwakeCheck.state`, `AwakeCheck.dueAt`, `AwakeCheck.deadline`, `AwakeCheck.timeouts`, `AwakeCheck.alarmId`, `AwakeCheck.scheduledAt`). Cover: mission → PENDING, the timeout limit of 3, due → SHOWING, deadline → RERINGING, confirm, clears, and the restart window of 10 minutes.
- [X] T004 Extend `AlarmStore.kt` with `awakeCheck()` / `saveAwakeCheck()`. Extend `Planner.plan` in `Occurrence.kt` with the `__check__` candidate, where a real alarm wins on a tie. Add a planner test to `OccurrenceStateTest.kt`.

## Phase 3: US1 - Confirm after a mission (P1) 🎯 MVP

- [X] T005 [US1] `AlarmEngine.kt`:
  - `finishMission()`: stop the ring, then apply the check logic (FR-001, FR-002).
  - `stop()` clears the check.
  - `onTrigger()` returns `TriggerResult`, and a due check moves to SHOWING.
  - `confirmCheck()`.
  - Clears on save, disable, delete and another alarm's ring (FR-011).
  - Restart handling in `onSystemEvent()` (FR-012).
- [X] T006 [US1] Route mission completion through `finishMission()`: `completeMission` in `AlarmCoreModule.kt` and the sensor completion in `RingService.kt`. Post the pending notification.
- [X] T007 [P] [US1] Write `CheckChime.kt`: about 2 s of alarm-usage sound plus one 400 ms vibration (FR-006); no sound during a call (analysis).
- [X] T008 [US1] Update `Notifications.kt`: the check channel (no sound of its own), `showCheckPending`, `showCheck` (full-screen intent to `CheckActivity`), `clearCheck`.
- [X] T009 [US1] Update `AlarmReceiver.kt`: a check result shows the notification, opens the screen and plays the chime under `goAsync`, and opens the screen directly when "display over other apps" is granted (analysis); a ring result starts `RingService` as before.
- [X] T010 [US1] Write `CheckActivity.kt`: question (heading, 28sp), countdown number, one primary button that confirms with one tap; colors from tokens; a TalkBack announcement every 15 s; registered in `RingUi` so a re-ring closes it (FR-004, FR-005, FR-007, FR-014).

## Phase 4: US2 - Re-ring when unconfirmed (P1)

- [X] T011 [US2] Re-ring at the deadline in `AlarmEngine.onTrigger()`: the same alarm, the original `scheduledAt`, `snoozeUsed = true`, `timeouts + 1`, RingService started (FR-009).
- [X] T012 [US2] After 3 timeouts, `finishMission()` clears the check and posts `showCheckUnanswered` (FR-010).

## Phase 5: Polish

- [X] T013 [P] Write `specs/004-awake-check/checklists/device-validation.md` from quickstart.md, with all rows open (batched into the pre-release device session).
- [X] T014 [P] Update `docs/ROADMAP.md` (004 status) and `docs/DECISIONS.md` (native check screen, the check as a planner candidate).
- [X] T015 Run the merge gates: `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm test`, prebuild, `:alarm-core:testDebugUnitTest assembleDebug` with JDK 17.

## Phase 6: Owner feedback (2026-12-06 device test)

- [X] T016 `Alarm.awakeCheckMinutes` (null or 1–10) in Kotlin (`Alarm.kt`, validation, JSON) and TS types, per `data-model.md` Alarm.awakeCheckMinutes; `AwakeCheckLogic.onRingFinished` uses the alarm's own delay and applies with or without a mission.
- [X] T017 `AlarmEngine.stopFromUser()`: hold-to-stop is a normal end for alarms without a mission (check may follow) and the emergency stop for mission alarms; used by `stopRinging` and `LockedRingActivity`.
- [X] T018 Editor: the `[[check]]` slot and `CheckPicker` sheet (off / 1–10 min), TR/EN strings, the home block mentions the check; Jest test in `EditorSentence.test.tsx`.
- [X] T019 Constitution 2.0.0 (principle III: the check is optional per alarm), spec clarifications, data model.

## Dependencies

Setup → Foundational → US1 → US2 → Polish. T007 can run alongside T005–T006.

## Implementation strategy

US1 is the MVP: the check appears and confirms. US2 adds the re-ring. Everything is native;
JS is unchanged.
