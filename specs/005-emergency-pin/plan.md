# Implementation Plan: Emergency PIN

**Branch**: `005-emergency-pin` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

## Summary

- **The PIN:** a salted PBKDF2 hash in the native, device-protected store.
- **The pure logic:** `EmergencyLogic` covers the once-per-day limit and the pause after
  5 wrong tries.
- **Ring screens:** mission alarms always show a quiet "Emergency stop" with a PIN pad,
  in both the React screen and the native pre-unlock screen.
- **When the stop is unavailable:** a stuck sensor mission switches to Math (Medium, 3).
- **Setting the PIN:** `PinSetup` runs inline in the mission picker and as the `/pin`
  screen for the readiness fix.
- **Cleanup:** the 003 interim hold-to-stop is removed.

Research: [research.md](./research.md).

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I | PIN hash and last-used date stay on the phone; no network. | Pass |
| II | A mission alarm can always be stopped: mission, PIN once a day, or Math fallback. | Pass |
| III | Emergency dismiss requires a user-set PIN, at most once per day. The transition clause is removed (2.1.0). | Pass |
| VI | The PIN is asked when it becomes relevant, with one sentence of reason. | Pass |
| VII | TR/EN. PIN keys labelled, 48dp or larger. | Pass |
| VIII | JUnit for hash, limit and pause; Jest for the PIN setup, pad and ring gating. | Pass |
| Stack | expo-secure-store is not readable before unlock. Amended in 2.1.0: alarm-path secrets are stored as salted hashes in device-protected storage (research R1). | Pass (amended) |

## Project Structure

```text
modules/alarm-core/android/src/main/java/app/librewake/alarmcore/
├── Emergency.kt          # PinHash (PBKDF2) + EmergencyLogic (pure, JUnit)
├── MissionSession.kt     # fallback session
├── RingService.kt        # auto fallback when the stop is unavailable and the sensor is stuck
├── AlarmEngine.kt        # setPin, emergencyStop, startMathFallback, ringState.emergency
├── AlarmStore.kt         # pin + use records
├── Readiness.kt          # emergencyPin fact
├── LockedRingActivity.kt # native PIN pad
└── AlarmCoreModule.kt    # bridge
src/features/emergency/   # PinSetup, PinPad, EmergencySheet (+ tests)
src/features/ring/RingScreen.tsx
src/features/missions/components/MissionPicker.tsx
app/pin.tsx
```
