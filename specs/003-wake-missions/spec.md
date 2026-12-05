# Feature Specification: Wake-up Missions

**Feature Branch**: `003-wake-missions`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Wake-up missions: per alarm the user chooses none, Light, Math or Step. The alarm only stops when the mission is done. Math: Easy/Medium/Hard, 1–5 problems (default 3), a wrong answer gives a new problem, modelled on Alarmy-style apps. Step: the user chooses 10–100 steps (default 30); the step sensor permission is asked only when the mission is chosen. Light: normal room light is enough (about 60 lux held for 3 s), with guidance on screen. Sensor failure leads to the emergency path. 'Are you awake?' stays a separate feature (004)."

## Clarifications

### Session 2026-12-05

- Q: How many math problems, which levels? → A: Following Alarmy-style apps:
  - Easy: two-digit addition and subtraction.
  - Medium: a multiplication plus an addition.
  - Hard: two-digit by two-digit multiplication.
  - The user picks 1–5 problems, default 3. A wrong answer brings a new problem.
- Q: How many steps? → A: The user chooses, 10–100, default 30.
- Q: How bright must the room be for the Light mission? → A: Normal room light is enough: at least 60 lux held for 3 seconds, with on-screen guidance.
- Q: Is "Are you awake?" part of this feature? → A: No, it stays feature 004.
- Q: Until the emergency PIN (005) exists, what is the emergency path? → A: The 001 hold-to-stop, labelled "Emergency stop". Feature 005 replaces it with the PIN, once per day.
- Q: What does the alarm sound do while the user works on a mission? → A: Once the user makes progress (first key, first step, rising light), the sound drops to 20%. After 10 s without progress it returns to full.
- Q: For Light, what if the room is already bright when the alarm rings? → A: Holding the phone toward the bright room for 3 s is enough; no brightness increase is required.
- Q: What is the default mission for a new alarm? → A: None. The user picks a mission from the sentence.
- Q: Do steps count with the screen off or the phone in a pocket? → A: Yes. Steps count during the whole ring, whatever the screen state, and the alarm stops at the target.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose a mission for an alarm (Priority: P1)

When setting or editing an alarm, the user picks how it will be turned off: no mission (hold to stop), Light, Math or Step. Each choice has its own settings: difficulty and problem count for Math, step count for Step. Light needs no settings.

**Why this priority**: The mission choice is what makes LibreWake different from a plain alarm. Every other story depends on it.

**Independent Test**: Create four alarms, one per mission type. Each one shows its mission in the editor sentence and on its home block, in the mission's color.

**Acceptance Scenarios**:

1. **Given** the alarm editor, **When** the user taps the mission part of the sentence, **Then** a picker offers None, Light, Math and Step. Each choice has a one-line explanation.
2. **Given** Math is chosen, **When** the user opens its settings, **Then** they can choose Easy, Medium or Hard and 1–5 problems (default Medium, 3).
3. **Given** Step is chosen, **When** the user opens its settings, **Then** they can choose 10–100 steps in steps of 5 (default 30).
4. **Given** Step is chosen and the physical-activity permission is missing, **When** the user selects it, **Then** the app explains why in one sentence and asks for it. If it is refused, the app says Step cannot count without it and keeps the previous choice.
5. **Given** the phone has no light sensor or no step counter, **When** the picker opens, **Then** that mission is not offered.
6. **Given** an alarm with a mission, **When** home shows it, **Then** its block uses that mission's color and glyph, and the mission is named in words.

---

### User Story 2 - Math mission at ring time (Priority: P1)

When an alarm with the Math mission rings, the ring screen shows one problem at a time with a large number pad. The alarm stops only after the chosen number of correct answers.

**Why this priority**: Math needs no sensor, so it works on every phone. It is the most dependable mission.

**Independent Test**: An alarm with Math (Medium, 3) rings. Wrong answers do not stop it. Three correct answers stop it.

**Acceptance Scenarios**:

1. **Given** a ringing Math alarm, **When** the screen shows, **Then** it shows the instruction sentence, the problem, a large number pad, and progress such as "2 / 3".
2. **Given** a problem, **When** the user submits a correct answer, **Then** the progress advances and a new problem appears.
3. **Given** a problem, **When** the user submits a wrong answer, **Then** the answer clears, a new problem of the same level appears, and progress does not advance.
4. **Given** the last correct answer, **When** it is submitted, **Then** sound and vibration stop and the ring ends, just like hold-to-stop does today.
5. **Given** a ringing Math alarm with snooze available, **When** the user snoozes, **Then** snooze works as in 001. Progress is not kept, and the re-ring starts a new set.

