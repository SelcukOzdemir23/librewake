# Sound sources

| File | Source | License |
|---|---|---|
| `modules/alarm-core/android/src/main/res/raw/alarm_default.wav` (Classic) | Synthesized by `scripts/build-sound.py` (this repo) | MIT, same as the project |
| `alarm_rising.wav`, `alarm_chime.wav`, `alarm_pulse.wav`, `alarm_bright.wav`, `alarm_calm.wav` (same folder) | Synthesized by `scripts/build-sound.py` (this repo) | MIT, same as the project |

Regenerate with `python3 -I scripts/build-sound.py modules/alarm-core/android/src/main/res/raw`.

Own sounds that users add stay on their phone and are not part of the project.

The previous `assets/sounds/alarm_default.wav` had no recorded origin, so it was removed
instead of shipped with an unknown license.
