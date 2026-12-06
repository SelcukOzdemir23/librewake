# Roadmap

v1 is the complete product described in the
[constitution](../.specify/memory/constitution.md). It ships as a series of spec-driven
features, each one going spec → plan → tasks → implement → PR → merge.

## v1

| # | Feature | Status |
|---|---|---|
| 001 | Foundation and reliable alarm core: design system, TR/EN, native scheduling and ringing, snooze, hold-to-stop, reboot and clock-change handling, permission notices | Merged. Verified on device: ring locked/unlocked, snooze, update. Open (to run later): reboot with Autostart on, overnight Doze, recents, late/missed boot, time zone, call, permissions (`specs/001-alarm-core/checklists/device-validation.md`) |
| 002 | Onboarding that earns trust: guided permissions, battery-optimization and manufacturer guidance, test alarm, "Ready?" indicator | Merged. Verified on device: onboarding flow, battery, Autostart, test alarm. Open, deferred to the pre-release device session: reboot with the T032/T033 fixes, MIUI lock-screen step, permission revoke checks (`specs/002-onboarding-readiness/checklists/device-validation.md`) |
| 003 | Missions: Light, Math, Step; sensor-failure fallback to emergency dismiss | Merged. Verified on device: Math, Step, Light. Open rows deferred to the pre-release session (`specs/003-wake-missions/checklists/device-validation.md`) |
| 004 | "Are you awake?" check, optional per alarm, with re-ring if it is not confirmed | Merged. Verified on device: check on time and confirmed. Open rows deferred (`specs/004-awake-check/checklists/device-validation.md`) |
| 005 | Emergency dismiss: user-set PIN, once per day | Merged. Flow checked on device; open rows deferred (`specs/005-emergency-pin/checklists/device-validation.md`) |
| 006 | Sounds: bundled set and custom sound file | In review (`specs/006-alarm-sounds/`) |
| 007 | Wake-up history and streak (on-device only) | Planned |
| 008 | Release: signed APK on GitHub Releases, CHANGELOG, README screenshots | Planned |

The order of 003–007 may change; 002 comes first because reliability depends on it.

## Release gate

v1 is **not released** until every item the constitution requires for v1 has landed:
- the "Ready?" indicator and the test alarm (Principle II)
- missions and the "Are you awake?" check (Principle III)
- onboarding (Principle VI)
- the emergency PIN (Principle III)

Before release, one device session must also close every open row in the 001 and 002 device-validation checklists.

Feature 001 explicitly defers these, as noted in `specs/001-alarm-core/plan.md`, Note 1.

## v2 (not in v1, not in the code)

- photo mission
- backup and export
- F-Droid and Play Store distribution
- iOS
