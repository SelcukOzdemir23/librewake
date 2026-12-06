# Device validation: 006-alarm-sounds

| # | Check | Expected | Result |
|---|---|---|---|
| 1 | Tap each of the six sounds | Each previews on the alarm volume for at most 5 s; closing the sheet stops it | Open |
| 2 | Alarm with Chime, vibration off | Rings with Chime and the ramp; no vibration | Open |
| 3 | Add an mp3 from the phone | Listed by its name, previews, rings | Open |
| 4 | Restart with an own-sound alarm, do not unlock | The own sound rings | Open |
| 5 | Remove the own sound used by an alarm | The alarm shows and rings Classic | Open |
| 6 | A non-audio or 25 MB file | A plain sentence says why; nothing is added | Open |
| 7 | TR/EN, TalkBack | Rows and the vibration switch are announced | Open |
