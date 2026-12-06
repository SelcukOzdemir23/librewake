# Data Model: 005-emergency-pin

## EmergencyPin (native store)

| Field | Rules |
|---|---|
| `hash` | PBKDF2-HMAC-SHA256 of the 4 digits, base64 |
| `salt` | 16 random bytes, base64 |
| `iterations` | 120,000 |

## EmergencyUse (native store)

| Field | Rules |
|---|---|
| `lastUsedDay` | Local date `YYYY-MM-DD` of the last successful emergency stop, or null. The stop is available when this is not today (FR-008). |
| `wrongInRow` | Wrong tries since the last right one. At 5, entry pauses (FR-009). |
| `pausedUntil` | Epoch ms, or null. Set to now + 30 s at the 5th wrong try; the count then resets. |

## RingState (extends 003)

- `emergency`: `'available' | 'usedToday' | 'noPin' | 'none'`. It is `'none'` for alarms
  without a mission. It replaces 003's `emergencyAvailable`.
- `mission.fallback`: true when this ring switched to the Math fallback (FR-010).

## Readiness (extends 003)

- New fact `emergencyPin`. It applies when an enabled alarm has a mission, and is granted
  when a PIN exists (FR-005).
