# Feature Specification: Emergency PIN

**Feature Branch**: `005-emergency-pin`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Emergency dismiss with a user-set PIN, once per day (constitution III). Replaces the interim hold-to-stop emergency path from 003."

## Clarifications

### Session 2026-12-06

- Q: When is the PIN created? → A: The first time the user picks a mission for any alarm. Users who never use missions never see a PIN.
- Q: When is the emergency stop offered? → A: Always on a mission alarm's ring screen, as a quiet control that asks for the PIN.
- Q: What if today's emergency stop is used up and the sensor does not work? → A: The alarm falls back to a Math mission, which needs no sensor. It never becomes impossible to stop.
- Q: What if the PIN is forgotten? → A: While no alarm is ringing, the user can set a new PIN without the old one.
- Q: (After the device test) When exactly is the PIN asked? → A: After the mission and its settings are chosen, when the picker is closed. Leaving the PIN step puts the previous mission back.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Set the PIN with the first mission (Priority: P1)

The first time the user picks a mission for an alarm, LibreWake asks for a 4-digit emergency PIN, entered twice. In one sentence, it explains that the PIN stops a mission alarm in a real emergency, once a day.

**Why this priority**: The emergency stop cannot exist without a PIN, and the first mission is the moment it becomes relevant.

**Independent Test**: Choose a mission on a fresh install. The PIN step appears. After the PIN is set, the mission is chosen. Choosing a second mission does not ask again.

**Acceptance Scenarios**:

1. **Given** no PIN exists, **When** the user picks Light, Math or Step, sets its details and closes the picker, **Then** a PIN step appears with a one-sentence reason, asking for 4 digits twice.
2. **Given** the two entries differ, **When** the second is submitted, **Then** the step says so and asks again, without changing the mission.
3. **Given** the user leaves the PIN step, **When** the picker closes, **Then** the previous mission is restored.
4. **Given** a PIN exists and no alarm is ringing, **When** the user chooses "Change emergency PIN" in the mission picker, **Then** they set a new PIN twice, without the old one.

---

### User Story 2 - Stop a mission alarm in an emergency (Priority: P1)

On a mission alarm's ring screen, a quiet "Emergency stop" is always at the bottom. It asks for the PIN. The right PIN stops the alarm. This works once per day.

**Why this priority**: Real emergencies happen, and a sensor can fail. The PIN keeps this escape deliberate, not something done half-asleep.

**Independent Test**: A Step alarm rings. Tap "Emergency stop" and enter the PIN: the alarm stops, and no "Are you awake?" check follows. The next mission alarm the same day does not accept the emergency stop.

**Acceptance Scenarios**:

1. **Given** a mission alarm is ringing, **When** the screen shows, **Then** "Emergency stop" is at the bottom as a quiet control, whatever the mission's progress.
2. **Given** the user taps it, **When** the PIN pad opens, **Then** the alarm keeps ringing, and the right PIN stops it like a stop (one-time alarms are disabled, the next occurrence is planned). No "Are you awake?" check follows.
3. **Given** a wrong PIN, **When** it is submitted, **Then** the pad clears and says so. After 5 wrong tries in a row, entries pause for 30 seconds.
4. **Given** the emergency stop was already used today, **When** the user taps it, **Then** the screen says today's emergency stop is used up and the mission must be finished.
5. **Given** the emergency stop was used today and the mission's sensor is missing, denied or stalled for 60 seconds, **When** that happens, **Then** the mission switches to Math (Medium, 3) so the alarm can still be stopped.
6. **Given** no PIN exists (a mission alarm saved before this feature), **When** the user taps "Emergency stop", **Then** the mission switches to Math (Medium, 3), and home asks for a PIN afterwards.

---

### Edge Cases

- **Alarms without a mission** keep hold-to-stop and show no emergency stop.
- **Before the first unlock after a restart** (native ring screen): the emergency stop asks for the PIN on a native pad. If today's emergency stop is used up, the screen asks the user to unlock the phone to finish the mission.
- **The day changes while ringing**: the limit is per calendar day in local time. A new day restores the emergency stop.
- **The PIN is changed**: the daily limit is unchanged.
- **The test alarm** has no mission and no emergency stop.

## Requirements *(mandatory)*

### Functional Requirements

**PIN**
- **FR-001**: The PIN MUST be exactly 4 digits, entered twice to set.
- **FR-002**: When no PIN exists and the user closes the picker with a mission chosen, the PIN step MUST appear, with one sentence explaining the emergency stop. The mission's settings are chosen first. If the user leaves the PIN step, the previous mission MUST be restored.
- **FR-003**: The mission picker MUST offer "Change emergency PIN". While no alarm is ringing, it sets a new PIN without the old one.
- **FR-004**: The PIN MUST NOT be stored in a recoverable form. Only a salted, slow hash is kept, on the phone, readable before the first unlock.
- **FR-005**: The readiness line MUST name a missing PIN when an enabled alarm has a mission, with a fix that opens the PIN step.

**Emergency stop**
- **FR-006**: A ringing mission alarm MUST always show "Emergency stop" as a quiet control. Alarms without a mission MUST NOT.
- **FR-007**: The emergency stop MUST ask for the PIN on an in-app pad, labelled 48dp keys, working over the lock screen. The right PIN stops the ring with the same effects as stop. No "Are you awake?" check follows.
- **FR-008**: The emergency stop MUST work at most once per calendar day (local time). Once used, tapping it MUST say so plainly.
- **FR-009**: After 5 wrong PINs in a row, entry MUST pause for 30 seconds. The alarm keeps ringing.
- **FR-010**: When the emergency stop is unavailable (used today, or no PIN) and the mission cannot be completed (sensor missing, denied or stalled 60 s), or the user taps the emergency stop without a PIN, the mission MUST switch to Math (Medium, 3) for this ring.
- **FR-011**: The interim hold-to-stop emergency path from 003 MUST be removed (constitution transition clause ends).

**Foundation**
- **FR-012**: All new text in TR and EN; plain, no jokes (DESIGN.md §6: no jokes on the emergency dismiss).
- **FR-013**: No network. The PIN hash and the last-used date are the only stored data.

### Key Entities

- **Emergency PIN**: a salted hash of 4 digits, plus the salt and the hash parameters.
- **Emergency use**: the local date the emergency stop was last used, plus the count of wrong tries in a row and the pause end time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Setting the PIN with the first mission takes under 20 seconds.
- **SC-002**: The emergency stop with the right PIN ends the ring in under 10 seconds, in 5 of 5 runs, locked and unlocked.
- **SC-003**: A second emergency stop on the same day is refused in 5 of 5 runs, and a mission alarm can always still be stopped (mission or Math fallback).
- **SC-004**: The PIN cannot be read back from the phone's app storage.
- **SC-005**: All new strings exist in TR and EN, and the PIN pad passes a TalkBack walkthrough.

## Assumptions

- **4 digits**: easy to type half-awake when really needed, enough to stop casual dismissal. The aim is deliberateness, not security against attackers.
- **Calendar day, local time**: matches how people think about "once a day".
- **Math fallback (Medium, 3)**: needs no sensor and still takes deliberate effort.
- **Readable before unlock**: the hash lives in device-protected storage with the alarms, so the native screen can check it before the first unlock (constitution's expo-secure-store is not readable then; plan records this).
