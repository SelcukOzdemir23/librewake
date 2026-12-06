# Research: 005-emergency-pin

## R1. Where the PIN lives

- **Decision:** The PIN hash is PBKDF2-HMAC-SHA256 with a random 16-byte salt and
  120,000 iterations. It is stored in the native alarm store, which is device-protected
  storage, next to the alarms. Verification happens natively with a constant-time
  comparison.
- **Rationale:**
  - The native ring screen must check the PIN before the first unlock (Direct Boot).
    expo-secure-store and the Android Keystore are not usable then.
  - A salted slow hash means app storage never holds the PIN (SC-004).
  - A 4-digit PIN cannot resist offline brute force; the goal is deliberateness
    (spec Assumptions).
- **Constitution:** the stack line names expo-secure-store for secrets. This is amended
  in 2.1.0: alarm-path secrets are stored as salted hashes in the device-protected
  native store.

## R2. Daily limit and wrong tries

- **Decision:** `EmergencyUse { lastUsedDay: "YYYY-MM-DD" (local), wrongInRow, pausedUntil }`
  is stored natively. The pure `EmergencyLogic` decides availability, pauses (5 wrong →
  30 s), and records a use.

## R3. Math fallback

- **Decision:** `MissionSession` gains a fallback mode.
  - The ring service swaps the live session for `Math(medium, 3)` when the emergency stop
    is unavailable (used today, or no PIN) and the sensor session needs the emergency path
    (missing, denied, or stalled 60 s).
  - The user can also ask for the swap by tapping the emergency stop with no PIN
    (`startMathFallback()`).
  - `RingState.mission` then reports math with `fallback: true`, and `completeMission()`
    accepts it.
- **Rationale:** the alarm never becomes unstoppable, and no stop happens without effort.

## R4. Emergency control on the ring screen

- **Decision:** For mission alarms, `RingState.emergency` is `available`, `usedToday` or
  `noPin`.
  - The React ring screen always shows a quiet "Emergency stop". It opens an in-screen
    PIN pad that calls `emergencyStop(pin)`.
  - `stopRinging()` refuses mission alarms with `MISSION_REQUIRED`. The interim
    hold-to-stop from 003 is removed.
  - `LockedRingActivity` gets a native 4-digit pad. If the emergency stop is used up there,
    it says to unlock the phone and finish the mission.

## R5. Setting the PIN

- **Decision:** `PinSetup` is a two-step component (enter, confirm), used in two places:
  - inline in the mission picker, when no PIN exists or "Change emergency PIN" is chosen
  - as the `app/pin.tsx` screen, for the readiness fix
- `setEmergencyPin` refuses while an alarm is ringing (FR-003).
