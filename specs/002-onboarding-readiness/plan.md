# Implementation Plan: Onboarding and Readiness

**Branch**: `002-onboarding-readiness` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-onboarding-readiness/spec.md`

## Summary

This feature adds a one-step-per-screen onboarding and a home readiness line that is
always visible. The readiness line replaces the 001 permission notice. Both run on one
set of native readiness facts:
- the 001 permissions
- battery exemption
- manufacturer autostart, inferred from `BOOT_COUNT` evidence plus the user's confirmation
- alarm volume
- the last test

A pure TS evaluator picks the single item to show. The test alarm is a reserved occurrence
that goes through the real ring path. Manufacturer guidance is a small Kotlin table. Its
Xiaomi entry was verified on the reference phone.

## Technical Context

**Language/Version**: As in 001. TypeScript 6 (strict), React Native 0.85 / Expo SDK 56,
Kotlin with the Expo Modules API, JDK 17.

**Primary Dependencies**: No new dependencies. Uses expo-router, Zustand, and the existing
alarm-core module.

**Storage**: Native device-protected SharedPreferences, extended with OnboardingProgress,
ManufacturerConfirmation, BootEvidence and TestAlarm ([data-model.md](./data-model.md)).

**Testing**:
- Jest: readiness evaluator, step-list builder, onboarding screens, readiness line.
- JUnit: BootEvidence derivation, test-alarm planning and precedence, manufacturer matching.
- Device checks in [quickstart.md](./quickstart.md).

**Target Platform**: Android 10+. Xiaomi/MIUI/HyperOS is required; other manufacturers are
best-effort.

**Project Type**: Mobile app with a local native module (as in 001).

**Performance Goals**:
- Readiness is evaluated in < 100 ms on foreground.
- Onboarding takes < 90 s without the test and < 3 min with it (SC-001).

**Constraints**:
- No network.
- The app changes the volume only when the user taps the fix.
- Onboarding never blocks setting an alarm.
- The new permission `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` is a normal permission and is
  explained in the battery step.

**Scale/Scope**:
- 9 onboarding steps.
- 7 readiness items plus the test suggestion.
- About 45 new i18n keys per locale.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Compliance | Status |
|---|---|---|
| I. Private by Proof | No network. Onboarding, confirmation, boot evidence and test results stay on the device. No new dependencies. | Pass |
| II. Reliability First | Delivers the "Ready?" indicator and the test alarm that 001 deferred. It also addresses the verified MIUI reboot failure with guidance plus honest detection. | Pass |
| III. Persistent Wake-Up | Unchanged. The test alarm uses the same hold-to-stop, and snooze is off for tests. | Pass |
| IV. Fewer, Finished Features | Scoped to readiness and onboarding. Manufacturers beyond Xiaomi degrade to the generic step instead of being half-built. | Pass |
| V. Original Interface | Sentence-style steps, the DESIGN.md readiness line, tokens only. | Pass |
| VI. Onboarding That Earns Trust | This feature implements it: explain before asking, mission permissions are not requested here, it ends with a test alarm. | Pass |
| VII. Accessible and Bilingual | TR/EN catalogs with a parity test. Steps are screen-reader friendly. Font scaling. | Pass |
| VIII. Tested Quality | The evaluator and step builder are pure and tested. Kotlin has JUnit tests. Device matrix. | Pass |

**Post-design re-check**: Still passing. One new normal permission
(`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`) serves Principle II and is explained to the user
(Principle VI).

## Project Structure

### Documentation (this feature)

```text
specs/002-onboarding-readiness/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/alarm-core-additions.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
app/
├── _layout.tsx                    # redirect to onboarding while not completed/skipped
├── index.tsx                      # ReadinessLine replaces PermissionNotice; "Set up this phone"
└── onboarding.tsx                 # step host: one step per screen, resume, skip

modules/alarm-core/
├── index.ts, src/AlarmCore.types.ts                  # + readiness, onboarding, test API & types
└── android/src/main/java/app/librewake/alarmcore/
    ├── Readiness.kt              # facts: permissions, battery, volume, autostart state
    ├── Manufacturers.kt          # profiles + screen resolution with fallback
    ├── BootEvidence.kt           # pure derivation from boot counts (JUnit)
    ├── TestAlarm.kt              # reserved occurrence, planning, precedence (JUnit)
    ├── AlarmStore.kt             # + onboarding, confirmation, evidence, test records
    ├── AlarmEngine.kt            # + scheduleTest/cancelTest, test-aware ringState/stop
    ├── BootReceiver.kt           # + record receiverBootCount
    └── AlarmCoreModule.kt        # + new functions and onReadinessChanged

src/features/
├── readiness/
│   ├── evaluate.ts               # pure: facts -> single item (priority)
│   ├── useReadiness.ts           # fetch on mount/foreground/event
│   └── ReadinessLine.tsx         # DESIGN.md readiness line with one fix slot
├── onboarding/
│   ├── buildSteps.ts             # pure: facts + progress -> visible steps
│   ├── useOnboarding.ts          # progress load/save
│   └── steps/                    # Intro, PermissionStep, BatteryStep, AutostartStep, VolumeStep, TestStep
└── ring/RingScreen.tsx           # test copy when isTest
src/features/permissions/         # removed (superseded by readiness)
```

**Structure Decision**: Follows 001's layout. The readiness and onboarding feature folders
replace `src/features/permissions`.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| BOOT_COUNT evidence alongside the user's confirmation | MIUI Autostart cannot be read, and on the device a restart silently lost the alarm | Trusting the confirmation alone would show "ready" while alarms are lost |
| Test alarm as a reserved occurrence inside the ring engine | It proves the real ring path | A separate fake ring screen would prove nothing |
