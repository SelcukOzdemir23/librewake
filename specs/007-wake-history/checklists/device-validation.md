# Device validation: 007-wake-history

| # | Check | Expected | Result |
|---|---|---|---|
| 1 | Tabs | Alarms, History, Settings switch with one tap; selected tab is clear | Open |
| 2 | Mission alarm ended with the app closed | Shows in History on next open; streak counts it | Open |
| 3 | Snooze, then finish | Listed as "snoozed first"; the day is not successful | Open |
| 4 | Delete history | Asks once; empty state shows | Open |
| 5 | Settings items | Setup reopens onboarding; PIN change works; About shows the version | Open |
| 6 | TR/EN, TalkBack | Tabs announce selection; day marks have one summary | Open |
