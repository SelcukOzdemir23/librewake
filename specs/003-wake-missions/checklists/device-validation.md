# Device validation: 003-wake-missions

Reference phone: POCO C40 (MIUI 13, Android 11). Owner policy (2026-12-05): these rows are
batched into the pre-release device session together with the open rows of 001 and 002.
Scenarios come from [quickstart.md](../quickstart.md).

| # | Check | Expected | Result |
|---|---|---|---|
| 1 | Pick each mission in the editor | The sentence and the home block show it, in its color with its glyph. Step asks for activity recognition once. | Open |
| 2 | Math (Medium, 3) | Wrong answers give a new problem. Three correct answers end the ring. Sound drops while typing and comes back after 10 s idle. | Open |
| 3 | Step (20), phone shaken in place | No steps counted. | Open |
| 4 | Step (20), walk with the phone in a pocket, screen off | The ring ends at 20 steps without looking at the phone. | Open |
| 5 | Light, dark room, screen toward the face | Not completed. | Open |
| 6 | Light, ceiling light on | Completes after 3 s at 60 lux or more. | Open |
| 7 | Light mission with the light sensor covered for 60 s | "Emergency stop" appears and works. | Open |
| 8 | Snooze during a mission | The re-ring starts the mission from zero. | Open |
| 9 | Revoke activity recognition with a Step alarm enabled | The readiness line names it, and the fix requests it. | Open |
| 10 | Pre-unlock ring (restart, PIN set) with Step and Math | Step shows its count as text; Math offers only the emergency stop. | Open |
| 11 | TR/EN, TalkBack, largest font | Mission picker and ring screens are translated, labelled and not clipped; the number pad keys are announced. | Open |

## Open before the v1 release

All rows. If row 5 fails (the screen alone reaches 60 lux), the light threshold goes back
to clarify (spec Assumptions).
