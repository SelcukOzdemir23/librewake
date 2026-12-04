# Research: 001-alarm-core

Decisions behind [plan.md](./plan.md). Each entry: decision, rationale, alternatives.

## R1. Where the alarm core lives

- **Decision**: A local Expo module at `modules/alarm-core/`, written in Kotlin with the
  Expo Modules API. It owns scheduling, persistence of the alarm schedule, ringing
  (service, sound, vibration), boot/time-change handling, and the ring activity. It is
  autolinked, and its own `AndroidManifest.xml` merges receivers, the service, and the
  activity into the app.
- **Rationale**:
  - Constitution II requires a project-owned core.
  - A local module survives `expo prebuild --clean` because it is not edited into
    `android/`.
  - The Expo Modules API gives typed JS bindings and events with little boilerplate.
- **Alternatives**:
  - Keep `react-native-alarmageddon`: rejected by the constitution, single maintainer.
  - Hand-edit `android/app/src`: lost on every prebuild and breaks CNG.
  - Separate npm package: unnecessary for one app.

## R2. Single source of truth for alarms

- **Decision**: The native module is the source of truth. Alarms and occurrence state are
  stored natively in **device-protected** `SharedPreferences` as versioned JSON. JS reads
  them through `getAlarms()`/`getState()` and writes through `saveAlarm`/`deleteAlarm`/
  `setEnabled`. The Zustand store is an in-memory cache refreshed from native on launch,
  on foreground, and on native events. AsyncStorage is no longer used for alarms.
- **Rationale**:
  - Boot, time change, and update must reschedule without starting JS (FR-015).
  - Direct Boot means alarms must be readable before the first unlock after a reboot, so
    only device-protected storage works.
  - Two stores (AsyncStorage + native) would drift.
- **Alternatives**:
  - JS persists and mirrors to native: two sources and drift risk.
  - Room/SQLite: overkill for ≤ a few dozen records.

## R3. Scheduling API

- **Decision**: `AlarmManager.setAlarmClock(AlarmClockInfo(triggerAt, showIntent),
  operation)`, with `operation` a broadcast to `AlarmReceiver`. Exactly one system alarm
  is scheduled: the earliest pending trigger across all alarms and snoozes. It is
  recomputed after every change. `showIntent` opens the app.
- **Permissions**:
  - API 33+: `USE_EXACT_ALARM`, granted at install, intended for alarm-clock apps.
  - API 31–32: `SCHEDULE_EXACT_ALARM`, checked via `canScheduleExactAlarms()`.
- **Rationale**:
  - `setAlarmClock` is exempt from Doze and the most reliable option on OEM builds.
  - It also shows the system's next-alarm indicator.
  - One pending alarm keeps state simple and avoids per-alarm request-code bookkeeping.
- **Alternatives**:
  - `setExactAndAllowWhileIdle`: subject to idle throttling.
  - WorkManager: not exact.
  - One system alarm per user alarm: more state to keep consistent.

## R4. Next-occurrence computation and time correctness

- **Decision**:
  - Next-occurrence logic is implemented in Kotlin with `java.time`, using the system
    default zone at compute time.
  - A pure TypeScript twin exists only for display ("7 saat 20 dakika").
  - Both are tested against one shared fixture file,
    `contracts/next-occurrence.fixtures.json`.
  - Times are stored as local wall-clock hour/minute plus weekday set, never as epoch.
- **DST and clock jumps**:
  - DST gap: `ZonedDateTime.of` shifts forward, so the alarm rings at the first valid
    minute after the gap.
  - DST overlap: the earlier offset is used, so the alarm rings once.
  - Time change: `TIME_SET` and `TIMEZONE_CHANGED` trigger a full recompute.
- **Rationale**:
  - FR-016 requires wall-clock semantics.
  - Shared fixtures keep the two implementations from disagreeing.
- **Alternatives**:
  - JS computes and passes epoch to native: breaks when JS is not running at boot or
    time change.
  - A single source in JS via a headless task: slower and fragile at boot.

## R5. Ringing pipeline

- **Decision**:
  1. `AlarmReceiver` receives the trigger. It starts `RingService` as a foreground
     service of type `mediaPlayback`, which is permitted because exact-alarm broadcasts
     exempt foreground-service start.
  2. `RingService` (a) acquires a partial wake lock, (b) starts sound and vibration
     natively, and (c) posts a high-priority notification with a full-screen intent to
     `RingActivity`.
  3. If the app may draw over other apps (`Settings.canDrawOverlays`), `RingService` also
     calls `startActivity` directly, so the ring screen comes to the front while the
     phone is unlocked and in use.
- **Rationale**:
  - Sound must start within seconds even if JS is cold (SC-003). Native audio does not
    wait for the JS bundle.
  - The full-screen intent covers the locked case.
  - Android shows only a heads-up banner for full-screen intents while the device is in
    use, so meeting the clarified FR-008 needs the "display over other apps" exemption
    from background activity start restrictions.
