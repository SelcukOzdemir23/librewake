# Roadmap

v1 is the complete product described in the
[constitution](../.specify/memory/constitution.md). It ships as a series of spec-driven
features, each one going spec → plan → tasks → implement → PR → merge.

## v1

| # | Feature | Status |
|---|---|---|
| 001 | Foundation and reliable alarm core: design system, TR/EN, native scheduling and ringing, snooze, hold-to-stop, reboot and clock-change handling, permission notices | Merged. Verified on device: ring locked/unlocked, snooze, update. Open (to run later): reboot with Autostart on, overnight Doze, recents, late/missed boot, time zone, call, permissions (`specs/001-alarm-core/checklists/device-validation.md`) |
| 002 | Onboarding that earns trust: guided permissions, battery-optimization and manufacturer guidance, test alarm, "Ready?" indicator | Planned. Must detect and guide MIUI **Autostart**: verified on a POCO C40 (MIUI 13) that with it off, boot broadcasts are not delivered and alarms are lost after a reboot until the app is opened |
| 003 | Missions: Light, Math, Step; sensor-failure fallback to emergency dismiss | Planned |
| 004 | "Are you awake?" check, with re-ring if it is not confirmed | Planned |
| 005 | Emergency dismiss: user-set PIN, once per day | Planned |
| 006 | Sounds: bundled set and custom sound file | Planned |
| 007 | Wake-up history and streak (on-device only) | Planned |
| 008 | Release: signed APK on GitHub Releases, CHANGELOG, README screenshots | Planned |

The order of 003–007 may change; 002 comes first because reliability depends on it.

## Release gate

v1 is **not released** until every item the constitution requires for v1 has landed:
- the "Ready?" indicator and the test alarm (Principle II)
- missions and the "Are you awake?" check (Principle III)
- onboarding (Principle VI)
- the emergency PIN (Principle III)

Feature 001 explicitly defers these, as noted in `specs/001-alarm-core/plan.md`, Note 1.

## v2 (not in v1, not in the code)

- photo mission
- backup and export
- F-Droid and Play Store distribution
- iOS
