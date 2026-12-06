# Feature Specification: "Are you awake?" Check

**Feature Branch**: `004-awake-check`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "After an alarm with a mission is completed, a full-screen check appears with a single question, one primary button and a countdown shown as a number. If the user doesn't confirm in time, the alarm rings again (same alarm, same mission, from zero). Per constitution III and DESIGN.md §5 (no mission color). Neutral copy. Works over the lock screen and when the app is closed. Decide which alarms get the check, the countdown, the delay, how many re-rings, snooze interplay; the test alarm is excluded."

## Clarifications

### Session 2026-12-06

- Q: How long after the mission ends should the check appear? → A: 5 minutes.
- Q: How long does the user have to confirm? → A: 60 seconds; then the alarm rings again.
- Q: Which alarms get the check? → A: Only alarms with a mission (Light, Math, Step).
- Q: How many times may an unconfirmed check re-ring? → A: At most 3; after that the alarm ends and home says so once.
- Q: (After the first device test) Is the check required, and only for mission alarms? → A: No. Each alarm turns it on or off in the editor; off by default. It works with or without a mission. When there is no mission, it follows the hold-to-stop.
- Q: Which time can the user set? → A: The delay, 1–10 minutes per alarm (default 5). The 60 s countdown stays fixed.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Confirm being awake after a mission (Priority: P1)

The user finishes the mission and the alarm stops. A short while later, the phone asks once, plainly: "Are you awake?". One tap on the button ends the alarm for good.

**Why this priority**: This is the whole feature. A mission proves the user was up for a minute; the check proves they stayed up (constitution III).

**Independent Test**: An alarm with the check on rings. The user completes its mission (or holds to stop, if it has none). At the set delay, the check appears with a countdown. A tap on the button closes it, and nothing rings again.

**Acceptance Scenarios**:

1. **Given** an alarm with the check on was just ended normally, **When** its delay passes, **Then** a full-screen check appears with the question, one button and a countdown number, together with one short sound and vibration so it is noticed.
2. **Given** the check is showing, **When** the user taps the button, **Then** the check closes and the occurrence is finished. Nothing rings again for it.
3. **Given** the phone is locked, **When** the check appears, **Then** it shows over the lock screen and the button works without unlocking.
4. **Given** the app was closed or removed from recents after the mission, **When** the delay passes, **Then** the check still appears on time.
5. **Given** the user is waiting for the check, **When** they look at the notifications, **Then** a quiet notification says when the check will come.

---

### User Story 2 - Re-ring when the check is not confirmed (Priority: P1)

If the user does not confirm before the countdown ends, the same alarm rings again with the same mission, starting from zero.

**Why this priority**: Without the re-ring, the check is only a question that can be ignored.

**Independent Test**: Complete a mission, let the check time out. The alarm rings again with its mission from zero. Completing it leads to another check.

**Acceptance Scenarios**:

1. **Given** the check is showing, **When** the countdown reaches zero, **Then** the alarm rings again like a normal ring (sound, vibration, ring screen), with the same mission starting from zero.
2. **Given** a re-ring, **When** the mission is completed, **Then** a new check follows, as after the first ring.
3. **Given** a re-ring, **When** the ring screen shows, **Then** snooze is not offered.
4. **Given** the check has timed out three times in a row for the same occurrence, **When** the third re-ring's mission is completed, **Then** the alarm ends without another check, and a notification says so once.

---

### Edge Cases

- **Alarms with the check off** get none. Neither does the test alarm.
- **Emergency stop** (the interim path from 003, later the PIN): no check follows. It is an allowed escape, not a completed mission.
- **Snooze before the mission is done**: no check yet. The check follows the mission completed after the snooze.
- **The user edits, disables or deletes the alarm while a check is pending**: the pending check is cancelled.
- **Another alarm comes due while a check is pending or showing**: the new alarm rings; the pending check is dropped, because completing a new ring is proof enough.
- **The phone restarts while a check is pending**: the check survives the restart. If it came due while the phone was off, it appears within 10 minutes of start-up, like a late alarm (001); later than that it is dropped and nothing re-rings.
- **A call is in progress when the check comes due**: the check shows; the sound waits until the call ends, as for alarms (001). The countdown starts when the check is shown.
- **The phone is silent or in do-not-disturb**: the check uses the alarm sound channel like the alarm itself, so it is heard.