- **Spec impact**: "Display over other apps" joins the ringing-permission set in
  FR-024/FR-025. Without it, the in-use case degrades to a banner while the alarm keeps
  ringing, and the permission message explains this.
- **Alternatives**:
  - Activity PendingIntent as the `setAlarmClock` operation: if the launch is blocked,
    nothing starts the sound.
  - JS audio (expo-audio): needs the JS runtime up first.

## R6. Ring UI host

- **Decision**: A dedicated `RingActivity` (a `ReactActivity` subclass) declared in the
  module manifest:
  - `showWhenLocked` and `turnScreenOn`
  - `excludeFromRecents`
  - `launchMode="singleTask"` in its own `taskAffinity`
  - main component `"LibreWakeRing"`

  The JS entry registers that component (`AppRegistry.registerComponent`) next to
  expo-router's `main`. The ring UI reads state from the native module and sends
  stop/snooze to it.
- **Rationale**:
  - Lock-screen flags apply only to the ring screen, not the whole app.
  - The ring UI still uses the shared design system and i18n.
  - Stop and snooze are executed natively, so they work even if JS crashes.
- **Direct Boot fallback**: before the first unlock after a reboot, credential-encrypted
  storage is unavailable. React Native or an Expo module may fail to start then. So:
  - `RingActivity` checks `UserManager.isUserUnlocked()`.
  - If the user is still locked, it shows a minimal native Kotlin ring view instead of
    the React root:
    - time and label
    - hold-to-stop (1.5 s)
    - snooze if available
    - styled from the same DESIGN.md token values, duplicated in
      `res/values/colors.xml`
  - Sound and vibration already run natively, so the user can always stop the alarm.
- **Alternatives**:
  - Set flags on `MainActivity` at runtime: the whole app could show over the lock screen.
  - Native-only Kotlin ring UI: duplicates the design system, and mission UIs in later
    features are JS.

## R7. Sound, ramp, vibration

- **Decision**:
  - **Sound:** `MediaPlayer` with `AudioAttributes(USAGE_ALARM,
    CONTENT_TYPE_SONIFICATION)`, looping the bundled default sound from `res/raw`.
  - **Ramp:** a player-level volume ramp from 0.15 to 1.0 over 60 s in 1 s steps.
    The stream volume is never touched (Assumptions).
  - **Vibration:** a repeating waveform via `Vibrator` / `VibratorManager`, with alarm
    usage attributes.
  - **Phone call:** if a call is active (`AudioManager.mode == MODE_IN_CALL`), sound
    waits and vibration continues. Sound starts when the call ends.
- **Rationale**: This meets FR-009 and the call edge case, and stays independent of JS.
- **Alternatives**: `RingtoneManager`. Rejected: its volume ramp is awkward and its looping
  behavior differs across OEMs.

## R8. Snooze, late ring, missed

- **Decision**:
  - **Occurrence state** is kept natively: `{alarmId, scheduledAt, state, snoozeUsed,
    snoozeUntil}`.
  - **Snooze** sets `snoozeUntil = now + alarm.snoozeMinutes` and reschedules (R3).
  - **Boot or update:** for each enabled alarm, the most recent missed occurrence is
    checked.
    - If it is ≤ 10 min old, ring now.
    - If it is older, post a "missed" notification. A one-time alarm is also disabled.
  - **Overlap:** the newest due alarm replaces the ringing one. The earlier one is marked
    handled.
- **Late ring path:** a late ring is never started directly from a boot broadcast.
  Android 15+ forbids starting a `mediaPlayback` foreground service from
  `BOOT_COMPLETED`. Instead the boot path schedules `setAlarmClock` for now + 5 s, so the
  ring always goes through the normal `AlarmReceiver` → `RingService` path, which is
  exempt.
- **Rationale**: Implements FR-011, FR-013, FR-017, and the edge cases. One ring path for
  every case keeps behavior identical across Android versions.

## R9. Boot, time change, update

- **Decision**: `BootReceiver` is `directBootAware` and listens for:
  - `LOCKED_BOOT_COMPLETED`, `BOOT_COMPLETED`
  - `MY_PACKAGE_REPLACED`
  - `TIME_SET`, `TIMEZONE_CHANGED`

  Each runs the same `Scheduler.rescheduleAll()`. Locked boot uses device-protected
  storage (R2).
- **Rationale**: FR-015 without opening the app; alarms work before the first unlock.

## R10. Continuous Native Generation (CNG)

- **Decision**:
  - Stop committing `android/`, and add it to `.gitignore`.
  - Express the previous manual edits through `app.json`:
    - `expo-build-properties`: `minSdkVersion 29`, `buildArchs ["arm64-v8a"]`, R8 minify
      and resource shrinking for release
    - `userInterfaceStyle: "automatic"`
  - Permissions:
    - Ringing permissions come from the module manifest.
    - `blockedPermissions` drops `RECORD_AUDIO`, `READ/WRITE_EXTERNAL_STORAGE` and
      `SYSTEM_ALERT_WINDOW`-from-libraries noise.
  - A small config plugin (`plugins/withReleaseNoInternet.js`) removes `INTERNET` from
    the **release** manifest only. Debug still needs it for Metro.