---

### User Story 3 - Step mission at ring time (Priority: P2)

When an alarm with the Step mission rings, the user has to walk the chosen number of steps. A large counter shows the steps taken. Shaking the phone in place does not count.

**Why this priority**: Step gets the user out of bed, but it depends on the step sensor, which some phones lack.

**Independent Test**: An alarm with Step (20) rings. Shaking the phone does not count; walking 20 steps stops it.

**Acceptance Scenarios**:

1. **Given** a ringing Step alarm, **When** the screen shows, **Then** it shows the instruction ("Take 20 steps"), a large counter "0 / 20", and a progress bar.
2. **Given** the user walks, **When** steps are detected, **Then** the counter rises within about 2 seconds of each step batch.
3. **Given** the target is reached, **When** the last step counts, **Then** the ring ends.
4. **Given** no step has been counted 60 seconds after ringing starts, **When** the user is still on the screen, **Then** a calm line suggests walking with the phone in hand or pocket, and the emergency path appears (FR-016).

---

### User Story 4 - Light mission at ring time (Priority: P2)

When an alarm with the Light mission rings, the user has to make the room bright. Turning on a normal ceiling light or opening the curtains in daylight is enough. The screen shows a live brightness bar and says when it is bright enough.

**Why this priority**: Turning on the light is a natural first step out of bed and is LibreWake's signature mission, but it depends on the light sensor.

**Independent Test**: In a dark room a Light alarm rings. A phone screen held close does not count. Switching on the ceiling light and holding the phone toward the room for 3 seconds stops it.

**Acceptance Scenarios**:

1. **Given** a ringing Light alarm, **When** the screen shows, **Then** it says "Turn on the light and hold the phone toward the room" and shows a live brightness bar against the target.
2. **Given** the room is at least 60 lux, **When** it stays bright for 3 continuous seconds, **Then** the ring ends.
3. **Given** brightness drops below the target before 3 seconds, **When** that happens, **Then** the 3-second count restarts.
4. **Given** the ring screen itself lights the sensor, **When** the screen is the only light, **Then** that alone does not reach the target, because the ring screen avoids bright full-white areas near the sensor (see Assumptions).
5. **Given** no brightness change has been seen 60 seconds after ringing starts, **When** the user is still on the screen, **Then** the emergency path appears (FR-016).

---

### Edge Cases

- **Sensor missing at ring time** (changed phone, sensor failure): the alarm keeps ringing and the screen says the mission cannot run here. The emergency path appears at once.
- **Step permission revoked after the alarm was set**: same as a missing sensor. The readiness line on home names it before the next ring.
- **Snooze during a mission**: progress is discarded. After snooze, the mission starts again.
- **A test alarm**: never has a mission. Missions are not tested by the test alarm in this feature.
- **The phone is locked when it rings**: the mission works over the lock screen. The number pad needs no unlock.
- **A late ring after boot or a re-ring after snooze**: same mission, starting from zero.
- **Two alarms due at once with different missions**: the mission of the primary alarm (the one created first) applies.
- **Very bright mornings**: if the room is already bright when the alarm rings, the Light mission completes after 3 bright seconds. That is accepted, because the light is already on.
- **The user mutes the ring by holding stop on a mission alarm**: not possible. Alarms with a mission have no hold-to-stop, only the mission and the emergency path.

## Requirements *(mandatory)*

### Functional Requirements

**Choosing a mission**
- **FR-001**: Each alarm MUST have a mission: `none`, `light`, `math`, or `step`. The default is `none`.
- **FR-002**: Math settings MUST be a difficulty (`easy`, `medium`, `hard`; default `medium`) and a problem count (1–5; default 3).
- **FR-003**: Step settings MUST be a step count of 10–100, in steps of 5 (default 30).
- **FR-004**: The alarm editor sentence MUST include the mission as a slot (e.g. "…, ışığı açınca sus.") that opens a picker with a one-line explanation per mission and that mission's settings.
- **FR-005**: Missions whose sensor the phone lacks MUST NOT be offered.
- **FR-006**: Choosing Step MUST request the physical-activity permission at that moment, with a one-sentence explanation (constitution VI). If it is refused, the previous mission stays.
- **FR-007**: Home blocks and the ring screen MUST use the mission's color and glyph, per DESIGN.md. The mission MUST also be named in words, so color is never the only signal.