## Requirements *(mandatory)*

### Functional Requirements

**When the check happens**
- **FR-001**: Each alarm MUST have an "Are you awake?" setting in the editor sentence: off (default) or on with a delay. When it is on, the check MUST follow a normal end of the ring: a completed mission, or hold-to-stop for an alarm without a mission. The test alarm and rings ended through the emergency path MUST NOT get one.
- **FR-002**: The check MUST appear after the alarm's own delay, 1–10 minutes (default 5), counted from the end of the ring. Until then, a quiet notification MUST show the time the check will come.
- **FR-003**: The check MUST appear on time whether the app is open, in the background or closed, and over the lock screen.

**The check screen**
- **FR-004**: The check MUST be a full screen with exactly: one question ("Uyanık mısın?" / "Are you awake?"), one primary button ("Uyanığım" / "I'm awake"), and a countdown shown as a number of seconds. No mission color (DESIGN.md §5).
- **FR-005**: The countdown MUST be 60 seconds.
- **FR-006**: When the check appears, it MUST play one short sound and one short vibration on the alarm channel. It MUST NOT ring continuously.
- **FR-007**: One tap on the button MUST confirm; it MUST work without unlocking the phone.

**Outcome**
- **FR-008**: Confirming MUST finish the occurrence: nothing rings again for it, and the next occurrence stays scheduled as in 001.
- **FR-009**: If the countdown ends without confirmation, the same alarm MUST ring again at once, with its sound ramp, its vibration and its mission starting from zero. Snooze MUST NOT be offered on a re-ring.
- **FR-010**: After three timed-out checks for the same occurrence, the next completed mission MUST end the alarm without a check, and a notification MUST say so once (plain, no blame).

**Cancellation**
- **FR-011**: Editing, disabling or deleting the alarm MUST cancel its pending check. A new alarm ring MUST replace a pending or showing check.
- **FR-012**: A pending check MUST survive a restart, with the same late window as alarms (10 minutes); past that, it is dropped without a re-ring.

**Foundation**
- **FR-013**: All new text MUST exist in TR and EN, neutral about purpose (no "good morning", no sleep assumptions beyond the question itself).
- **FR-014**: The check MUST meet the accessibility rules: the button is labelled and at least 48dp, the countdown is announced at sensible steps (not every second), and the question is the screen's heading.
- **FR-015**: No network and no analytics. Check events are stored only as needed for the next steps (and later for history, 007).

### Key Entities

- **Awake check**: belongs to one alarm occurrence. Holds when it comes due, its state (pending, showing, confirmed, timed out, cancelled), and how many times it has timed out for this occurrence.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On the reference phone, the check appears within 5 seconds of its due time in 5 of 5 runs: app open, app closed, and phone locked.
- **SC-002**: A confirmed check never leads to another ring for that occurrence (5 of 5 runs).
- **SC-003**: An unconfirmed check leads to a re-ring within 5 seconds of the countdown ending, with the mission from zero (5 of 5 runs).
- **SC-004**: Confirming takes one tap and under 3 seconds from the check appearing.
- **SC-005**: All new strings exist in TR and EN, and the check passes a TalkBack walkthrough.

## Assumptions

- **Delay 1–10 minutes per alarm (default 5), countdown 60 seconds fixed** (owner's choice).
- **Optional per alarm, off by default** (owner's choice after the first device test). Constitution 2.0.0 records this change to principle III.
- **Button text "Uyanığım" instead of DESIGN.md's "Uyandım"**: "Uyandım" assumes the alarm was for sleep; "Uyanığım" answers the question without that assumption. DESIGN.md is updated to match.
- **Re-ring limit of three**: prevents an endless loop when the phone is left at home; after that the alarm ends and home says so.
