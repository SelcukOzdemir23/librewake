# Feature Specification: Onboarding and Readiness

**Feature Branch**: `002-onboarding-readiness`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Onboarding and readiness. Make sure every alarm can actually ring on the user's phone, and earn the user's trust on first launch (constitution Principles II and VI): first-launch onboarding that explains each ringing permission before asking; battery and manufacturer guidance, including Xiaomi/MIUI Autostart (verified: with it off, boot broadcasts are not delivered and alarms are lost after a reboot until the app is opened); a test alarm through the real ring path; a 'Ready?' line on home that names the single most important problem and offers one fix, replacing the 001 permission notice; skippable, resumable, never blocks setting an alarm."

## Clarifications

### Session 2026-12-04

- Q: How should onboarding flow? → A: One step per screen: one or two sentences of explanation plus one action. Satisfied or inapplicable steps are skipped.
- Q: Should the readiness line show when everything is fine? → A: Yes, always. When fine it says the alarms will ring and when the last successful test was.
- Q: How insistent is the onboarding test alarm? → A: Offered as the main action of the last step, with a quiet "Not now". If no test ever succeeded, the readiness line gently suggests one once everything else is fine.
- Q: What does fixing a low alarm volume do? → A: Only when the user taps the fix, the app raises the alarm volume to 70%. It never changes the volume by itself.

### Session 2026-12-05 (device findings, POCO C40 / MIUI 13)

- Q: A fresh MIUI install showed no ring screen on the lock screen, only sound. Is that in scope? → A: Yes. MIUI's own "Show on lock screen" and "Display pop-up windows while running in the background" switches are off by default. Their state is readable, so they are a readiness item and an onboarding step on Xiaomi phones.
- Q: The onboarding test was cancelled 5 s before it rang because the waiting screen looked stuck. → A: The waiting screen counts down the seconds, and home says when a pending test will ring instead of suggesting a test.
- Q: Right after a restart, the alarm broadcast was delivered 18 s late (it queued behind boot broadcasts). → A: The alarm broadcast is sent on the foreground broadcast queue.
## User Scenarios & Testing *(mandatory)*

### User Story 1 - A first launch that sets the phone up for alarms (Priority: P1)

A new user opens LibreWake for the first time. In a few short screens, the app says what it is (no ads, no accounts, nothing leaves the phone), and then, one at a time, explains why each permission or setting matters for the alarm to ring, before asking for it. The user grants them, or skips some, and lands on the home screen.

**Why this priority**: Permissions that are explained get granted. Permissions that are missing mean missed alarms. This is the main source of reliability on real phones.

**Independent Test**: Install the app fresh and open it. The onboarding appears. Each step explains itself in one or two sentences, and its action opens the system prompt or screen. Afterwards, every required permission that the user granted is reported as granted.

**Acceptance Scenarios**:

1. **Given** a fresh install, **When** the user opens the app, **Then** onboarding starts with a short introduction: free, no ads, works offline, nothing leaves the phone.
2. **Given** the onboarding, **When** a step concerns a permission or setting, **Then** it explains in plain words what goes wrong without it, before any system prompt appears.
3. **Given** a permission that is already granted, **When** onboarding reaches it, **Then** that step is skipped automatically.
4. **Given** a permission or setting that does not exist on this Android version, **When** onboarding runs, **Then** that step never appears.
5. **Given** any onboarding step, **When** the user chooses to skip it, **Then** onboarding moves on without asking for it, and home later reports it as an open item.
6. **Given** onboarding was completed or skipped, **When** the user opens the app again, **Then** onboarding does not appear again by itself.

---

### User Story 2 - Phone-maker settings that silently kill alarms (Priority: P1)

On phones whose manufacturer adds its own restrictions (verified on Xiaomi/MIUI, where "Autostart" is off by default), the app recognizes the manufacturer. It explains in plain words that alarms can be lost after a restart, and opens the exact settings screen where the user can fix it.

**Why this priority**: On the test phone (POCO C40, MIUI 13), with Autostart off, a restart deleted the alarm and the app was never woken to restore it. The alarm would have been missed. No code change can grant this setting; only the user can.

