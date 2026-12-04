# Feature Specification: Foundation and Reliable Alarm Core

**Feature Branch**: `001-alarm-core`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Foundation and reliable alarm core (short name: alarm-core). The first v1 feature of LibreWake: a user can create, edit, enable/disable and delete multiple alarms, and an enabled alarm reliably rings at its minute even when the app is killed, the device is idle, or after a reboot. Includes the Sentence home screen, sentence-builder editing, full-screen ringing with volume ramp and one snooze, reliability across kill/idle/reboot/time change/update, the Sentence design system with light/dark themes and bundled fonts, TR + EN localization, and minimal permission handling. Missions, full onboarding, Ready? indicator, test alarm, battery guidance, Are-you-awake check, emergency PIN, custom sounds and wake-up history are later features."

## Clarifications

### Session 2026-12-04

- Q: Is snooze fixed, and can the user disable it? → A: Per alarm: off, or 1–10 whole minutes (default 5); at most once per ring.
- Q: Does an unanswered alarm ever stop by itself? → A: No. It rings until the user stops it (or snoozes, if allowed).
- Q: If the phone was off at alarm time and starts up shortly after, should the alarm still ring late? → A: Yes, if startup completes within 10 minutes of the alarm time it rings immediately; later than that it is marked missed.
- Q: How does the user stop a ringing alarm without risking an accidental one-tap dismiss? → A: Press and hold the stop control for about 1.5 seconds, with visible fill progress; releasing early cancels.
- Q: Can vibration be turned off per alarm? → A: No. Every alarm always vibrates while ringing; there is no vibration setting.
- Q: What happens when an alarm rings while the phone is unlocked and in use? → A: The full-screen ringing screen comes to the front immediately, same as when locked; it is not reduced to a banner.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Set an alarm and wake up to it (Priority: P1)

A user opens the app, sets an alarm for a time, and at that minute the phone rings with
a full-screen alarm, even if the screen was locked. The user turns it off with one clear
action.

**Why this priority**: This is the product. Without an alarm that rings, nothing else
matters.

**Independent Test**: Create an alarm for 2 minutes from now, lock the phone, wait. The
ringing screen appears over the lock screen with sound and vibration; holding "Stop"
silences it.

**Acceptance Scenarios**:

