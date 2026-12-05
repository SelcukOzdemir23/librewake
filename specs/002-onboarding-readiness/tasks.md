---
description: "Task list for 002-onboarding-readiness"
---

# Tasks: Onboarding and Readiness

**Input**: Design documents from `/specs/002-onboarding-readiness/`

**Tests**: Required by constitution VIII. Test tasks come before the code they cover.

## Format: `[ID] [P?] [Story] Description`

Stories: US1 onboarding, US2 manufacturer and battery, US3 test alarm, US4 readiness line,
US5 reopen onboarding.

---

## Phase 1: Setup

- [X] T001 Add `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` to `modules/alarm-core/android/src/main/AndroidManifest.xml` (research R4).
- [X] T002 [P] Add the ~45 TR/EN keys for onboarding steps, the readiness line, the test alarm, and manufacturer directions to `src/shared/i18n/en.ts` and `src/shared/i18n/tr.ts`. The existing parity test must pass. Follow the voice rules in DESIGN.md §6: neutral purpose, no jokes on permission steps.

---

## Phase 2: Foundational (blocks all stories)

- [X] T003 [P] Write `BootEvidenceTest.kt`, then implement `modules/alarm-core/android/src/main/java/app/librewake/alarmcore/BootEvidence.kt`. It derives `autostartFailed` from `data-model.md` `BootEvidence.firstSeenBootCount`, `BootEvidence.receiverBootCount` and `BootEvidence.lastCheckedBootCount`, with no false alarm right after install.
- [X] T004 [P] Write `ManufacturersTest.kt`, then implement `Manufacturers.kt`: profile table, matching on manufacturer and brand, and screen candidates per research R3. Resolution falls back to the app details page.
- [X] T005 Extend `AlarmStore.kt` with versioned JSON records for `data-model.md` OnboardingProgress (`OnboardingProgress.status`, `OnboardingProgress.steps`, `OnboardingProgress.updatedAt`), ManufacturerConfirmation (`ManufacturerConfirmation.family`, `ManufacturerConfirmation.autostartConfirmed`, `ManufacturerConfirmation.confirmedAt`), BootEvidence, and TestAlarm (`TestAlarm.state`, `TestAlarm.at`, `TestAlarm.lastSuccessAt`).
- [X] T006 Update `BootReceiver.kt` to record `receiverBootCount`. Update the module's `OnCreate` to set `firstSeenBootCount` once and to update `lastCheckedBootCount`.
- [X] T007 Implement `Readiness.kt`. It gathers the facts in `contracts/alarm-core-additions.md` ReadinessFacts: the 001 permissions, battery exemption, autostart state (evidence plus confirmation), alarm volume, and test info.
- [X] T008 Add to `AlarmCoreModule.kt`, `modules/alarm-core/index.ts`, `src/AlarmCore.types.ts` and the Jest fake (`modules/alarm-core/__mocks__/index.ts`): `getReadiness`, `openReadinessFix`, `raiseAlarmVolume`, `confirmAutostart`, `getOnboarding`, `saveOnboarding`, and the `onReadinessChanged` event.
- [X] T009 [P] Write `src/features/readiness/__tests__/evaluate.test.ts`, then implement `src/features/readiness/evaluate.ts`. It is pure: facts in, single item out, in the priority order from data-model.md. It covers the volume threshold (`level < 0.3 × max`), the test suggestion only when everything else is fine, and items that do not apply.
- [X] T010 [P] Write `src/features/readiness/useReadiness.ts`. It fetches on mount, on foreground, and on `onReadinessChanged`. If the fetch fails, readiness is `null` (FR-020).

**Checkpoint**: Facts and evaluation are in place. tsc, lint, Jest, JUnit and assembleDebug pass.

---

## Phase 3: US1 - A first launch that sets the phone up for alarms (P1) 🎯 MVP

- [X] T011 [P] [US1] Write `src/features/onboarding/__tests__/buildSteps.test.ts`, then implement `src/features/onboarding/buildSteps.ts`. It turns facts and progress into the visible steps: satisfied or inapplicable steps are skipped (FR-004), and the order follows FR-003.
- [X] T012 [P] [US1] Write `src/features/onboarding/useOnboarding.ts`, which loads and saves `data-model.md` OnboardingProgress and handles the status transitions.
- [X] T013 [US1] Write the step components in `src/features/onboarding/steps/`: `IntroStep.tsx` and `PermissionStep.tsx` (notifications, exact alarms, full screen, overlay). Each has one or two sentences, one main action and a quiet skip. Notifications use the runtime request. If the permission is denied permanently, the step opens the app's notification settings instead and says in one sentence where to tap (spec edge case). The others use `openReadinessFix`.
- [X] T014 [US1] Write `app/onboarding.tsx`: one step per screen, a step indicator, a re-check on return from settings (`AppState` active), and skip-all.
- [X] T015 [US1] Update `app/_layout.tsx` to redirect to `/onboarding` while `OnboardingProgress.status` is `not_started` or `in_progress`. It never blocks home after a skip (FR-005).
- [X] T016 [US1] Write the component test `src/features/onboarding/__tests__/OnboardingFlow.test.tsx`. Cover: the intro shows first, granted steps are skipped, skipping one step moves on, skip-all lands on home, and progress resumes after a remount.

