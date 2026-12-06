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
| 006 | Sounds: bundled set and custom sound file | Merged. Owner checked sound picking and own files on device |
| 007 | Wake-up history and streak (on-device only), bottom tabs with History and Settings | Merged. Device rows open (`specs/007-wake-history/checklists/device-validation.md`) |
| 008 | Release: signed APK on GitHub Releases, CHANGELOG, README screenshots | Released as v1.0.0 (2026-12-06) |

The order of 003–007 may change; 002 comes first because reliability depends on it.

## Release gate

v1 is **not released** until every item the constitution requires for v1 has landed:
- the "Ready?" indicator and the test alarm (Principle II)
- missions and the "Are you awake?" check (Principle III)
- onboarding (Principle VI)
- the emergency PIN (Principle III)

Owner decision (2026-12-06): v1.0.0 is published after the emulator walkthrough and the
device checks done so far. The remaining open rows of the 001–007 device-validation
checklists are closed in the following releases.

### Design and polish pass before release (owner notes, 2026-12-06)

Done in `fix/design-pass` (owner checked on device, 2026-12-06):
- **Logo and app icon:** a half sun rising on a horizon (`scripts/build-icon.py`), as the
  launcher, adaptive, monochrome and splash icons, and in the home header.
- **New-alarm screen:** the sentence stays, one clause per line (owner's choice).
- **Theme colors:** warm neutral light and dark palettes (contrast re-checked).
- **Bottom tabs:** a floating capsule; the selected tab is an ink pill.
- **Readiness:** a small chip (dot + one word) that opens the sentence and its fix; "Bu
  telefonu hazırla" moved to Settings.
- **Ring screen:** the heads-up banner is dropped once the screen shows; less top space.

Feature 001 explicitly defers these, as noted in `specs/001-alarm-core/plan.md`, Note 1.

## v2 (not in v1, not in the code)

- daily mood check-in in History (owner idea, 2026-12-06): a mood emoji, a short note and
  an optional photo each day, on the phone only, shown next to the streak
- photo mission
- backup and export
- F-Droid and Play Store distribution
- iOS
