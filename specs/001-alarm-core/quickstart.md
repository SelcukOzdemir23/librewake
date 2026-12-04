# Quickstart & Validation: 001-alarm-core

How to build, run, and prove this feature works. Behavior details are in
[spec.md](./spec.md); interfaces are in [contracts/](./contracts/).

## Prerequisites

- Node (repo `.npmrc` applies), Android SDK at `~/Android/Sdk`, **JDK 17** as `JAVA_HOME`.
- A physical Android 10+ phone with USB debugging (`adb devices` lists it).

## Build and run

```bash
npm ci
npx expo prebuild --platform android --clean   # android/ is generated, not committed
JAVA_HOME=~/.local/opt/jdk-17.0.21+9 ANDROID_HOME=~/Android/Sdk npx expo run:android --device
```

## Automated gates (must pass before merge)

```bash
npx tsc --noEmit
npm run lint
npm test                                                    # Jest, incl. shared fixtures
(cd android && ./gradlew :alarm-core:testDebugUnitTest)     # Kotlin, same fixtures
(cd android && ./gradlew assembleDebug)
```

## Release privacy check (SC-008, Constitution I)

```bash
(cd android && ./gradlew assembleRelease)
$ANDROID_HOME/build-tools/36.0.0/aapt2 dump permissions android/app/build/outputs/apk/release/app-release.apk | grep -c INTERNET   # expect 0
```

## Device test matrix (SC-001, SC-003, SC-007)

Set an alarm about 2 minutes ahead for each row. The row passes when the full-screen
ring appears with sound within the scheduled minute. Record the measured delay for
SC-003.

| # | Condition | Steps |
|---|---|---|
| 1 | Locked screen | Lock the phone and wait. |
| 2 | Unlocked, in another app | Open a browser and wait. Ring screen in front, not a banner. |
| 3 | App removed from recents | Swipe the app away, lock, and wait. |
| 4 | Doze | `adb shell dumpsys deviceidle force-idle`, then wait. |
| 5 | Reboot before alarm | Set alarm +5 min, reboot, and **do not unlock**. Must ring on the lock screen. |
| 6 | Late boot | Set alarm +2 min, power off, power on at +6 min. Rings immediately. |
| 7 | Missed | Same as 6, but power on at +15 min. "Missed" notification; a one-time alarm is disabled. |
| 8 | Time zone change | Set alarm 07:00, change zone, and verify the next-alarm sentence and the ring at local 07:00. |
| 9 | App update | `adb install -r` a newer build. Alarm still rings without opening the app. |
| 10 | Snooze | Snooze, ring again after N min, no snooze shown. Snooze off: no snooze button. |
| 11 | Hold-to-stop | A tap does nothing. Releasing at about 1 s does nothing. A 1.5 s hold stops it in under 1 s. |
| 12 | During call | Call the phone at alarm time. Vibration and screen show, sound waits, sound starts after hang-up. |
| 13 | Permissions | Revoke notifications, then full-screen intent, then display over apps, one at a time. Each shows a message whose fix opens the right screen; the message clears on return. |

Repeat rows 1–9 until 20 alarms have been observed in total. All must pass (SC-001).

## Manual UX checks

- Switch the system language TR ↔ EN, theme light ↔ dark, and 12/24-hour format. All
  screens follow the change, with no untranslated text (SC-005).
- Set font size to the largest. Nothing is clipped. Every touch target is at least 48dp.
- Run a TalkBack walkthrough of home, editor, and ring. Every slot and button announces
  its purpose and value (SC-006).
- First-run timing: setting an alarm from app open takes under 30 s (SC-002).