## Phase 4: US2 - Phone-maker settings that silently kill alarms (P1)

- [X] T017 [US2] Write `BatteryStep.tsx`, which explains and then opens the system exemption dialog (`openReadinessFix('battery')`).
- [X] T018 [US2] Write `AutostartStep.tsx`. It names the manufacturer's setting and opens its screen or the fallback with written directions. On return it asks "did you turn it on?" and calls `confirmAutostart`.
- [X] T019 [US2] Write a component test for the autostart step. Cover: the confirmation is recorded, the fallback directions show when `opened === 'fallback'`, and the step is absent for an unknown manufacturer.

## Phase 5: US3 - Hearing it work before relying on it (P2)

- [X] T020 [P] [US3] Write `TestAlarmTest.kt`, then implement `TestAlarm.kt` and its integration in `AlarmEngine`/`Planner`:
  - the reserved `__test__` occurrence
  - planned like any other candidate
  - `ringState` with `isTest`, no snooze
  - stop records `TestAlarm.lastSuccessAt`
  - a real alarm takes precedence and the test becomes `cancelled`
  - `TEST_BLOCKED` while a real alarm is ringing or snoozed
  - never in the alarm list
- [X] T021 [US3] Add `scheduleTest`, `cancelTest` and `getTest` to the module, JS API and fake. Emit `onReadinessChanged` when a test ends.
- [X] T022 [US3] Write `TestStep.tsx`: the main action "Test alarm (1 min)", a quiet "Not now", a warning when the volume is zero, the pending state with a cancel option, and the success message.
- [X] T023 [US3] In `src/features/ring/RingScreen.tsx`, show the test copy when `isTest`. Extend `RingScreen.test.tsx`.

## Phase 6: US4 - One line that says whether alarms will ring (P2)

- [X] T024 [US4] Write `src/features/readiness/ReadinessLine.tsx`, the DESIGN.md readiness line:
  - When fine: "ready" style with the last test time.
  - When something is open: the item's sentence, one fix slot, and the test suggestion where it applies.
  - Volume fix: `raiseAlarmVolume`, falling back to `openReadinessFix('volume')`.
  - Readiness is re-evaluated right after any in-app fix (FR-017).
- [X] T025 [US4] Replace `PermissionNotice` with `ReadinessLine` in `app/index.tsx`. Delete `src/features/permissions/` and its tests (FR-018), and keep `requestNotificationsIfNeeded` in readiness.
- [X] T026 [US4] Write the component test `ReadinessLine.test.tsx`. Cover: the ready line with the last test time, each item's copy and action, volume raise with fallback, hidden when the facts are unknown, and the test suggestion.

## Phase 7: US5 - Coming back to onboarding (P3)

- [X] T027 [US5] Add a quiet "Set up this phone" link on home that opens `/onboarding` in reopen mode: only open steps show, and the status stays as it was.
- [X] T028 [US5] Extend `OnboardingFlow.test.tsx` to cover reopen.

## Phase 7b: Device findings, 2026-12-05 (POCO C40)

- [X] T032 Send the alarm trigger broadcast with `FLAG_RECEIVER_FOREGROUND` in `Scheduler.kt`. After a restart it was delivered 18 s late, queued behind boot broadcasts.
- [X] T033 Add a Xiaomi `lockScreen` readiness fact in `Readiness.kt`. It reads MIUI ops 10020 (show on lock screen) and 10021 (background pop-ups) through `AppOpsManager.checkOpNoThrow` via reflection; if they cannot be read, the item does not apply. The fix opens `com.miui.securitycenter/...PermissionsEditorActivity` with `extra_pkgname`, or falls back to app details. Add it to the types, the JS fake, `evaluate.ts`, `buildSteps.ts`, an onboarding step, the readiness line, and TR/EN copy, with tests.
- [X] T034 Reopen onboarding always ends with the test step. When nothing else is open, that step reads "This phone is ready" with an optional test, which replaces the broken fallback screen.
- [X] T035 The test pending screen counts down the seconds. A pending test shows on home as "test rings at …" instead of the test suggestion; `test.at` is added to the readiness facts.
- [X] T036 Keep a Turkish suffix glued to its slot ("12:12'de"): a slot and the word that follows it with no space must never wrap apart.

## Phase 8: Polish

- [X] T029 [P] Update `docs/ROADMAP.md` (002 status), `docs/DECISIONS.md` (boot evidence, test alarm as a reserved occurrence), and the README feature list.
- [ ] T030 Device checks from quickstart.md, recorded in `specs/002-onboarding-readiness/checklists/device-validation.md`. These include closing 001 row 5 (restart with Autostart on, before unlock) and timing SC-001: onboarding under 90 s without the test, under 3 min with it.
- [X] T031 Final gates: `npm ci && npx tsc --noEmit && npm run lint && npm test && (cd android && ./gradlew :alarm-core:testDebugUnitTest assembleRelease)`.

## Dependencies

- Phase 2 blocks everything.
- US1 and US2 share `app/onboarding.tsx`; do US1 first.
- US3 is independent of US1 and US2, except that its onboarding step lives in the step host.
- US4 depends only on Phase 2.
- US5 depends on US1.

**MVP**: Phases 1–2 plus US1, US2 and US4. The test alarm (US3) completes the constitution
item.
