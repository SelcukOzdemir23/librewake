# Tasks: Alarm Sounds

- [ ] T001 `scripts/build-sound.py`: six named sounds → `res/raw/alarm_<id>.wav` (`alarm_default.wav` stays Classic). Update `assets/sounds/SOURCES.md` (FR-004).
- [ ] T002 [P] Write `SoundsTest.kt`, then `Sounds.kt`: bundled ids, `own:` form validation, library limits (10, 20 MB, name ≤ 60), and resolving a sound to a playable source with a Classic fallback (FR-005..007).
- [ ] T003 `Alarm.kt` `sound` and `vibrate`, including JSON, the map and validation, with old records defaulting. Extend `AlarmValidationTest.kt`.
- [ ] T004 `AlarmStore.kt` own-sound library. `AlarmEngine.removeSound` switches the alarms that use the sound to Classic.
- [ ] T005 `RingService.kt`: play the alarm's sound, fall back to Classic when preparing fails, vibrate only when `vibrate` is on. The test alarm and the check chime use Classic.
- [ ] T006 Module and bridge: `listOwnSounds`, `importSound` (copy from `file://` or `content://` into device-protected `files/sounds`, check with MediaPlayer, apply the limits), `removeSound`, `previewSound`, `stopPreview` (alarm stream, 5 s). Add the TS types, the fake, and the error codes.
- [ ] T007 Install `expo-document-picker`. `src/features/sounds/SoundPicker.tsx`: six rows with preview, own sounds with a remove action, "Add from phone", vibration switch, and plain errors.
- [ ] T008 Editor `[[sound]]` slot, TR/EN strings, Jest tests (picker, slot, import errors, remove).
- [ ] T009 Device checklist, ROADMAP and DECISIONS; gates (tsc, lint, Jest, JUnit, release build).