- **Rationale**:
  - Prebuild is the declared stack.
  - CNG keeps native config reviewable and reproducible.
  - Constitution I asks for a verifiable no-INTERNET release.
- **Alternatives**: Keep committing `android/`. Rejected: hand edits get lost or conflict
  on every Expo upgrade.

## R11. Localization

- **Decision**: `expo-localization` (MIT) for the device locale and 12/24-hour preference,
  plus a small typed in-house translator.
  - **Catalogs:** `src/shared/i18n/{tr,en}.ts`, with the same keys enforced by a TS type.
  - **Placeholders:** named, `{time}`. Plurals use `Intl.PluralRules` (Hermes supports
    it).
  - **Sentences:** each locale writes whole sentence templates with named slots, which
    render as `Slot` components (DESIGN.md §5).
  - **Fallback:** English.
- **Native strings**: text shown by the native side lives in Android resources inside
  the module (`res/values/strings.xml` for EN, `res/values-tr/strings.xml` for TR), so
  Android picks the device language even when JS is not running. This covers:
  - notification channel names
  - ring, snooze, and missed notifications
  - the Direct Boot ring view
- **Rationale**:
  - Two languages and a few dozen strings do not justify i18next.
  - A typed catalog makes a missing key a compile error (SC-005).
- **Alternatives**: i18next + react-i18next (MIT). Rejected: more weight than this needs.

## R12. Theme and fonts

- **Decision**:
  - `src/shared/theme/` mirrors DESIGN.md front matter: `tokens.ts` holds the light and
    dark palettes, type scale, spacing and radius.
  - `useTheme()` picks the palette via `useColorScheme()`.
  - Five static Archivo TTFs are generated from the OFL variable font with fontTools
    `varLib.instancer` by a checked-in script (`scripts/build-fonts.sh`). They are
    embedded through the `expo-font` config plugin.
  - The old tokens, Space Grotesk and Manrope are removed.
- **Rationale**: Android React Native cannot set variable axes (DESIGN.md §3). Embedding
  at build time avoids a font-loading flash.

## R13. UI primitives without new native dependencies

- **Decision**: In-house primitives built on core React Native (`Animated`, `Pressable`,
  `Modal`):
  - `BottomSheet`, `Toggle`, `HoldButton`
  - `TimePicker` (scroll-snapping hour and minute columns; AM/PM column in 12 h)
  - `DayPicker`, `Stepper` (snooze minutes)

  There is no Reanimated and no gesture-handler dependency. Reduce-motion comes from
  `AccessibilityInfo`.
- **Rationale**:
  - DESIGN.md forbids the default React Native look.
  - Keeping dependencies light keeps the `.npmrc` peer workaround harmless.
  - Hold-to-stop needs only `Pressable` timing plus an `Animated` fill.
- **Alternatives**: `@gorhom/bottom-sheet`. Rejected: pulls in Reanimated and
  gesture-handler.

## R14. What happens to legacy code

- **Decision**:
  - **Delete:** legacy screens (`app/ring.tsx`, `app/settings.tsx`, `app/alarm/create.tsx`),
    mission UI components, `AntiHalfAwake`, `EmergencyPinModal`, the old settings store,
    `useAlarmScheduler`, `useBootRescheduler`, and `system/permissions.ts`.
  - **Delete dependencies:** `react-native-alarmageddon`, `expo-audio`, `expo-haptics`.
  - **Keep as pure logic** with their tests, for later features:
    `src/features/missions/math/questions.ts`, `src/shared/utils/pinHash.ts`.
  - Re-add `expo-secure-store` and the sensors when their features land; keep
    `expo-secure-store` now only if still imported.
- **Rationale**:
  - Constitution IV: what ships must be finished.
  - Legacy UI depends on the replaced tokens.
  - The spec assumes old data is discarded.

## R15. Testing strategy

- **Decision**:
  - **TS (Jest):**
    - recurrence/display functions against the shared fixtures
    - sentence templates (every key present in both locales, placeholder names match)
    - store logic with a mocked native module
    - permission-state mapping
    - component tests for the alarm editor, home, and ring (hold-to-stop)
  - **Kotlin (JUnit, `modules/alarm-core/android/src/test`):**
    - `NextOccurrence` against the same fixtures
    - `OccurrenceState` transitions
    - the late-ring and missed decision
  - **Device:** the matrix in [quickstart.md](./quickstart.md) for SC-001/003/007/008.
- **Rationale**: Constitution VIII. Pure logic is tested on both sides; hardware
  behavior is verified on a device.