**Independent Test**: On a MIUI phone with Autostart off, onboarding shows an Autostart step that opens the MIUI Autostart screen. After the user enables it, a restart brings the alarm back without the app being opened.

**Acceptance Scenarios**:

1. **Given** a phone from a manufacturer known to restrict background starts, **When** onboarding runs, **Then** a step names that manufacturer's setting and opens its settings screen. If that screen cannot be opened, it opens the app's system info page instead, with written directions.
2. **Given** that setting cannot be read by the app, **When** the user returns from the settings screen, **Then** the app asks the user to confirm whether they turned it on, and records the answer.
3. **Given** the phone restarted and the app was not woken by the restart, **When** the app is next opened, **Then** home reports that alarms may be lost after a restart and offers the fix, even if the user earlier confirmed the setting.
4. **Given** the battery optimization exemption is not granted, **When** onboarding reaches it, **Then** the system dialog to exempt the app opens after a one-sentence explanation.

---

### User Story 3 - Hearing it work before relying on it (Priority: P2)

At the end of onboarding, and at any time later from home, the user can start a test alarm. It rings about a minute later through exactly the same path as a real alarm: full screen, sound rising, vibration, hold-to-stop. The user sees and hears that it works.

**Why this priority**: A test proves the whole chain on this specific phone, and it is the fastest way to find a problem before a real morning.

**Independent Test**: Start a test alarm, lock the phone, and wait. It rings at the expected minute, behaves exactly like a real alarm, and leaves no alarm behind after it is stopped.

**Acceptance Scenarios**:

1. **Given** the last onboarding step, **When** the user starts the test alarm, **Then** the app says when it will ring and suggests locking the phone.
2. **Given** a test alarm is pending, **When** its time arrives, **Then** it rings like a real alarm (full screen, rising sound, vibration, hold-to-stop) and the ring screen says it is a test.
3. **Given** a test alarm rang and was stopped, **When** the user returns to home, **Then** the app records that a test succeeded, and no test alarm remains in the alarm list.
4. **Given** a test alarm is pending, **When** the user cancels it, **Then** it does not ring.
5. **Given** home at any later time, **When** the user chooses to run a test, **Then** the same test alarm flow starts.

---

### User Story 4 - One line that says whether alarms will ring (Priority: P2)

At the top of home, one sentence tells the user either that their alarms can ring, or names the single most important thing that would stop them, with one action to fix it.

**Why this priority**: Settings change over time: Android updates, battery savers, a muted alarm volume. A constant, calm signal catches this before a missed alarm does.

**Independent Test**: Revoke each covered permission or setting one at a time, and turn the alarm volume down to zero. Each time, home names that specific problem and its fix opens the right place. With everything fine, home says the alarms will ring.

**Acceptance Scenarios**:

1. **Given** everything is in order, **When** the user opens home, **Then** the readiness line says the alarms will ring, in the "ready" style, together with when the last successful test was.
2. **Given** one or more problems, **When** the user opens home, **Then** only the most important problem is shown, with one action that fixes it or opens the place to fix it.
3. **Given** the alarm volume is muted or very low, **When** the user opens home, **Then** the readiness line says so, and its action raises the alarm volume to a sensible level or opens volume settings.
4. **Given** the user fixes the problem outside the app, **When** they return, **Then** the line updates without a restart.
5. **Given** no alarm is enabled, **When** the user opens home, **Then** the readiness line still reports problems, so the phone is ready before an alarm is set.
6. **Given** everything is in order but no test has ever succeeded, **When** the user opens home, **Then** the readiness line suggests running a test alarm, with the test as its action.

---

### User Story 5 - Coming back to onboarding (Priority: P3)

A user who skipped onboarding, or changed phones, can open it again from home and go through it at their own pace.

**Why this priority**: It is convenient, but the readiness line already points to every open item.

**Independent Test**: Skip onboarding, then reopen it from home. It resumes and shows only the steps that are still open.

