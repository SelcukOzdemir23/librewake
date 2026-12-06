# Implementation Plan: Alarm Sounds

**Branch**: `006-alarm-sounds` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

## Summary

- **Alarm model:** `sound` (string id) and `vibrate` (boolean).
- **Bundled sounds:** six WAVs made by `scripts/build-sound.py` into `res/raw`.
- **Own sounds:** imported natively.
  - They are copied from the picked file into device-protected storage
    (`files/sounds/<id>`) and checked with a `MediaPlayer` prepare.
  - They are kept in a small library record in the alarm store.
- **Playback:** `RingService` plays the alarm's sound, falling back to Classic if it
  cannot be prepared, and vibrates only if `vibrate` is on.
- **Preview:** runs natively on the alarm stream, for at most 5 seconds.
- **Editor:** the sentence gains a `[[sound]]` slot and a `SoundPicker` sheet.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I | Files stay on the phone; no network. New dependency `expo-document-picker` (MIT, Expo). | Pass |
| II | Fallback to Classic at ring time; the copy lives in Direct Boot storage. | Pass |
| IV | Bundled set and own file, limits and failure paths. | Pass |
| V | Picker in a bottom sheet; names in words. | Pass |
| VI | No storage permission (system document picker). | Pass |
| VII | TR/EN, labelled rows, the switch announces its state. | Pass |
| VIII | JUnit for sound id validation, the library and fallback choice; Jest for the picker and slot. | Pass |

## Data model

- **`Alarm.sound`:**
  - The value is `classic | rising | chime | pulse | bright | calm`, or `own:<id>`. The
    default is `classic`.
  - An `own:` id whose sound does not exist is accepted at save time, but plays Classic.
  - Invalid forms are rejected with `INVALID_ALARM`.
- **`Alarm.vibrate`:** a boolean, default true. Old records load with Classic and true.
- **`OwnSound`:** `{ id (uuid), name (≤ 60 chars), file }`, at most 10.

## Contract (alarm-core)

| Function | Result |
|---|---|
| `listOwnSounds()` | `OwnSound[]` (`id`, `name`) |
| `importSound(uri, name)` | `OwnSound`. Errors: `SOUND_INVALID`, `SOUND_TOO_BIG`, `SOUND_LIMIT`. |
| `removeSound(id)` | `void`. Alarms using it switch to Classic. |
| `previewSound(sound)` / `stopPreview()` | `void` |

## Project Structure

```text
scripts/build-sound.py                      # six sounds
modules/alarm-core/android/src/main/
├── res/raw/alarm_{default,rising,chime,pulse,bright,calm}.wav
└── java/.../Sounds.kt                      # ids, validation, library, resolve + fallback (JUnit)
    RingService.kt, Alarm.kt, AlarmStore.kt, AlarmEngine.kt, AlarmCoreModule.kt
src/features/sounds/                        # SoundPicker, sounds.ts (names)
src/features/alarm/components/EditorSentence.tsx
```
