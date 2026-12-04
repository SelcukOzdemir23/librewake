# Contract: `alarm-core` native module (JS ⇄ Kotlin)

The only bridge between the app and the alarm core. Types are defined in
`modules/alarm-core/src/AlarmCore.types.ts` (shapes from [data-model.md](../data-model.md)).
All functions are async. Any failure rejects with an `AlarmCoreError`, whose `code` is one
of the values listed below; nothing is swallowed.

## Functions

| Function | Input | Result | Notes |
|---|---|---|---|
| `getAlarms()` | none | `Alarm[]` | Sorted by `hour`, `minute`, then `createdAt`. |
| `saveAlarm(alarm)` | `Alarm` (new or existing `id`) | `{ alarm: Alarm, nextTriggerAt: number \| null }` | Validates input, persists it, and reschedules. Replaces any existing schedule for that id (FR-002). |
| `setEnabled(id, enabled)` | `string`, `boolean` | `{ nextTriggerAt: number \| null }` | Disabling cancels a pending snooze. |
| `deleteAlarm(id)` | `string` | `void` | Cancels everything for the id. |
| `getRingState()` | none | `RingState \| null` | `{ alarmId, label, state: 'ringing' \| 'snoozed', snoozeAvailable, snoozeUntil }` |
| `stopRinging()` | none | `void` | Called after hold-to-stop completes. Stops sound, vibration and the service, then applies the transition rules. |
| `snooze()` | none | `{ snoozeUntil: number }` | Rejects with `SNOOZE_UNAVAILABLE` if snooze is off or already used. |
| `getPermissions()` | none | `PermissionStatus` | |
| `openPermissionSettings(key)` | `PermissionKey` | `void` | Opens the system screen listed in data-model.md. |

## Events (`addListener`)

| Event | Payload | When |
|---|---|---|
| `onAlarmsChanged` | `{}` | The native side changed alarms by itself: one-time alarm disabled after a ring or miss, reschedule after boot or time change. |
| `onRingStateChanged` | `RingState \| null` | Ringing started, snoozed, or stopped. |

## Error codes

| Code | Meaning |
|---|---|
| `INVALID_ALARM` | A field fails validation. The message names the field. |
| `NOT_FOUND` | No alarm with that id. |
| `LIMIT_REACHED` | There are already 50 alarms. |
| `SNOOZE_UNAVAILABLE` | Snooze is off or already used. |
| `STORAGE_FAILED` | Persisting failed. The previous state is kept (spec edge case). |
| `SCHEDULE_FAILED` | The system refused the schedule, for example because exact alarms are not permitted. |

## Ring UI entry

- `RingActivity` mounts the JS component registered as `"LibreWakeRing"`.
- The component reads `getRingState()` on mount and subscribes to `onRingStateChanged`.
- When the state becomes `null`, the activity finishes itself.

## Guarantees

- Every mutating call persists first, then schedules. If scheduling fails, the call
  rejects but the data is kept, and the next reschedule trigger retries.
- After any mutating call resolves, exactly one system alarm is pending for the earliest
  future trigger, or none if nothing is enabled.