**Acceptance Scenarios**:

1. **Given** home, **When** the user chooses to set up the phone again, **Then** onboarding opens and skips the steps that are already done.
2. **Given** onboarding was left halfway through, for example because the app was closed, **When** the app is opened again, **Then** onboarding resumes at the first step that is still open.

---

### Edge Cases

- **Permission denied permanently** (the system no longer shows the prompt): the step opens the app's system settings page instead, with one sentence explaining where to tap.
- **Unknown manufacturer**: no manufacturer step is shown. The battery optimization step still applies.
- **Manufacturer screen cannot be opened** (renamed or removed in an update): the app falls back to its system info page, with written directions.
- **User says the setting is on, but it is not:** the restart check (US2 scenario 3) corrects this after the next restart. The app never claims certainty it does not have.
- **Test alarm while a real alarm is ringing or snoozed:** the test is not started, and the user is told to try again after the current alarm.
- **A real alarm falls due while a test is pending:** the real alarm rings normally. The pending test is cancelled and does not count as a success.
- **Test alarm and alarm volume at zero:** before starting, the app warns that the test will vibrate but make no sound, and offers to raise the volume.
- **The app is updated between onboarding steps:** progress is kept.
- **The user rotates the phone or changes the language during onboarding:** the current step stays, in the new language.
- **Readiness checks fail to run:** the readiness line is hidden, rather than wrongly saying "ready".

## Requirements *(mandatory)*

### Functional Requirements

**Onboarding**
- **FR-001**: On first launch, the app MUST show onboarding before home. It MUST open with a short introduction stating that the app is free, has no ads, works offline, and keeps everything on the phone.
- **FR-002**: Onboarding MUST show one step per screen.
  - Each permission or setting step explains, in at most two sentences, what goes wrong without it, before any system prompt or settings screen opens.
  - Each step offers one main action and a quiet skip.
- **FR-003**: Onboarding MUST cover, in this order, every item from FR-010 that applies to the phone.
- **FR-004**: Steps that are already satisfied, or that do not apply to this Android version or manufacturer, MUST NOT be shown.
- **FR-005**: Every step MUST be skippable. Onboarding as a whole MUST be skippable from any step and MUST never block setting an alarm.
- **FR-006**: Onboarding progress MUST persist across app restarts and updates. A half-finished onboarding resumes at the first open step.
- **FR-007**: After onboarding is completed or skipped, it MUST NOT reappear by itself. Home MUST offer a way to reopen it.

**Manufacturer and battery**
- **FR-008**: The app MUST recognize phone manufacturers known to block background starts. Xiaomi, Redmi and POCO are required (MIUI and HyperOS). For each, it MUST open that manufacturer's autostart (or equivalent) screen, or fall back to the app's system info page with written directions.
- **FR-009**: When a manufacturer setting cannot be read, the app MUST ask the user to confirm it after they return from its screen, and MUST record the answer.
- **FR-010**: The items that readiness and onboarding cover are:
  1. notifications
  2. exact alarms (where the system requires a grant)
  3. full-screen alarms (where the system requires a grant)
  4. battery optimization exemption
  5. manufacturer autostart (where known)
  6. display over other apps
  7. alarm volume
  8. manufacturer lock-screen and background pop-up display (Xiaomi), where readable
- **FR-011**: The app MUST detect that the phone restarted without the app being woken by the restart. It MUST then treat manufacturer autostart as not working, whatever the user confirmed earlier, until a later restart does wake the app.

**Test alarm**
- **FR-012**: The user MUST be able to start a test alarm from the last onboarding step and from home. It rings about one minute later through the same ring path as a real alarm.
  - In onboarding, the test is the main action of the last step, with a quiet "Not now".
  - If no test has ever succeeded, then once every FR-010 item is fine, the readiness line suggests running one, with the test as its action.
- **FR-013**: A test alarm MUST NOT appear in the alarm list and MUST NOT affect real alarms, their schedule, or their snooze.
- **FR-014**: The ring screen of a test alarm MUST say that it is a test. Stopping a test alarm MUST record a successful test, with the time it was stopped.
- **FR-015**: A pending test alarm MUST be cancellable. A test MUST NOT start while a real alarm is ringing or snoozed. If a real alarm falls due, it MUST take precedence and the test is cancelled.

