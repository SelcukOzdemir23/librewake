# Changelog

All notable changes are listed here. Versions follow [SemVer](https://semver.org/).

## [1.0.0] - 2026-12

The first release. Each line links to its spec.

### Added
- Reliable alarm core: native scheduling, ringing over the lock screen, volume ramp,
  snooze once per ring, restarts (also before the first unlock), updates, clock and time
  zone changes, missed-alarm notices ([001](specs/001-alarm-core/)).
- Onboarding, readiness status and a test alarm through the real alarm path, with
  Xiaomi/Redmi/POCO Autostart and lock-screen guidance ([002](specs/002-onboarding-readiness/)).
- Missions: Math, Steps and Light; sound drops while you make progress
  ([003](specs/003-wake-missions/)).
- "Are you awake?" check, optional per alarm, with re-ring if unanswered
  ([004](specs/004-awake-check/)).
- Emergency PIN, once per day, with a Math fallback ([005](specs/005-emergency-pin/)).
- Six bundled sounds, own sound files and vibration per alarm ([006](specs/006-alarm-sounds/)).
- History and streak, bottom tabs and settings ([007](specs/007-wake-history/)).
- Warm light and dark palettes, the LibreWake mark and app icon.
- Signed release APK for arm64-v8a and armeabi-v7a, without the INTERNET permission
  ([008](specs/008-release/)).
