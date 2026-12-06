# Quickstart & Validation: 005-emergency-pin

| # | Check | Expected |
|---|---|---|
| 1 | Fresh install, choose a mission | The PIN step (twice) appears, then the mission is chosen; a second mission does not ask again |
| 2 | Step alarm rings, "Emergency stop", right PIN | Stops; no awake check |
| 3 | Same day, another mission alarm, "Emergency stop" | Says today's stop is used up |
| 4 | Same day, Light alarm, sensor covered 60 s | Switches to Math; solving stops it |
| 5 | 5 wrong PINs | 30 s pause; the alarm keeps ringing |
| 6 | Pre-unlock ring with a mission | Native PIN pad stops it |
| 7 | TR/EN, TalkBack on the PIN pad | Keys labelled, state announced |
