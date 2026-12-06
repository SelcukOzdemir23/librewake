# Contract: alarm-core changes for 005

| Function | Result | Notes |
|---|---|---|
| `hasEmergencyPin()` | `boolean` | |
| `setEmergencyPin(pin)` | `void` | `pin` is 4 digits. Rejects `INVALID_PIN` for any other form, and `PIN_BUSY` while an alarm rings. |
| `emergencyStop(pin)` | `{ result: 'stopped' \| 'wrong' \| 'paused' \| 'usedToday' \| 'noPin', pausedUntil?: number }` | A right PIN with the stop available ends the ring like stop, with no awake check. |
| `startMathFallback()` | `void` | Only when the stop is unavailable. Switches the live mission to Math (Medium, 3). |
| `stopRinging()` | changed | Rejects mission alarms with `MISSION_REQUIRED`. |

- **Removed:** `RingState.emergencyAvailable`.
- **Added:** `RingState.emergency` and `MissionProgress.fallback`.
- **Error codes:** `INVALID_PIN`, `PIN_BUSY`.
- **Readiness:** `ReadinessFacts.emergencyPin: GrantFact`. `ReadinessKey` gains
  `'emergencyPin'`.
