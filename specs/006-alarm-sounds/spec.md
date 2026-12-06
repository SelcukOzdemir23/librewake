# Feature Specification: Alarm Sounds

**Feature Branch**: `006-alarm-sounds`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Sounds: a bundled set and a custom sound file, per alarm (constitution v1 scope)."

## Clarifications

### Session 2026-12-06

- Q: Which sound sources? → A: The app's own bundled set, plus a sound file from the phone. No Android system sounds.
- Q: How many bundled sounds? → A: Six.
- Q: Can vibration be turned off per alarm? → A: Yes; on by default.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pick a bundled sound (Priority: P1)

In the editor sentence, the user taps the sound and picks one of six bundled sounds. Each one plays a short preview when tapped. A switch turns vibration off for this alarm.

**Why this priority**: Most people want a sound they like without hunting for files.

**Independent Test**: Pick "Chime" with vibration off. Preview plays. The alarm rings with Chime and does not vibrate.

**Acceptance Scenarios**:

1. **Given** the editor, **When** the user taps the sound part of the sentence, **Then** a picker lists six sounds by name, with the current one selected and a vibration switch.
2. **Given** the picker, **When** the user taps a sound, **Then** it is selected and a short preview plays on the alarm volume; it stops when another is tapped, the picker closes, or after 5 seconds.
3. **Given** an alarm with a chosen sound and vibration off, **When** it rings, **Then** that sound plays with the usual volume ramp and the phone does not vibrate.
4. **Given** a new alarm, **When** it is created, **Then** its sound is Classic and vibration is on.

---

### User Story 2 - Use my own sound file (Priority: P2)

The user adds a sound file from the phone. It is copied into LibreWake, appears in the picker by its name, and can be removed.

**Why this priority**: A favourite song or tone is the most-asked personalisation, but it carries risks (bad files, missing files), so it comes after the bundled set.

**Independent Test**: Add an mp3. It shows up by name, previews, and rings, also after a restart before the first unlock. Removing it switches alarms that used it to Classic.

**Acceptance Scenarios**:

1. **Given** the picker, **When** the user taps "Add from phone" and picks an audio file, **Then** LibreWake copies it, checks that it plays, and lists it by its file name.
2. **Given** the file is not playable, too large (over 20 MB), or 10 own sounds already exist, **When** it is picked, **Then** a plain sentence says why and nothing is added.
3. **Given** an own sound is removed, **When** alarms used it, **Then** they switch to Classic.
4. **Given** an own sound cannot be played when the alarm rings (damaged or missing), **When** it rings, **Then** Classic plays instead. An alarm is never silent.

---

### Edge Cases

- **The original file is deleted from the phone**: nothing changes; LibreWake keeps its own copy.
- **Restart before the first unlock**: bundled and own sounds both play (the copy lives with the alarms).
- **The test alarm and the "Are you awake?" chime** keep Classic.
- **A very short file** loops like the bundled sounds; a very long one plays from the start and loops.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Each alarm MUST have a sound (one of six bundled, or an own sound) and a vibration setting. The defaults are Classic and vibration on.
- **FR-002**: The editor sentence MUST include the sound as a slot that opens the sound picker.
- **FR-003**: The picker MUST preview a tapped sound on the alarm volume, for at most 5 seconds, and stop the preview when it closes.
- **FR-004**: Bundled sounds MUST be made in this project, with a recorded source and an MIT-compatible license.
- **FR-005**: Own sounds MUST be copied into LibreWake's storage that is readable before the first unlock, checked for playability on import, and limited to 20 MB each and 10 in total.
- **FR-006**: Removing an own sound MUST switch the alarms that use it to Classic.
- **FR-007**: If the chosen sound cannot be played at ring time, Classic MUST play instead (constitution II).
- **FR-008**: The chosen sound MUST keep the 60 s volume ramp and the mission sound ducking (003).
- **FR-009**: All new text in TR and EN. Sound names are words. Picker rows are labelled, and the vibration switch says its state.
- **FR-010**: No network. Own sound files never leave the phone.

### Key Entities

- **Alarm** (extended): `sound` (a bundled id or an own sound id), `vibrate` (on or off).
- **Own sound**: id, display name, the copied file.

## Success Criteria *(mandatory)*

- **SC-001**: Picking a bundled sound with a preview takes under 10 seconds.
- **SC-002**: Each of the six bundled sounds, and an own mp3, rings correctly in 5 of 5 runs on the reference phone, including once before the first unlock after a restart.
- **SC-003**: A damaged own sound never leads to a silent alarm (Classic plays) in 5 of 5 runs.
- **SC-004**: All new strings exist in TR and EN, and the picker passes a TalkBack walkthrough.

## Assumptions

- **Six bundled sounds**: Classic (the current one), Rising, Chime, Pulse, Bright, Calm. They are synthesized by `scripts/build-sound.py`, so their license is clear.
- **File picker**: the system document picker via `expo-document-picker` (MIT, part of Expo). No storage permission is needed.
- **Limits**: 20 MB per file and 10 own sounds keep storage small.
