# LibreWake Constitution

LibreWake is an open-source (MIT), privacy-first, ad-free, offline alarm app for Android.
It serves two people equally: the heavy sleeper who turns alarms off and falls back asleep,
and the privacy-conscious user who refuses ads and tracking. Its promise: it gets you out of
bed, reliably, and asks nothing in return. Voice: warm and a little playful, always short and
clear. The product name MUST come from a single source so it can change without code edits.

## Core Principles

### I. Private by Proof

- The app MUST NOT make network requests. No analytics, crash reporting, ads, accounts, or
  remote config.
- All user data MUST stay on the device.
- The release APK MUST NOT declare the `INTERNET` permission. Release verification MUST
  check the merged manifest.
- Dependencies MUST be MIT or a compatible free license. Paid or closed-source SDKs are
  forbidden.

Rationale: "offline" is a claim; a manifest without `INTERNET` is evidence anyone can check.

### II. Reliability First (NON-NEGOTIABLE)

- An enabled alarm MUST ring at its scheduled minute: app killed, device idle (Doze), or
  after reboot.
- Scheduling MUST use `AlarmManager.setAlarmClock`. Ringing MUST use a full-screen intent
  and a foreground service. Alarms MUST be rescheduled after boot, time change, and app
  update.
- The alarm core MUST be a small, project-owned Kotlin native module. It MUST NOT be a
  third-party single-maintainer library.
- The app MUST continuously show whether alarms can ring ("Ready?" indicator: permissions,
  battery optimization exemption, alarm volume) and how to fix any gap.
- Users MUST be able to fire a test alarm.

Rationale: the top complaint about mainstream mission alarms is that they silently fail.
Reliability is the feature everything else depends on.

### III. Persistent Wake-Up

- A ringing alarm MUST NOT stop until its mission is completed or an allowed escape
  (snooze, emergency dismiss) is used.
- The user chooses the mission per alarm: Light, Math, Step, or none.
- Alarm volume MUST ramp up over time.
- Snooze is limited to one per ring.
- Each alarm MAY turn on an "Are you awake?" check (off by default). When it is on, the
  check MUST appear after the ring ends normally (mission done, or hold-to-stop without a
  mission). If it is not confirmed in time, the alarm MUST ring again.
- If a mission's sensor is unavailable or fails, the alarm MUST keep ringing and the
  emergency dismiss MUST be offered. Emergency dismiss requires a user-set PIN and is
  limited to once per day.
- Transition: until the emergency PIN feature (005) lands, development builds MAY use a
  hold-to-stop labelled "Emergency stop" as the emergency dismiss, offered only when the
  sensor is unavailable or stalled. No release MAY ship with this interim path.

Rationale: half-awake dismissal is the failure mode this app exists to prevent.

### IV. Fewer, Finished Features

- Every feature MUST serve the core promise: waking the user reliably, without ads.
- A feature ships complete (states, errors, empty states, i18n, accessibility) or not at
  all.
- Ideas outside the current version's scope are recorded for a later version and MUST NOT
  enter the code.

Rationale: a small app that is fully finished beats a large one that is half finished.

### V. Original Interface, No AI Slop

- The app MUST have its own visual language, defined in `DESIGN.md` before UI work begins.
- Forbidden patterns:
  - purple/blue gradients
  - glassmorphism
  - excessive rounding
  - cards nested in cards
  - stock library icons used as-is
  - decorative emoji
  - placeholder copy
- All colors, spacing, and typography MUST come from theme tokens. No hard-coded values.
- Light and dark themes MUST both be supported and MUST follow the system setting.

Rationale: this is a portfolio piece. Generic, template-looking UI erases the point.

### VI. Onboarding That Earns Trust

- First launch MUST explain, briefly and warmly, what the app does and why each
  permission is needed before requesting it.
- Permissions required for ringing are requested during onboarding:
  - notifications
  - full-screen intent
  - exact alarms
  - battery optimization exemption, with manufacturer-specific guidance
- Mission-specific permissions (e.g. activity recognition for Step) MUST be requested only
  when that mission is chosen.
