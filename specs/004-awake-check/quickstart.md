# Quickstart & Validation: 004-awake-check

Build and install as in the [002 quickstart](../002-onboarding-readiness/quickstart.md).
Device checks may be batched into the pre-release device session (owner policy).

| # | Check | Expected |
|---|---|---|
| 1 | Math alarm (Easy, 1), complete it, wait 5 min with the app open | A "check at {time}" notification appears; the check shows on time with one chime; "I'm awake" closes it; nothing rings again |
| 2 | Same, app swiped from recents, phone locked | The check shows over the lock screen; the button works without unlocking |
| 3 | Let the countdown run out | The alarm rings again with its mission from zero, with no snooze; completing it leads to a new check |
| 4 | Let it time out 3 times | After the 4th mission, no check follows and an "unanswered" notification shows |
| 5 | Emergency stop, or an alarm without a mission | No check |
| 6 | Disable the alarm while the check is pending | The check is cancelled |
| 7 | TR/EN, TalkBack | Question is the heading, button labelled, countdown announced every 15 s |
