# Implementation Plan: Foundation and Reliable Alarm Core

**Branch**: `001-alarm-core` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-alarm-core/spec.md`

## Summary

Replace the legacy app with the v1 foundation and a project-owned alarm core.

- **Alarm core:** a local Expo module in Kotlin (`modules/alarm-core`). It stores alarms
  in device-protected storage, schedules the single earliest trigger with
  `setAlarmClock`, and rings through a foreground service. The service plays a native
  volume-ramped sound with vibration and opens a lock-screen `RingActivity` that hosts a
  React Native ring screen. Boot, time, time zone, and update broadcasts reschedule
  without JS.
- **App:** rebuilt on the Sentence design system (DESIGN.md):
  - Archivo static fonts, light/dark tokens
  - typed TR/EN i18n
  - a sentence-based home and alarm editor with bottom-sheet pickers
  - a hold-to-stop ring screen
- **Native project:** `android/` moves to Continuous Native Generation (CNG).

Decisions and alternatives are in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 6 (strict) on React Native 0.85 / Expo SDK 56; Kotlin
(Expo Modules API) for the native module; JDK 17 toolchain.

**Primary Dependencies**:
- Expo Router, Zustand
- `expo-localization` (new)
- `expo-font`, `expo-build-properties` (new)
- `react-native-safe-area-context`, `react-native-screens`
- Removed: `react-native-alarmageddon`, `expo-audio`, `expo-haptics`, Space Grotesk and
  Manrope fonts.

**Storage**: Native device-protected `SharedPreferences` (JSON, versioned) as the single
source of truth for alarms and occurrences. No JS persistence for alarms.

**Testing**:
- Jest + React Native Testing Library (logic, i18n parity, components)
- JUnit for Kotlin logic
- Shared JSON fixtures for next-occurrence
- The device matrix in quickstart.md

**Target Platform**: Android 10+ (minSdk 29), target/compile SDK from Expo SDK 56
defaults, arm64-v8a.

**Project Type**: Mobile app (Expo prebuild) with a local native module.

**Performance Goals**:
- Ring starts (sound + screen) in under 3 s from the trigger minute.
- Stop silences in under 1 s after the hold completes.
- Home screen renders up to 50 alarms smoothly.

**Constraints**:
- No network. The release APK has no INTERNET permission.
- Alarm logic works with JS not running (boot, Direct Boot, killed app).
- No Reanimated or gesture-handler.
- Every color, size, and font comes from tokens.

**Scale/Scope**:
- Up to 50 alarms.
- 3 app screens (home, editor, ring) plus pickers.
- About 60 i18n keys per locale.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How this plan complies | Status |
|---|---|---|
| I. Private by Proof | No network code. A release config plugin removes `INTERNET`. The quickstart verifies it with `aapt2`. New dependencies (`expo-localization`, `expo-build-properties`) are MIT. Archivo is OFL. | Pass |
| II. Reliability First | `setAlarmClock`, full-screen intent, foreground service. Rescheduling on boot, Direct Boot, time, zone, and update. The core is project-owned. Device matrix with 20 alarms. "Ready?" indicator and test alarm: see note 1. | Pass (note 1) |
| III. Persistent Wake-Up | Rings until stopped. Volume ramps. Snooze is off or 1–10 min, once per ring. Hold-to-stop prevents accidental dismiss. Missions, the "Are you awake?" check, and the emergency PIN come in later features (note 1). | Pass (note 1) |
| IV. Fewer, Finished Features | Legacy screens and half-built features are removed (R14). The feature ships with empty, error, and permission states, i18n, and accessibility. | Pass |
| V. Original Interface | DESIGN.md tokens, in-house primitives, no stock icons or default React Native look, light and dark follow the system. | Pass |
| VI. Onboarding That Earns Trust | Only minimal permission messages with fix links (FR-024–026). The full onboarding is a later v1 feature (note 1). The new overlay permission is explained in plain copy. | Pass (note 1) |
| VII. Accessible and Bilingual | Typed TR/EN catalogs with a parity test. Slots are a11y buttons. Font scaling, 48dp targets, AA contrast verified in DESIGN.md. | Pass |
| VIII. Tested Quality | Jest and JUnit share fixtures. Component tests for create, ring, and stop. Strict TS. Typed native errors with no swallowing. Device verification. | Pass |
| Workflow gates | Branch `001-alarm-core` with PR. Gates: `npm ci`, tsc, lint, test, `assembleDebug` (a native change), Kotlin unit tests. | Pass |

**Note 1:** The constitution requires these items for v1, not for every feature. Each is
explicitly out of scope in spec.md and assigned to a later v1 feature:
- the "Ready?" indicator
- the test alarm
- full onboarding with battery guidance
- missions
- the "Are you awake?" check
- the emergency PIN

v1 must not be released before they land.

**Post-design re-check (after Phase 1):** Still passing.
- One new runtime permission (display over other apps) was added. It serves FR-008 and is
  surfaced through FR-024/025 copy.
- The data model keeps everything on the device.
- No new principle conflicts.

## Project Structure

### Documentation (this feature)

```text
specs/001-alarm-core/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── alarm-core-module.md
│   ├── next-occurrence.fixtures.json
│   └── sentences.md
├── checklists/requirements.md
└── tasks.md              # created by /speckit-tasks
```

### Source Code (repository root)

```text
app/                                  # Expo Router (main activity)
├── _layout.tsx                       # fonts, theme, i18n, permission refresh on foreground
├── index.tsx                         # Home: next-alarm sentence, alarm blocks, empty state
└── alarm/[id].tsx                    # Editor: sentence builder ("new" = create)