- Onboarding MUST end with a test alarm.

Rationale: permissions explained up front are granted; permissions demanded blindly are
denied, and denied permissions mean missed alarms.

### VII. Accessible and Bilingual

- Turkish and English MUST be fully supported, defaulting to the device language.
- All user-facing strings MUST come from i18n resources.
- The UI MUST provide:
  - screen-reader labels
  - scaling with system font size
  - WCAG AA contrast
  - touch targets of at least 48dp
- The ringing screen MUST use high contrast and large type for sleepy eyes.
- Accessibility is checked on every PR that touches UI.

Rationale: an alarm is used half-asleep; accessibility is a core requirement here.

### VIII. Tested Quality

- Business logic MUST have unit tests: scheduling, recurrence, missions, stores, readiness
  state.
- Critical UI flows MUST have component tests: create alarm, ring → mission → dismiss,
  onboarding.
- TypeScript MUST be strict. `any` is forbidden.
- Errors MUST be handled or propagated, never silently swallowed.
- Alarm, sensor, and permission behavior MUST be verified on a physical Android device
  before release.

Rationale: a bug in an alarm app costs someone their morning; tests are the safety net.

## Product Scope & Technical Constraints

- Platform: Android only, minimum Android 10 (API 29).
- Stack:
  - Expo SDK 56 (prebuild), React Native 0.85, TypeScript, Expo Router, Zustand
  - Storage: AsyncStorage, plus expo-secure-store for secrets
  - Hardware: Android `SensorManager` (light, step counter) and `MediaPlayer` inside the
    native alarm core, so missions keep working with the screen off
  - Quality: Jest + React Native Testing Library, ESLint + Prettier
- Android builds use JDK 17. Machine-specific paths MUST NOT be committed.
- v1 scope:
  - alarm CRUD, repeat days, multiple alarms
  - reliable native alarm core
  - Light, Math, and Step missions
  - snooze (once), volume ramp, "Are you awake?" check
  - emergency PIN dismiss
  - custom and bundled sounds
  - onboarding with test alarm
  - "Ready?" indicator
  - time-until-next-alarm display
  - local wake-up history and streak
  - TR/EN, light/dark themes
- Out of scope for v1:
  - photo mission
  - cloud sync, accounts
  - sleep tracking
  - iOS
  - backup/export
  - Play Store and F-Droid distribution

## Development Workflow & Quality Gates

- Spec-driven: specify → clarify → plan → tasks → analyze → implement. Code not traceable to
  a spec MUST NOT be merged.
- Branching:
  - `main` is the only long-lived branch. Direct commits to `main` are forbidden.
  - Work happens on short-lived branches: Spec Kit `NNN-feature-name`, or
    `chore/`, `fix/`, `docs/`.
  - Each branch goes push → PR → owner approval → merge to `main` → branch deleted.
- Commits follow Conventional Commits.
- Merge gates, all of which MUST pass:
  - `npm ci`
  - `npx tsc --noEmit`
  - `npm run lint` (zero errors)
  - `npm test`
  - for native changes, a successful `assembleDebug`
- The process is part of the portfolio. `specs/`, this constitution, and `docs/DECISIONS.md`
  are kept public, and the README explains the spec-driven workflow.
- Releases:
  - SemVer
  - signed APK on GitHub Releases, with release notes and `CHANGELOG.md`
  - README with screenshots

## Governance

- This constitution supersedes all other project guidance. On conflict it wins;
  `AGENTS.md`, specs, and plans MUST be updated to match.
- Amendments require a PR that changes this file, a short rationale, and owner approval.
- Versioning:
  - MAJOR: removing or redefining a principle
  - MINOR: adding a principle or section, or materially expanding one
  - PATCH: wording and clarification
- Every plan MUST pass the Constitution Check. Every PR review MUST confirm compliance.
  Any deviation MUST be justified in the plan's Complexity Tracking.

**Version**: 2.0.0 | **Ratified**: 2026-12-04 | **Last Amended**: 2026-12-06
