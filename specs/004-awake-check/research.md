# Research: 004-awake-check

## R1. The check is an engine candidate, like the test alarm

- **Decision:** The pending check is one more candidate in `Planner.plan`, under the
  reserved id `__check__`.
  - While it waits, the candidate time is `dueAt`.
  - While it shows, the candidate time is its `deadline`.
  - A real alarm due at the same moment wins.
  - The check uses the single `setAlarmClock` trigger like everything else, so it fires
    with the app closed, in Doze, and after a restart.
- **Alternatives:** a separate `AlarmManager` alarm. Rejected: two schedules can disagree,
  and 001 R3 chose a single trigger.

## R2. Native check screen

- **Decision:** `CheckActivity` is a native Activity. It is `showWhenLocked`,
  `turnScreenOn` and `directBootAware`, and is built like `LockedRingActivity`: token
  colors, Archivo fonts, string resources for TR and EN.
- It opens through a full-screen-intent notification on its own high-importance channel,
  which makes no sound of its own.
- **Rationale:**
  - FR-003: the check must appear with the app closed and over the lock screen.
  - Starting the React runtime for one question and one button adds delay and a failure
    point.
- **Alternatives:** a React screen like `RingActivity`. Rejected for the reasons above;
  revisit if the design needs more.

## R3. One chime

- **Decision:** When the check shows, the receiver plays about 2 s of the alarm sound
  (`USAGE_ALARM`, moderate volume) and one 400 ms vibration. It holds `goAsync` until
  done.
- **Rationale:** FR-006 asks for one short sound and vibration on the alarm channel.
  The alarm audio usage plays in silent mode and passes DND when alarms are allowed, like
  the ring.

## R4. Timeout and re-ring

- **Decision:** At the deadline, the trigger re-rings the same alarm through
  `startRing([alarmId], originalScheduledAt)`, and the occurrence is marked
  `snoozeUsed = true` (FR-009).
  - The check record keeps `timeouts` and changes to state `RERINGING`.
  - The next completed mission reads `timeouts`. At 3, it ends without a new check and
    posts a "check went unanswered" notification (FR-010).
- **Spec adjustment:** FR-010 said "home mentions it once". A status notification does
  that more reliably, because it is visible without opening the app, and needs no new
  home state. The spec is updated: "a notification says so once".
- One-time alarms are already disabled when the first mission completes. The re-ring
  still rings them, because the check record names the alarm.

## R5. What clears a check

- **Cleared by:**
  - confirming it
  - an emergency stop
  - saving, disabling or deleting its alarm
  - any ring of another alarm
  - a restart more than 10 minutes past its due time or deadline
- **After a restart within 10 minutes:** the check comes back as pending, due 5 s after
  start-up. This is the late-ring rule from 001; FR-012.

## R6. Copy

- **Decision:**
  - The question is "Uyanık mısın?" / "Are you awake?".
  - The button is "Uyanığım" / "I'm awake".
  - The waiting notification says "Uyanık mısın kontrolü {time}" / "Awake check at
    {time}".
  - DESIGN.md §5 is updated from "Uyandım" to "Uyanığım" (spec Assumptions).
