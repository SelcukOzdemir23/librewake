# Device Validation: 001-alarm-core

**Purpose**: Record physical-device results for tasks T071 and T076 (SC-001–SC-004,
SC-006, SC-007). Procedure: [quickstart.md](../quickstart.md).

**Status**: Not run yet. No device was connected while implementing. Do not merge to
`main` as "validated" until every row below has a result.

**Device**: _model, Android version_ · **Build**: _commit_

## Matrix (T076)

| # | Condition | Expected | Result | Ring delay (s) |
|---|---|---|---|---|
| 1 | Locked screen | Full-screen ring with sound | | |
| 2 | Unlocked, in another app | Ring screen in front, not a banner | | |
| 3 | App removed from recents | Rings | | |
| 4 | Doze (`dumpsys deviceidle force-idle`) | Rings within the minute | | |
| 5 | Reboot, not unlocked | Native locked ring screen, hold stops it | | |
| 6 | Power on at +6 min | Late ring | | |
| 7 | Power on at +15 min | Missed notification, one-time disabled | | |
| 8 | Time zone change | Next-alarm sentence and ring follow local time | | |
| 9 | `adb install -r` update | Still rings without opening the app | | |
| 10 | Snooze | Re-rings after N min, no second snooze; snooze off shows none | | |
| 11 | Hold-to-stop | Tap and 1 s press do nothing; 1.5 s stops in < 1 s | | |
| 12 | During a call | Vibration only, sound after hang-up | | |
| 13 | Permissions revoked one by one | Notice names it, fix opens the right screen | | |

Total alarms observed (target 20, all on time): ___

- SC-002, first alarm set by someone new to the app: ___ s (target < 30 s)
- SC-004, stop latency: ___ ms (target < 1 s)

## Accessibility and display (T071)

- [ ] Largest system font: home, editor, ring screens have no clipping or overlap
- [ ] TalkBack: every slot, toggle, and button announces its purpose and value
- [ ] TR ↔ EN, light ↔ dark, 12 h ↔ 24 h switch live with no untranslated text
- [ ] Locked ring screen (row 5) readable in both themes

## Notes

- **Hermes Intl:** `nextOccurrence.ts` uses `Intl.DateTimeFormat` with `timeZone`.
  Confirm the home sentence shows correct times on the device (row 8 covers this).
