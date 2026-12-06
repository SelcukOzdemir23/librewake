# Device validation: 005-emergency-pin

Reference phone: POCO C40. Scenarios from [quickstart.md](../quickstart.md).

| # | Check | Expected | Result |
|---|---|---|---|
| 1 | Choose a mission with no PIN | PIN step (twice), then the mission is chosen; a second mission does not ask | Open |
| 2 | Mission alarm rings, "Emergency stop", right PIN | Stops; no awake check | Open |
| 3 | Same day, another mission alarm, "Emergency stop" | Says today's stop is used up, no pad | Open |
| 4 | Same day, Light alarm, sensor covered 60 s | Switches to Math; solving stops it | Open |
| 5 | 5 wrong PINs | 30 s pause; the alarm keeps ringing | Open |
| 6 | Pre-unlock ring with a mission (restart, PIN set) | Native PIN pad stops it | Open |
| 7 | TR/EN, TalkBack on the PIN pad | Keys labelled, digits entered announced | Open |
