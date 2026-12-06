# Feature Specification: Wake-up History and Streak

**Feature Branch**: `007-wake-history`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Wake-up history and streak, on the phone only (constitution v1 scope). Owner: in v1, done thoroughly; a modern bottom tab bar gives it (and later settings) a place."

## Clarifications

### Session 2026-12-06

- Q: When is a day successful? → A: Every counted alarm that day ended without snooze and without the emergency PIN, and, if its "Are you awake?" check was on, the check was confirmed without timing out.
- Q: Which alarms count toward the streak? → A: Alarms with a mission. Alarms without a mission (naps, reminders) appear in the history but never affect the streak.
- Q: Where is the history shown? → A: On its own screen, reached from a new bottom tab bar (Alarms · History · Settings). Nothing is added to home.
- Q: How long is history kept? → A: 90 days, with a button to delete it all.
- Q (owner note): The tab bar also gives settings a home. → Settings starts small: set up this phone, change the emergency PIN, about.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See my streak and recent days (Priority: P1)

The user opens the History tab. A big number shows the current streak, with one sentence. Below it, the last 30 days show as a row of day marks (successful, not successful, no counted alarm), and a list shows recent rings in words.

**Why this priority**: The streak is the motivating part; the list explains it.

**Independent Test**: Over three days, wake with a mission alarm twice without snoozing and once with a snooze. The streak and the day marks match.

**Acceptance Scenarios**:

1. **Given** no history, **When** the History tab opens, **Then** it shows an empty state sentence, not a zero streak.
2. **Given** successful mission-alarm days in a row ending today or yesterday, **When** History opens, **Then** the streak number equals those days, and the best streak is shown too.
3. **Given** a day with no mission alarm, **When** counting, **Then** that day neither adds to nor breaks the streak.
4. **Given** a recent ring, **When** the list shows it, **Then** it reads in words: date, time, label or mission, and how it ended (mission done, held to stop, snoozed then done, emergency stop, missed, check unanswered).

---

### User Story 2 - Bottom tabs and a small settings screen (Priority: P1)

A bottom tab bar switches between Alarms, History and Settings. Settings offers: set up this phone (reopens setup), change the emergency PIN, and about (version, license, no ads or tracking).

**Why this priority**: History needs a place, and the owner wants a modern structure that settings can grow into.

**Independent Test**: Switch between the three tabs; each keeps its state; Settings items open the right screens.

**Acceptance Scenarios**:

1. **Given** any tab, **When** the user taps another, **Then** it switches instantly, and the current tab is shown as selected in words and with its glyph.
2. **Given** Settings, **When** "Set up this phone" is tapped, **Then** setup opens in reopen mode (002).
3. **Given** Settings, **When** "Change emergency PIN" is tapped, **Then** the PIN step (005) opens; it is refused while an alarm rings.

---

### User Story 3 - Delete my history (Priority: P2)

At the bottom of History, "Delete history" asks once to confirm, then removes every record. The streak starts again.

**Acceptance Scenarios**:

1. **Given** history exists, **When** the user confirms "Delete history", **Then** all records are gone and the empty state shows.

---

### Edge Cases

- **The test alarm** is never recorded.
- **A ring replaced by another alarm** is recorded as ended by the newer ring and does not count either way.
- **Missed because the phone was off**: recorded as missed; for a mission alarm it makes the day unsuccessful.
- **A re-ring after an unanswered check**: the same ring; it is recorded once, as "check unanswered".
- **Time zone or clock changes**: a ring belongs to the local date of its scheduled time.
- **Records older than 90 days** are removed automatically.

## Requirements *(mandatory)*

### Functional Requirements

**Recording**
- **FR-001**: Every alarm ring except the test alarm MUST leave one record when it ends: alarm id, label at the time, mission type, scheduled time, end time, whether it was snoozed, how it ended (mission done, held to stop, emergency stop, missed, replaced), and the awake check result (off, confirmed, unanswered).
- **FR-002**: Records MUST be written natively at the moment the ring ends, so they are kept even when the app is closed.
- **FR-003**: Records older than 90 days MUST be removed automatically. The user MUST be able to delete all records after one confirmation.

**Streak**
- **FR-004**: A day (local date of the scheduled time) is counted when it has at least one mission-alarm record. It is successful when every mission-alarm record that day ended with the mission done, without snooze, and with the check confirmed or off.
- **FR-005**: The current streak is the number of consecutive successful counted days, ending at the latest counted day, if that day is today or the most recent counted day before today. Days that are not counted are skipped. The best streak is the longest such run in the kept history.

**Screens**
- **FR-006**: A bottom tab bar MUST offer Alarms, History and Settings, with words and in-project glyphs, at least 48dp tall, and the selected tab announced.
- **FR-007**: History MUST show the current streak as one big number with one sentence, the best streak, the last 30 days as day marks (successful, unsuccessful, not counted), the recent records in words, and "Delete history".
- **FR-008**: Settings MUST offer "Set up this phone", "Change emergency PIN" and "About" (version, MIT license, no ads, no tracking, no network).
- **FR-009**: All new text in TR and EN, neutral about purpose ("4 days in a row, no snooze", never "you woke up").

**Privacy**
- **FR-010**: History never leaves the phone and is not shown on the lock screen.

### Key Entities

- **WakeRecord**: one per ring (alarm id + scheduled time), as in FR-001.

## Success Criteria *(mandatory)*

- **SC-001**: The streak and day marks match the rules in FR-004/FR-005 for every case in the unit tests (snooze, emergency, missed, check unanswered, no mission, gaps).
- **SC-002**: A ring ended with the app closed shows up in History the next time it opens (5 of 5).
- **SC-003**: Switching tabs takes one tap and keeps each tab's scroll state.
- **SC-004**: All new strings exist in TR and EN; tabs, history and settings pass a TalkBack walkthrough.

## Assumptions

- **Day marks for 30 days, records for 90**: the screen stays simple; the streak uses all 90 days.
- **Best streak** is computed from the kept 90 days only.
- **Settings stays small in v1**; more settings arrive with the design pass.
