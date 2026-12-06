# Implementation Plan: "Are you awake?" Check

**Branch**: `004-awake-check` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

## Summary

The check is built natively, in the alarm core:
- **Start:** finishing a mission stops the ring as before, then stores a pending
  AwakeCheck due 5 minutes later.
- **Scheduling:** the check is one more candidate in the single-trigger planner, the
  same way the test alarm is. It fires with the app closed and after restarts.
- **Showing:** when the check is due, the receiver plays one chime and opens a native
  full-screen check, the same way `LockedRingActivity` opens.
- **Outcome:** confirming clears it. At the deadline the same alarm rings again with its
  mission from zero and no snooze. After 3 timeouts the alarm ends with a notification.

Research: [research.md](./research.md).

## Technical Context

**Stack**: As in 001–003. No new dependencies. No JS API change.

**Storage**: An `AwakeCheck` record in the device-protected native store
([data-model.md](./data-model.md)).

**Testing**:
- JUnit:
  - `AwakeCheckLogic`: every transition in data-model.md, the restart window, and the
    timeout limit.
  - The planner candidate.
- No new Jest tests: the check has no JS surface. Jest still runs in full.

**Constraints**:
- The check shows within 5 s of its due time (SC-001).
- One chime only.
- Direct Boot safe.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I | Local only. | Pass |
| II | Uses the same single trigger, receivers, Direct Boot store and late-ring rules as alarms. A missed check never loses the next alarm. | Pass |
| III | Implements the required "Are you awake?" check with a re-ring. | Pass |
| IV | Scope is limited to the check. History (007) is not included. | Pass |
| V | One question, one primary button, a number. No mission color (DESIGN.md §5). | Pass |
| VI | No new permission; it uses the notification and full-screen permissions from 001/002. | Pass |
| VII | TR/EN string resources. The question is a heading, the button is labelled and 48dp or more, and the countdown is announced every 15 s. | Pass |
| VIII | JUnit for the logic, plus device checks. | Pass |

## Spec adjustments

- **FR-010:** "home mentions it once" becomes "a notification says so once" (research R4).
- **DESIGN.md §5:** the button label changes to "Uyanığım" (spec Assumptions).

## Project Structure

```text
modules/alarm-core/android/src/main/java/app/librewake/alarmcore/
├── AwakeCheck.kt       # record + pure AwakeCheckLogic (JUnit)
├── Occurrence.kt       # Planner: __check__ candidate
├── AlarmEngine.kt      # finishMission, onTrigger → TriggerResult, confirmCheck, clears
├── AlarmStore.kt       # awakeCheck read/write
├── AlarmReceiver.kt    # show check + chime, or start ring
├── CheckActivity.kt    # native check screen
├── CheckChime.kt       # one short alarm-channel sound + vibration
├── Notifications.kt    # check channel, pending/showing/unanswered notices
├── RingService.kt      # sensor completion → finishMission
└── AlarmCoreModule.kt  # completeMission → finishMission; check notices
res/values{,-tr}/strings.xml
```

## Complexity Tracking

None.
