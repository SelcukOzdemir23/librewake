# Contract: alarm-core changes for 004

The JS module API does not change. The changes are inside the native core:

| Where | Change |
|---|---|
| `AlarmEngine.finishMission()` | Replaces the plain stop for mission completion (math `completeMission`, sensor completion in `RingService`). It stops the ring like `stop()`, then creates or clears the AwakeCheck per data-model.md. |
| `AlarmEngine.stop()` | Unchanged behavior; it also clears any check (the emergency stop is an escape, FR-001). |
| `AlarmEngine.onTrigger()` | Returns `TriggerResult(ring: RingState?, check: AwakeCheck?)`. If the check is due, it changes to SHOWING and is returned. At the deadline it re-rings. |
| `AlarmEngine.confirmCheck()` | SHOWING → cleared; reschedules. |
| `Planner.plan(..., checkAt)` | New candidate `__check__`. |
| `CheckActivity` | The native check screen (research R2). |
| Notifications | New channel `librewake_check`, plus `showCheck`, `showCheckPending`, `showCheckUnanswered` and `clearCheck`. |

The JS-visible behavior that changes: after `completeMission()`, a check may follow
5 minutes later. `RingState` and the TS types are unchanged.