1. **Given** no alarms exist, **When** the user sets a one-time alarm for 07:00 and saves,
   **Then** the app confirms how long until it rings (e.g. "7 saat 20 dakika sonra
   çalacak") and the alarm appears on the home screen as enabled.
2. **Given** an enabled alarm for the current minute and a locked screen, **When** that
   minute arrives, **Then** a full-screen ringing screen opens over the lock screen, the
   alarm sound plays, and the phone vibrates.
3. **Given** an alarm is ringing, **When** the user presses and holds stop for about 1.5
   seconds, **Then** sound and vibration stop immediately and the ringing screen closes;
   a single tap or a shorter press does not stop it.
4. **Given** a one-time alarm has rung and been stopped, **When** the user opens the home
   screen, **Then** that alarm is shown as disabled and will not ring again unless
   re-enabled.
5. **Given** the user picks a time that has already passed today for a one-time alarm,
   **When** they save, **Then** the alarm is set for that time tomorrow and the
   confirmation says so.
6. **Given** the phone is unlocked and the user is in another app, **When** an alarm
   minute arrives, **Then** the full-screen ringing screen comes to the front, not a
   banner.

---

### User Story 2 - Trust that the alarm rings no matter what (Priority: P1)

A user sets an alarm and then does what people do: swipes the app away, leaves the phone
idle overnight, restarts it, travels to another time zone, or installs an app update. The
alarm still rings at the right minute.

**Why this priority**: Missed alarms are the top complaint about competing apps. This app's
reason to exist is that it does not miss.

**Independent Test**: For each condition (app removed from recents, device idle for 1+
hour, reboot, manual clock change, time zone change, app update), set an alarm and verify
it rings at the expected wall-clock minute.

**Acceptance Scenarios**:

1. **Given** an enabled alarm, **When** the user removes the app from recent apps,
   **Then** the alarm still rings at its minute.
2. **Given** an enabled alarm and the phone left idle and screen-off for several hours,
   **When** the alarm minute arrives, **Then** it rings within the same minute.
3. **Given** enabled alarms, **When** the phone is restarted before the alarm minute and
   the user does not open the app, **Then** the alarms still ring at their minutes.
4. **Given** an alarm for 07:00, **When** the device time zone or clock changes, **Then**
   the alarm rings at 07:00 local wall-clock time in the new setting.
5. **Given** enabled alarms, **When** the app is updated to a new version, **Then** the
   alarms remain scheduled without the user opening the app.
6. **Given** a repeating alarm (e.g. weekdays), **When** it rings and is stopped, **Then**
   the next occurrence is scheduled automatically and shown on the home screen.

---

### User Story 3 - See and manage my alarms at a glance (Priority: P2)

A user opens the app and immediately reads, in one plain sentence, when they wake up next
and how much sleep that leaves. Below it, every alarm is listed; the user can switch any
of them on or off, edit them, or delete them.

**Why this priority**: Managing several alarms (weekday, weekend, one-off) is everyday
use, and the opening sentence is the signature of the product's design.

**Independent Test**: With three alarms (one disabled), the home screen shows the correct
next-alarm sentence; toggling, editing and deleting each update the sentence and list
immediately.

**Acceptance Scenarios**:

1. **Given** at least one enabled alarm, **When** the user opens the app, **Then** the
   first line is a sentence naming the next alarm's day and time and the time remaining
   until it (e.g. "Yarın 07:00'de kalkıyorsun. 7 saat 20 dakika uykun var.").
2. **Given** no enabled alarms, **When** the user opens the app, **Then** the opening
   sentence says no alarm is set and offers to set one.
3. **Given** no alarms at all, **When** the user opens the app, **Then** a designed empty
   state invites them to set their first alarm.
4. **Given** an enabled alarm, **When** the user switches it off, **Then** it will not
   ring, it is shown as disabled, and the opening sentence updates to the next enabled
   alarm.
5. **Given** an existing alarm, **When** the user opens it, changes its time and saves,
   **Then** the alarm rings at the new time only, never at the old one.
6. **Given** an existing alarm, **When** the user deletes it and confirms, **Then** it
   disappears from the list and never rings.
7. **Given** the alarm editor, **When** the user views it, **Then** the alarm is shown as
   a sentence whose changeable parts (time, days, snooze, label) are underlined, and tapping a
   part opens a focused picker for just that value.

---

### User Story 4 - A wake-up that gets louder, with snooze on my terms (Priority: P2)

The alarm starts at a bearable volume and rises to full alarm volume so the user is not
startled awake, but cannot sleep through it. Per alarm, the user decides whether snooze is
allowed at all and for how long (1–10 minutes). Snooze can be used once per ring; after
that, only stopping is possible.

**Why this priority**: The volume ramp and single snooze are core to "persistent but
humane" waking described in the constitution.

**Independent Test**: Let an alarm ring untouched and observe volume rising to the
alarm-volume level within a minute; snooze once and confirm it rings again after the
alarm's snooze duration with no snooze option the second time; set snooze off and confirm
no snooze is offered.

**Acceptance Scenarios**:

1. **Given** an alarm starts ringing, **When** no action is taken, **Then** the volume
   starts low and rises to the device's alarm volume within 60 seconds, and keeps ringing
   until the user acts.
2. **Given** an alarm with snooze enabled is ringing and has not been snoozed, **When**
   the user taps snooze, **Then** sound stops and the alarm rings again after that
   alarm's snooze duration (1–10 minutes, chosen by the user).
3. **Given** a snoozed alarm is ringing again, **When** the ringing screen is shown,
   **Then** no snooze action is offered; only stop is available.
4. **Given** an alarm was snoozed, **When** the user looks at the home screen or
   notification shade during the snooze period, **Then** they can see when it will ring
   again.
5. **Given** an alarm with snooze turned off is ringing, **When** the ringing screen is
   shown, **Then** no snooze action is offered and the alarm keeps ringing until stopped.

---

### User Story 5 - Know when something will stop the alarm from ringing (Priority: P3)

If a phone setting or missing permission would prevent the alarm from ringing on time or
from opening over the lock screen, the app says so plainly and takes the user to the
place where they can fix it.

**Why this priority**: Required for reliability, but the full guided onboarding is a later
feature; this story covers the minimum so no alarm fails silently.

**Independent Test**: Revoke each ringing-related permission in system settings, return to
the app, and verify a plain message names the problem with a working "fix" action.

**Acceptance Scenarios**:

1. **Given** the app lacks a permission needed to ring on time, to show the ringing
   screen, or to post the alarm notification, **When** the user opens the app or saves an
   alarm, **Then** a plain message names what is missing and what will happen without it.
2. **Given** that message is shown, **When** the user taps its fix action, **Then** the
   relevant system screen opens.
3. **Given** the user grants the missing permission and returns, **When** the app becomes
   visible again, **Then** the message disappears without a restart.

---

### User Story 6 - Speaks my language, fits my phone (Priority: P3)

The app appears in Turkish or English according to the phone's language and follows the
phone's light or dark setting, using LibreWake's own look.

**Why this priority**: Foundation every later feature builds on; visible on every screen.

**Independent Test**: Switch the device language between Turkish and English and the
system theme between light and dark; every screen in this feature changes accordingly,
with no untranslated text.

**Acceptance Scenarios**:

1. **Given** the device language is Turkish, **When** the user opens the app, **Then**
   all text is in Turkish; with English, all text is in English; with any other language,
   English is used.
2. **Given** the system theme changes between light and dark, **When** the app is
   visible, **Then** it switches to the matching theme without a restart.
3. **Given** the device uses 12-hour or 24-hour time, **When** times are displayed or
   picked, **Then** they follow the device's time format.
4. **Given** the user has enlarged the system font size, **When** they use any screen in
   this feature, **Then** text grows and nothing is cut off or overlaps.

---

### Edge Cases

- **Two alarms at the same minute**: one ringing screen appears and stopping it handles
  both. No double sound.
- **An alarm is due while another is ringing or snoozed**: the new one takes over the
  ringing screen. The earlier one counts as handled.
- **Phone call in progress at alarm time**: the alarm still shows and signals in a way
  that does not take over the call (no full-volume sound over the call), and rings
  normally once the call ends if not yet stopped.
- **Device off at the alarm minute**: if the device finishes starting within 10 minutes
  after the alarm time, the alarm rings immediately (late ring). If later, a one-time
  alarm is marked as missed and disabled and the user is notified; repeating alarms
  notify the miss and schedule their next occurrence.
- **Daylight-saving or manual clock jump skips the alarm minute**: the alarm rings at the
  first minute after the skipped time. **Repeated minute**: it rings only once.
- **Alarm volume set to zero by the user**: the alarm still vibrates and shows the
  ringing screen. Making the user aware of low alarm volume belongs to the later
  readiness feature.
- **Edits during snooze**: deleting or disabling a snoozed alarm cancels its pending
  re-ring.
- **Label too long**: labels are limited to 40 characters. Longer input is prevented, not
  truncated silently.
- **Many alarms**: at least 30 alarms can exist, and the list stays usable.
- **Storage failure on save**: the user sees a plain error and the alarm is not reported
  as set.

## Requirements *(mandatory)*

### Functional Requirements

**Alarms**
- **FR-001**: Users MUST be able to create multiple alarms, each with a time (hour and
  minute), an optional label of up to 40 characters, either a set of repeat weekdays or
  a one-time setting, and a snooze setting: off, or a duration of 1 to 10 whole minutes
  (default 5).
- **FR-002**: Users MUST be able to edit any field of an existing alarm. A change MUST
  take effect for the next occurrence and fully replace the previous schedule.
- **FR-003**: Users MUST be able to switch an alarm on or off without deleting it.
  Disabled alarms MUST NOT ring.
- **FR-004**: Users MUST be able to delete an alarm after a confirmation step. Deleted
  alarms MUST NOT ring.
- **FR-005**: After saving an enabled alarm, the app MUST tell the user how long until it
  next rings.
- **FR-006**: Alarms and their state MUST persist across app restarts, device restarts,
  and app updates.

**Ringing**
- **FR-007**: An enabled alarm MUST ring within the same minute as its scheduled time when
  the app is closed, removed from recents, or the device is idle.
- **FR-008**: When an alarm rings, the app MUST show a full-screen ringing screen.
  - If the phone is locked, it appears over the lock screen.
  - If the phone is unlocked and in use, it appears in front of any other app, never
    only a banner. This requires the "display over other apps" permission. While that
    permission is missing, the alarm still rings and appears as a banner, and FR-025
    tells the user.
  - The screen MUST show the current time, the alarm label if set, and the available
    actions.
  - Text MUST be high-contrast and large.
- **FR-009**: The alarm sound MUST play on the device's alarm volume channel, ramping from
  low to the alarm volume within 60 seconds. Vibration MUST always accompany ringing;
  there is no per-alarm vibration setting.
- **FR-010**: An alarm MUST keep ringing until the user stops or snoozes it.
- **FR-011**: The ringing screen MUST offer snooze only if the alarm's snooze setting is
  on and it has not been snoozed during this occurrence. Snooze MUST silence the alarm and
  ring it again after the alarm's snooze duration. With snooze off, no snooze action is
  shown.
- **FR-012**: The ringing screen MUST offer a stop control that requires a continuous
  press of about 1.5 seconds, showing its progress; releasing early cancels and the alarm
  keeps ringing. Screen-reader users MUST be able to trigger it through the standard
  activate action. Later features add missions before stop.
- **FR-013**: After stopping, one-time alarms MUST become disabled and repeating alarms
  MUST be scheduled for their next occurrence.
- **FR-014**: While an alarm is ringing or snoozed, a persistent notification MUST show
  its state and next ring time, so the alarm can be reached even if the full-screen view
  is not displayed.

**Reliability**
- **FR-015**: Enabled alarms MUST be re-established automatically, without the user
  opening the app, after:
  - device restart
  - app update
  - time change
  - time zone change
- **FR-016**: Alarm times MUST follow local wall-clock time, including after time zone and
  daylight-saving changes.
- **FR-017**: After device startup, an occurrence whose time passed no more than 10
  minutes ago MUST ring immediately. An occurrence missed by more than 10 minutes MUST be
  reported to the user as missed; a missed one-time alarm MUST become disabled.

**Home screen**
- **FR-018**: The home screen MUST open with a sentence stating:
  - the next enabled alarm's day and time
  - the time remaining until it

  When no enabled alarm exists, it MUST say so instead and offer to set one.
- **FR-019**: The home screen MUST list all alarms as blocks showing:
  - time
  - repeat pattern in words
  - label
  - an on/off control

  Disabled alarms MUST be visually distinct.
- **FR-020**: The home screen MUST show a designed empty state when there are no alarms.
- **FR-021**: The next-alarm sentence and remaining time MUST stay current while the
  screen is open (updating at least every minute).

**Editing**
- **FR-022**: The alarm editor MUST present the alarm as a sentence.
  - Its changeable parts (time, repeat days, snooze, label) are visibly marked.
  - Each part, when tapped, opens a focused picker for that value only.
- **FR-023**: Each changeable part MUST be operable with a screen reader, announcing its
  purpose and current value.

**Permissions**
- **FR-024**: The app MUST detect when any permission or setting needed for these is
  missing:
  - ringing on time (exact alarms)
  - showing the ringing screen (full-screen notifications, display over other apps)
  - posting the alarm notification (notifications)
- **FR-025**: When a needed permission is missing, the app MUST show a plain message
  naming what is missing, with an action that opens the matching system screen.
- **FR-026**: The permission state MUST be re-checked whenever the app returns to the
  foreground.

**Foundation**
- **FR-027**: All user-facing text MUST be available in Turkish and English, selected from
  the device language, with English as the fallback.
- **FR-028**: The app MUST follow the system light/dark setting and apply LibreWake's
  visual language (DESIGN.md) to every screen in this feature, replacing the previous
  look.
- **FR-029**: Times MUST be displayed and picked in the device's 12- or 24-hour format.
- **FR-030**: All screens in this feature MUST remain usable at the largest system font
  size, with touch targets of at least 48dp.
- **FR-031**: The app MUST NOT make any network request and MUST NOT collect analytics.
  The alarm core MUST be project-owned, replacing the previous third-party alarm
  library.

### Key Entities

- **Alarm**: A user-defined wake-up.
  - Fields: identifier, time of day (hour, minute), optional label (≤40 chars), repeat
    weekdays (empty means one-time), snooze (off, or 1–10 minutes; default 5), enabled
    flag, creation time.
  - Later features add mission, sound, and other settings.
- **Alarm occurrence**: One concrete ringing of an alarm at a specific date and time.
  - State: scheduled, ringing, snoozed (with re-ring time), stopped, or missed.
  - Tracks whether its single snooze has been used.
- **Permission status**: The current state of each permission or setting the ringing
  depends on (granted / missing), with the action to fix it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a test matrix of 20 scheduled alarms on a physical Android device,
  spread across these conditions, 100% ring within the scheduled minute:
  - app removed from recents
  - device idle 1+ hour
  - reboot
  - time zone change
  - app update
- **SC-002**: A first-time user can set an alarm from opening the app in under 30 seconds
  without instructions.
- **SC-003**: From the alarm minute to sound playing and the ringing screen visible over
  the lock screen takes under 3 seconds.
- **SC-004**: Stop silences sound and vibration in under 1 second after the hold
  completes, and no single tap ever stops a ringing alarm.
- **SC-005**: 100% of user-visible strings in this feature exist in both Turkish and
  English, with zero untranslated strings shown in either language.
- **SC-006**: Every text/background pair in both themes meets WCAG AA contrast (4.5:1),
  and every screen passes a screen-reader walkthrough with all controls labelled.
- **SC-007**: With any one ringing-related permission revoked, users see a message
  naming it within 1 second of returning to the app, and its fix action opens the right
  system screen in 100% of cases.
- **SC-008**: The app performs zero network requests during the full test matrix. This
  is verified by the release build declaring no internet permission, which makes network
  access impossible.

## Assumptions

- **Snooze:** set per alarm: off, or 1–10 whole minutes (default 5). At most one snooze
  per occurrence. With snooze off, the alarm rings until stopped.
- **Volume ramp:** reaches the user's alarm volume, never exceeds it, and never changes
  the user's volume setting.
- **Stop is immediate.** Missions, the "Are you awake?" check, and the emergency PIN are
  later features. Since none of these exist yet, stop needs no PIN.
- **Sound:** only the bundled default alarm sound is available. Custom and additional
  sounds are a later feature.
- **Permissions:** handling here is minimal, limited to detection and a plain message
  with a fix link. The full onboarding, battery-optimization guidance, the "Ready?"
  indicator, and the test alarm are a later feature.
- **Platform:** Android 10 or newer, phones only. Tablets and landscape layouts are not
  optimized.
- **Existing data:** alarms created by the previous version of the app can be discarded;
  there are no external users yet, so no migration is required.
- **Language:** only Turkish and English, with no in-app language picker in this feature.
  Device language decides.
- **Calls:** during a phone call, the platform's standard behavior for alarm sound is
  acceptable, as long as the alarm is visible and rings normally after the call.
