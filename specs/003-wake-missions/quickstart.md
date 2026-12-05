# Quickstart & Validation: 003-wake-missions

Build, install, and run the automated gates as in
[002 quickstart](../002-onboarding-readiness/quickstart.md). Device checks run on the
reference phone (POCO C40). Owner policy: device checks may be batched into the
pre-release device session.

| # | Check | Expected |
|---|---|---|
| 1 | Pick each mission in the editor | The sentence and the home block show it, in its color with its glyph. Step asks for activity recognition once. |
| 2 | Math (Medium, 3) | Wrong answers give a new problem. Three correct answers end the ring. Sound drops while typing and comes back after 10 s idle. |
| 3 | Step (20), phone shaken in place | No steps counted. |
| 4 | Step (20), walk with the phone in a pocket, screen off | The ring ends at 20 steps without looking at the phone. |
| 5 | Light, dark room, screen toward the face | Not completed. |
| 6 | Light, ceiling light on | Completes after 3 s at 60 lux or more. |
| 7 | Light mission with the light sensor covered for 60 s | "Emergency stop" appears and works. |
| 8 | Snooze during a mission | The re-ring starts the mission from zero. |
| 9 | Revoke activity recognition with a Step alarm enabled | The readiness line names it, and the fix requests it. |