index.ts                              # JS entry: expo-router + registerComponent("LibreWakeRing")

modules/alarm-core/                   # Local Expo module (project-owned alarm core)
├── expo-module.config.json
├── index.ts                          # typed JS API + events
├── src/AlarmCore.types.ts
└── android/
    ├── build.gradle
    └── src/
        ├── main/AndroidManifest.xml  # permissions, receivers, service, RingActivity
        ├── main/java/app/librewake/alarmcore/
        │   ├── AlarmCoreModule.kt    # Expo module definition (functions, events)
        │   ├── AlarmStore.kt         # device-protected SharedPreferences, JSON
        │   ├── NextOccurrence.kt     # pure java.time logic
        │   ├── OccurrenceState.kt    # state machine (snooze, stop, missed, late ring)
        │   ├── Scheduler.kt          # setAlarmClock for the earliest trigger
        │   ├── AlarmReceiver.kt      # trigger → RingService
        │   ├── BootReceiver.kt       # boot/locked boot/time/zone/update → rescheduleAll
        │   ├── RingService.kt        # FGS: sound ramp, vibration, FSI notification, call handling
        │   ├── RingActivity.kt       # ReactActivity, showWhenLocked, "LibreWakeRing"
        │   ├── LockedRingView.kt     # native ring view used before first unlock (Direct Boot)
        │   ├── BootDecision.kt       # late ring (≤10 min) vs missed
        │   └── Permissions.kt        # PermissionStatus + settings intents
        ├── main/res/values{,-tr}/strings.xml, values/colors.xml   # native TR/EN text, token colors
        ├── main/res/raw/alarm_default.wav   # current asset; replace with a CC0 sound if provenance is unclear
        └── test/java/app/librewake/alarmcore/   # JUnit: NextOccurrence (fixtures), OccurrenceState

src/
├── features/
│   ├── alarm/
│   │   ├── store.ts                  # Zustand cache over alarm-core
│   │   ├── nextOccurrence.ts         # TS twin for display (fixtures-tested)
│   │   ├── duration.ts               # "7 saat 20 dakika"
│   │   ├── components/               # AlarmBlock, NextAlarmSentence, EditorSentence
│   │   └── __tests__/
│   ├── ring/
│   │   ├── RingScreen.tsx            # root of "LibreWakeRing": instruction, hold-to-stop, snooze
│   │   └── __tests__/
│   ├── permissions/
│   │   ├── usePermissions.ts         # refresh on foreground (AppState)
│   │   ├── PermissionNotice.tsx
│   │   └── __tests__/
│   └── missions/math/questions.ts    # kept pure logic for a later feature
├── shared/
│   ├── theme/{tokens.ts,useTheme.ts,fonts.ts}
│   ├── i18n/{tr.ts,en.ts,index.ts,trSuffix.ts}  # typed catalogs, placeholders, TR locative suffix
│   ├── components/                   # Text, Sentence, Slot, Button, Toggle, HoldButton,
│   │                                 # BottomSheet, TimePicker, DayPicker, Stepper, Glyph
│   └── utils/pinHash.ts              # kept for the emergency-PIN feature
assets/fonts/Archivo-*.ttf            # 5 static instances (generated, committed)
scripts/build-fonts.sh                # fontTools instancer from OFL variable font
plugins/withReleaseNoInternet.js      # config plugin: strip INTERNET from release manifest
android/                              # generated by prebuild, git-ignored
```

**Structure Decision**:
- The single Expo app layout is kept and the native core goes into a local module under
  `modules/`, which autolinks.
- Screens stay in `app/` (routing) and feature logic in `src/features/*`, matching
  AGENTS.md.
- Legacy files listed in research R14 are deleted.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Second React Native root (`LibreWakeRing` in `RingActivity`) | Lock-screen flags only on the ring screen. The ring UI reuses the design system and i18n. | Flags on `MainActivity` would expose the whole app over the lock screen. A native Kotlin UI would duplicate the design system. |
| Next-occurrence logic in both Kotlin and TS | Native must compute without JS (boot, time change). JS needs it for the "time until" sentence. | A native-only call per render is async and heavier. Shared fixtures keep the two consistent. |
| "Display over other apps" permission | The clarified FR-008 requires a full-screen ring while the phone is in use. Android allows that background launch only with this exemption. | Full-screen intent alone yields a banner when unlocked. |
