# Data Model: 003-wake-missions

## Alarm.mission (extends 001 Alarm)

| type | fields | rules |
|---|---|---|
| `none` | none | Default. Old records load as this. |
| `light` | none | Threshold 60 lux, held 3 s (fixed). |
| `math` | `difficulty`, `count` | `difficulty`: `easy`, `medium` or `hard` (default `medium`). `count`: 1–5 (default 3). |
| `step` | `steps` | 10–100, a multiple of 5 (default 30). |

Invalid values are rejected with `INVALID_ALARM`.

## MissionSession (native, in memory, one per ring)

| Field | Meaning |
|---|---|
| `type` | Copied from the primary alarm's mission. |
| `target` | The `count` (math), `steps` (step), or 3000 ms (light). |
| `progress` | Correct answers, steps since the baseline, or bright ms. |
| `lux` | Latest reading (light only), for the UI bar. |
| `sensorAvailable` | False if the sensor is missing or the permission is denied. |
| `lastProgressAt` | Drives sound ducking (10 s) for every mission, and the stall rule (60 s) for `step` and `light` only. Math never stalls into the emergency path (FR-016 covers sensors). |
| `emergencyAvailable` | `step`/`light` only: true when the sensor is unavailable, or after 60 s without progress. Always false for `math`. |

**Progress** means: a correct math answer or a math key press (ducking only), a step
counted, or bright time increasing (light at ≥ 60 lux). Lux changes below 60 are not
progress. The session lives only in memory; nothing is written to storage (FR-020).

The session is created when the ring starts and discarded on stop, on snooze, and when it
is replaced. Snooze and re-ring start from zero (FR-014).

## RingState (extends 001)

New fields:

```text
mission: { type, target, progress, lux?, difficulty? } | null
emergencyAvailable: boolean
```

## Readiness (extends 002)

New fact `activity`. It applies when any enabled alarm uses `step` on API 29+, and is
granted when `ACTIVITY_RECOGNITION` is granted. It ranks right after `notifications`.
