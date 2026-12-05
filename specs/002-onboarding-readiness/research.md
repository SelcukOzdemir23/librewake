# Research: 002-onboarding-readiness

Decisions behind [plan.md](./plan.md). Facts marked **(device)** were checked on the
reference phone: POCO C40, MIUI 13, Android 11.

## R1. Where onboarding and test state live

- **Decision**: Extend the native alarm-core store (device-protected SharedPreferences) with
  three records: onboarding progress, the manufacturer confirmation, and test-alarm state.
  JS reads and writes them through new module functions.
- **Rationale**:
  - Feature 001 made native storage the single source of truth, and AsyncStorage was
    removed.
  - The test alarm and the boot evidence are native anyway.
  - One store means one backup and one migration story.
- **Alternatives**: Re-adding AsyncStorage for UI state. Rejected: a second store for a few
  flags is not worth it.

## R2. Detecting that a restart did not wake the app (FR-011)

- **Decision**: Use `Settings.Global.BOOT_COUNT`, which is readable without a permission
  **(device: 8)**. The store records two values:
  - `receiverBootCount`: the boot count when `BootReceiver` last ran.
  - `firstSeenBootCount`: the boot count when the app first started.

  On every app start (module `OnCreate`), if
  `bootCount > max(receiverBootCount, firstSeenBootCount)`, the last restart did not
  deliver a boot broadcast. `autostart` is then `failed`, until a later boot broadcast
  arrives.
- **Rationale**:
  - The MIUI Autostart setting cannot be read by third-party apps.
  - Observed behavior is the only honest signal: on the device, the boot broadcast was
    logged as "Unable to launch app".
  - `firstSeenBootCount` prevents a false alarm right after install.
- **Alternatives**: Reading MIUI app ops with reflection on hidden APIs. Rejected: fragile,
  it varies by version, and it is not available to normal apps.

## R3. Manufacturer profiles (FR-008)

- **Decision**: A small table in Kotlin (`Manufacturers.kt`), matched on
  `Build.MANUFACTURER` and `Build.BRAND`, case-insensitive. Each entry lists the screens to
  try in order. The first one that resolves (`resolveActivity`) is opened. If none
  resolves, the app opens its own system details page (`ACTION_APPLICATION_DETAILS_SETTINGS`),
  and the step shows written directions.

  | Family | Match | Autostart screen | Battery screen |
  |---|---|---|---|
  | Xiaomi / Redmi / POCO (MIUI, HyperOS) | xiaomi, redmi, poco | `com.miui.securitycenter/com.miui.permcenter.autostart.AutoStartManagementActivity` **(device: resolves)** | `com.miui.powerkeeper/.ui.HiddenAppsConfigActivity` with extras `package_name` and `package_label` **(device: present)** |
  | Huawei / Honor | huawei, honor | `com.huawei.systemmanager/.startupmgr.ui.StartupNormalAppListActivity`, then `…/.optimize.process.ProtectActivity` | none |
  | OPPO / realme / OnePlus (ColorOS) | oppo, realme, oneplus | `com.coloros.safecenter/.permission.startup.StartupAppListActivity`, then `com.oplus.safecenter/…` | none |
  | Vivo | vivo | `com.vivo.permissionmanager/.activity.BgStartUpManagerActivity` | none |
  | Samsung | samsung | none (no autostart switch) | `com.samsung.android.lool/com.samsung.android.sm.ui.battery.BatteryActivity`; the generic battery step usually suffices |

  Only Xiaomi is required for v1 (spec). Other rows are best-effort: if their screen does
  not resolve, the step degrades to the app details page with directions.
- **Rationale**: These screen names come from the long-standing dontkillmyapp.com
  catalogue. Checking `resolveActivity` before launching means a renamed screen never
  crashes the app.

## R4. Battery optimization (FR-010 item 4)

- **Decision**:
  - Check `PowerManager.isIgnoringBatteryOptimizations` **(device: not whitelisted)**.
  - Request with `ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` (system dialog). This needs
    the normal permission `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`.
  - If the dialog cannot open, fall back to `ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS`.
- **Rationale**:
  - Alarm clocks are an accepted use of this exemption.
  - Distribution is GitHub only (constitution), so the Play Store policy review does not
    apply.
  - On MIUI, the per-app battery saver (R3) is a separate switch. The manufacturer step
    covers it.

## R5. Alarm volume (FR-019)

- **Decision**: `AudioManager.getStreamVolume/getStreamMaxVolume(STREAM_ALARM)`.
  - Below 30% counts as an open item.
  - The fix calls `setStreamVolume(STREAM_ALARM, ceil(0.7 × max), FLAG_SHOW_UI)`, but only
    on the user's tap.
  - If that throws (some OEM or Do Not Disturb policies), the app opens
    `Settings.ACTION_SOUND_SETTINGS`.
- **Rationale**:
  - The alarm stream needs no special permission.
  - `FLAG_SHOW_UI` makes the change visible to the user.

## R6. Test alarm through the real ring path (FR-012–015)

- **Decision**: A reserved occurrence id `__test__`.
  - **Scheduling:** `scheduleTest()` stores `{at: now + 60 s, state: pending}`, and
    `Planner.plan` treats it as one more candidate.
  - **Ringing:** when it fires, `RingLogic.startRing` creates a live occurrence for
    `__test__`. `ringState()` returns a synthetic state with `isTest: true`, the scheduled
    hour and minute, an empty label, and snooze unavailable.
  - **Stopping:** stop records `lastTestSuccessAt` and clears the test.
  - **Precedence:** if a real alarm replaces it, the test is marked `cancelled`, not
    succeeded.
  - **Isolation:** test entries never enter the alarm list. `endRing` ignores ids that are
    not alarms.
- **Rationale**: The test exercises exactly the code that real alarms use: receiver,
  service, sound, activity, and hold-to-stop. That is the point of a test (SC-004).
- **Alternatives**: A fake ring screen with no scheduling. Rejected: it would prove
  nothing.

## R7. Readiness computation (FR-016–020)

- **Decision**:
  - **Native side:** `getReadiness()` returns raw facts: the four permissions from 001,
    battery exemption, `manufacturer {family, hasAutostartScreen}`,
    `autostart {state: ok | unknown | confirmed | failed}`, `volume {level, max}`, and
    `lastTestSuccessAt`.
  - **TS side:** `src/features/readiness/evaluate.ts` turns these facts into the single
    item to show, using the spec order. It is pure and unit-tested.
  - **Autostart states:**
    - `ok`: a boot broadcast was seen after first start.
    - `confirmed`: the user said it is on, and no failure has been seen yet.
    - `unknown`: a known manufacturer and no answer yet.
    - `failed`: R2 detected a missed broadcast.
    - No manufacturer profile: the item does not apply.
- **Rationale**: Priority rules are product logic that changes often, so they live in TS,
  where they are easy to test. Platform facts stay native.

## R8. Navigation

- **Decision**: A new route `app/onboarding.tsx`.
  - `_layout.tsx` redirects to it while onboarding is neither completed nor skipped.
  - Home's readiness line and a quiet "Set up this phone" link reopen it.
  - Each step is a component in `src/features/onboarding/steps/`.
  - The step list is computed once per entry from the readiness facts, so finished or
    inapplicable steps never show (FR-004).
  - Returning from a settings screen re-checks the facts (`AppState` active).
- **Rationale**: This fits Expo Router and keeps steps testable one by one.