**Ringing with a mission**
- **FR-008**: An alarm with a mission MUST NOT offer hold-to-stop. It stops only when the mission is completed or the emergency path is used.
- **FR-009**: Math MUST show one problem at a time with a large number pad. Progress counts correct answers. A wrong answer replaces the problem without advancing progress.
- **FR-010**: Math problems MUST have whole positive answers:
  - Easy: two-digit ± (e.g. 47 + 28).
  - Medium: one-digit × two-digit plus a number (e.g. 14 × 7 + 12).
  - Hard: two-digit × two-digit (e.g. 37 × 24).
- **FR-011**: Step MUST count steps from the moment the ring starts, using the phone's step counter, never raw shaking.
  - Steps count with the screen off or the phone in a pocket.
  - The ring ends at the target even if the ring screen is not visible.
- **FR-012**: Light MUST complete when ambient light stays at or above 60 lux for 3 continuous seconds. A dip below the target restarts the 3-second count.
- **FR-013**: The Light and Step screens MUST show live progress: a brightness bar against the target, or a step counter with a bar.
- **FR-014**: Snooze MUST behave as in 001. Mission progress is discarded on snooze and on any re-ring.
- **FR-021**: While the user makes progress on a mission, the alarm sound MUST drop to 20% of its current ramp level. Progress means a key press, a counted step, or rising light. After 10 s without progress it MUST return to full, and it never stops before the mission ends.
- **FR-015**: Completing a mission MUST end the ring with the same effects as stopping in 001: the occurrence ends, one-time alarms are disabled, and the next occurrence is scheduled.

**Failure and escape**
- **FR-016**: If a mission's sensor is missing, fails, or its permission is denied at ring time, or if no sensor progress is seen for 60 seconds, the alarm MUST keep ringing and the ring screen MUST offer the emergency path.
- **FR-017**: Until the emergency PIN (feature 005) exists, the emergency path is the hold-to-stop control from 001, labelled as an emergency stop. Feature 005 replaces it with the PIN, once per day.

**Readiness**
- **FR-018**: The readiness line MUST report a missing physical-activity permission when any enabled alarm uses Step, with a fix that requests it.

**Foundation**
- **FR-019**: All new text MUST be in TR and EN. Mission screens MUST meet the constitution's accessibility rules. For the number pad, each key is a labelled button of at least 48dp, and the progress is announced.
- **FR-020**: No network and no analytics. Sensor readings are used only during a ring and are never stored.

### Key Entities

- **Alarm** (extended): gains `mission`, which is one of:
  - `{ type: 'none' }`
  - `{ type: 'light' }`
  - `{ type: 'math', difficulty, count }`
  - `{ type: 'step', steps }`
- **Mission session**: the in-memory state of a mission during one ring. It holds the progress (correct answers, steps counted, bright-seconds) and the time of the last sensor change. It is discarded when the ring ends or is snoozed.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Each mission can be chosen and configured in under 15 seconds from the alarm editor.
- **SC-002**: On the reference phone (POCO C40), each mission completes correctly in 5 of 5 runs, and none can be completed by:
  - shaking the phone in place (Step)
  - the phone's own screen in a dark room (Light)
  - wrong answers (Math)
- **SC-003**: Math problem generation produces only whole positive answers, within each level's range, in 10,000 generated problems per level.
- **SC-004**: When a sensor is unavailable, the emergency path appears within 1 second of the ring screen showing. Without sensor progress, it appears after 60 seconds.
- **SC-005**: All new strings exist in TR and EN, and the mission screens pass a TalkBack walkthrough.

## Assumptions

- **Light threshold**: 60 lux. Normal room lighting is 100–300 lux and a dim room is 30–50 lux. The ring screen's own glow is reduced by its dark theme near the top edge. If testing shows the screen alone can reach 60 lux, the threshold is revisited in clarify.
- **Step counting**: uses the system step counter, so walking counts and shaking in place does not. Sensitivity is the phone's.
- **Interim emergency path**: until 005, the emergency path is the existing hold-to-stop, labelled as an emergency stop. Constitution III's "PIN, once per day" applies once 005 lands. Plan Note records this.
- **Number pad**: in-app, not the system keyboard, so it works over the lock screen.
- **Existing alarms**: alarms saved by 001/002 get `mission: none` on upgrade.
