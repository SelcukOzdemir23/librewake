# Data Model: 001-alarm-core

Stored natively in device-protected `SharedPreferences` as JSON (see research R2). JS
mirrors the same shapes as TypeScript types in `modules/alarm-core/src/AlarmCore.types.ts`.

## Alarm

| Field | Type | Rules |
|---|---|---|
| `id` | string (UUID v4) | Immutable, unique. |
| `hour` | int 0–23 | Local wall-clock hour. |
| `minute` | int 0–59 | |
| `label` | string | 0–40 characters after trimming. Empty means no label. |
| `repeatDays` | int[] | ISO weekdays 1 (Mon) – 7 (Sun), unique, sorted. Empty means one-time. |
| `snoozeMinutes` | int or null | `null` means snooze off. Otherwise 1–10. Default 5. |
| `enabled` | boolean | |
| `createdAt` | int (epoch ms) | Set once. Used to order equal times. |

**Validation**:
- The native side rejects invalid records with a typed error (`INVALID_ALARM`). JS
  validates first so the user never sees that error.
- Up to 50 alarms are allowed (spec: at least 30).

**Derived values, never stored**:
- `nextTriggerAt(now, zone)`: the next occurrence per research R4, or `null` if disabled.
- `isOneTime`: true when `repeatDays` is empty.

## Occurrence

The state of the current or most recent ring for an alarm. Each alarm has at most one
live occurrence.

| Field | Type | Rules |
|---|---|---|
| `alarmId` | string | References an Alarm. Removed when the alarm is deleted. |
| `scheduledAt` | int (epoch ms) | The wall-clock trigger it was created for. |
| `state` | enum | `scheduled`, `ringing`, `snoozed`, `stopped`, `missed` |
| `snoozeUsed` | boolean | Becomes true on the first snooze. |
| `snoozeUntil` | int or null | Set only while `snoozed`. |

### State transitions

```mermaid
stateDiagram-v2
  [*] --> scheduled: alarm enabled or next occurrence computed
  scheduled --> ringing: trigger fires, or boot within 10 min of scheduledAt
  scheduled --> missed: boot more than 10 min after scheduledAt
  ringing --> snoozed: snooze and snoozeMinutes not null and not snoozeUsed
  snoozed --> ringing: snoozeUntil reached
  ringing --> stopped: hold-to-stop completed
  ringing --> stopped: replaced by a newer due alarm
  snoozed --> stopped: alarm disabled or deleted
  stopped --> [*]
  missed --> [*]
```

**After `stopped` or `missed`**:
- **One-time alarm:** `enabled` becomes false.
- **Repeating alarm:** a new `scheduled` occurrence is created for the next matching day.

## PermissionStatus

Computed on demand by the native module. It is never stored.

| Key | Meaning | Missing when | Fix target |
|---|---|---|---|
| `notifications` | Can post the ring notification | API 33+ and `POST_NOTIFICATIONS` denied | App notification settings |
| `exactAlarms` | Can schedule exact alarms | API 31–32 and `canScheduleExactAlarms()` false | `ACTION_REQUEST_SCHEDULE_EXACT_ALARM` |
| `fullScreen` | Can show the ring screen over the lock screen | API 34+ and `canUseFullScreenIntent()` false | `ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT` |
| `overlay` | Can bring the ring screen in front while the phone is in use | `Settings.canDrawOverlays()` false | `ACTION_MANAGE_OVERLAY_PERMISSION` |

The value is `{ key: { granted: boolean } }`. UI copy for each key lives in i18n.

## JS-only state (Zustand, in memory)

- `alarms: Alarm[]` and `occurrences: Record<alarmId, Occurrence>`. Refreshed from native.
- `permissions: PermissionStatus`. Refreshed on launch and on every foreground.
- Nothing about alarms is persisted in JS.