**Readiness**
- **FR-016**: Home MUST always show one readiness sentence at the top. It does one of two things:
  - When everything is fine, it says the alarms will ring and when the last successful test was.
  - Otherwise, it names the single highest-priority open item from FR-010, with one action that fixes it or opens its settings.
- **FR-017**: Readiness MUST be re-evaluated when the app returns to the foreground and after any fix action.
- **FR-018**: The readiness line MUST replace the plain permission notice from feature 001. The two MUST NOT both be shown.
- **FR-019**: Alarm volume MUST count as an open item when it is zero or below 30% of its maximum.
  - The fix action raises it to 70% of maximum, or opens volume settings if that is not possible.
  - The app changes the volume only when the user taps the fix, never on its own.
- **FR-020**: If readiness cannot be determined, the line MUST be hidden rather than claim the alarms will ring.

**Foundation**
- **FR-021**: All new text MUST be in Turkish and English and follow the DESIGN.md voice (warm, short, no jokes on permission or error steps). All new screens MUST meet the accessibility rules of the constitution: screen-reader labels, font scaling, 48dp targets, AA contrast.
- **FR-022**: No network request or analytics may be added. Onboarding state and test results stay on the device.

### Key Entities

- **Readiness item**: One condition the alarm depends on (an item from FR-010).
  - Has a state: ok, missing, unknown, or user-confirmed.
  - Has a priority, a plain-language explanation, and a fix action.
- **Onboarding progress**: Which steps are done, skipped, or still open, and whether onboarding as a whole was completed or skipped.
- **Manufacturer profile**: A known manufacturer family, with its restriction (for example, autostart), the screen that fixes it, and the fallback directions.
- **Test alarm**: A one-off ring a minute ahead that is not a user alarm.
  - State: pending, ringing, succeeded, or cancelled.
  - Stores the time of the last success.
- **Restart evidence**: When the phone last started, and whether the app was woken by that start.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user completes onboarding, including the test alarm, in under 3 minutes. Without the test, it takes under 90 seconds.
- **SC-002**: On the reference MIUI phone, after following onboarding, a restart without opening the app still rings the next alarm on time (closes the 001 reboot failure).
- **SC-003**: In a check of each FR-010 item, revoked or lowered one at a time, home names the correct item, and its action opens the correct place, in 100% of cases.
- **SC-004**: The test alarm rings within the expected minute and behaves exactly like a real alarm in 10 of 10 runs, locked and unlocked.
- **SC-005**: No onboarding or readiness text is untranslated in Turkish or English. All new screens pass a screen-reader walkthrough.
- **SC-006**: Onboarding never prevents setting an alarm. A user who skips everything can still set an alarm in under 30 seconds.

## Assumptions

- **Order of items** (most blocking first):
  1. notifications
  2. exact alarms
  3. full-screen alarms
  4. battery optimization
  5. manufacturer autostart
  6. MIUI lock-screen and background pop-up display (Xiaomi only)
  7. display over other apps
  8. alarm volume
- **Manufacturer coverage**: v1 requires Xiaomi, Redmi and POCO (MIUI and HyperOS), the verified case. Other manufacturers (Samsung, Huawei, OPPO, Vivo, OnePlus) are added where their settings screen can be opened reliably. Otherwise they get only the generic battery step. The list can grow in a later version without spec changes.
- **Test alarm timing**: the test rings 60 seconds after it is started. Snooze is off for test alarms.
- **Restart detection**: this is the only reliable way to tell whether autostart works when the setting itself cannot be read. A false "not working" is only possible right after an update or a first install, and the app handles those as normal starts.
- **The 001 behavior stays**: the app re-arms alarms whenever it starts. This feature adds guidance, not a replacement for that safety net.
- **No account, no network, no analytics**: success of tests and onboarding is never reported anywhere.
