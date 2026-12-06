# Device validation: 004-awake-check

Reference phone: POCO C40. Scenarios from [quickstart.md](../quickstart.md). Owner policy:
rows may be batched into the pre-release device session.

| # | Check | Expected | Result |
|---|---|---|---|
| 1 | Alarm with the check on (1 min), end the ring, app open | A "check at {time}" notification; the check shows after the delay with one chime; "I'm awake" closes it; nothing rings again | Pass 2026-12-06 (no mission, 1 min: log shows the check at +60 s, confirmed after 4 s) |
| 2 | Same, app swiped away, phone locked | The check shows over the lock screen; the button works without unlocking | Open |
| 3 | Let the countdown run out | The alarm rings again with its mission from zero and no snooze; completing it leads to a new check | Open |
| 4 | Time out three times | After the fourth mission, no check and an "unanswered" notification | Open |
| 5 | Emergency stop, or an alarm with the check off | No check | Pass in part 2026-12-06 (check off: 19:41 run, no check) |
| 6 | Disable the alarm while the check is pending | The check is cancelled | Open |
| 7 | TR/EN, TalkBack | The question is a heading, the button is labelled, the countdown is announced every 15 s | Open |
