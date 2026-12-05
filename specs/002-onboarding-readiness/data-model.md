# Data Model: 002-onboarding-readiness

Persisted natively next to the 001 records, in device-protected SharedPreferences
([research R1](./research.md)).

## OnboardingProgress

| Field | Type | Rules |
|---|---|---|
| `status` | enum | `not_started`, `in_progress`, `completed`, `skipped` |
| `steps` | map of StepKey to StepState | StepState is `done`, `skipped`, or `open`. Absent means `open`. |
| `updatedAt` | int (epoch ms) | Set on every write. |

StepKey values:
- `intro`
- `notifications`
- `exactAlarms`
- `fullScreen`
- `battery`
- `autostart`
- `overlay`
- `volume`
- `test`

Transitions:
- `not_started` → `in_progress` on the first step shown.
- `in_progress` → `completed` when the last step is done or skipped.
- Any status → `skipped` when the user leaves onboarding.

Reopening keeps `completed` or `skipped` and only resets the open steps.

## ManufacturerConfirmation

| Field | Type | Rules |
|---|---|---|
| `family` | string | Matches a Manufacturers.kt entry, such as `xiaomi`. |
| `autostartConfirmed` | boolean | The user's own answer (FR-009). |
| `confirmedAt` | int or null | |

## BootEvidence

| Field | Type | Rules |
|---|---|---|
| `firstSeenBootCount` | int | Set once, on the first app start after install. |
| `receiverBootCount` | int | Updated whenever BootReceiver runs. |
| `lastCheckedBootCount` | int | The boot count at the last app start. |

**Derived:** `autostartFailed` is true when
`currentBootCount > max(receiverBootCount, firstSeenBootCount)` and the app has started
since that boot.

## TestAlarm

| Field | Type | Rules |
|---|---|---|
| `state` | enum | `none`, `pending`, `ringing`, `succeeded`, `cancelled` |
| `at` | int or null | Trigger time while `pending`. |
| `lastSuccessAt` | int or null | Kept across later tests. |

The occurrence id is reserved as `__test__`, and it never appears in `Alarm` lists.

## Readiness (computed, never stored)

The native `getReadiness()` facts, which TS evaluates into one item:

| Key | State values | Applies when |
|---|---|---|
| `notifications` | granted / missing | always |
| `exactAlarms` | granted / missing | API 31–32 |
| `fullScreen` | granted / missing | API 34+ |
| `battery` | exempt / missing | always |
| `autostart` | ok / confirmed / unknown / failed | known manufacturer family |
| `overlay` | granted / missing | always |
| `volume` | `level`, `max` | always; open when `level < 0.3 × max` |
| `test` | `lastSuccessAt` | shown as a suggestion only when every item above is fine |

**Priority** (the first open item wins): notifications, exactAlarms, fullScreen, battery,
autostart (`failed` or `unknown`), overlay, volume, then the test suggestion.
