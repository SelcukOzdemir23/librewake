# LibreWake

An alarm clock that gets you out of bed and asks nothing in return.
No ads, no account, no tracking, no network.

Android · React Native + Expo (prebuild) · Kotlin alarm core · MIT

> Status: v1 in progress. The alarm core (milestone 001) is in place; onboarding,
> wake-up missions and the rest of v1 are listed in [docs/ROADMAP.md](docs/ROADMAP.md).

## Three promises

1. **It rings.** Alarms fire at their minute with the app closed, the phone idle, after a
   reboot (even before you unlock), after an update, and across time zone changes.
2. **It is private, provably.** The release APK declares no `INTERNET` permission. Check
   it yourself:
   ```bash
   aapt2 dump permissions app-release.apk | grep INTERNET   # prints nothing
   ```
3. **It talks to you like a person.** Screens open with a sentence, such as "Yarın
   07:00'de kalkıyorsun. 7 saat 20 dakika uykun var.", and the underlined words are the
   parts you can change.

## What works today (milestones 001–002)

- **Alarms:** multiple alarms, each one-time or on chosen weekdays, with an optional
  label.
- **Editing:** a sentence editor. Tap the time, the days, the snooze, or the label to
  change it.
- **Ringing:**
  - full screen over the lock screen, or in front of other apps while the phone is in
    use
  - volume rises over 60 seconds, with vibration
  - during a phone call, sound waits and vibration continues
- **Stopping:** press and hold to stop. A sleepy tap does nothing.
- **Snooze:** chosen per alarm, either off or 1–10 minutes, at most once per ring.
- **Missed alarms:** if the phone was off at alarm time and starts within 10 minutes, the
  alarm still rings; later than that, you get a "missed" notification.
- **Onboarding:** one step per screen. Each permission is explained before it is asked,
  steps that are already fine are skipped, and everything can be skipped. On Xiaomi,
  Redmi and POCO phones it guides you to Autostart. It ends with a test alarm that rings
  a minute later through the real alarm path.
- **"Ready?" line:** the top of home says your alarms will ring, with when the last test
  was. If something would stop them, it names the most important problem and offers one
  fix: permissions, battery saving, Autostart (checked against real restarts), or a muted
  alarm volume.
- **Language and theme:** Turkish and English, light and dark theme following the
  system, and the 12/24-hour format from the device.

## How it is built

```mermaid
flowchart LR
  UI["Expo Router screens"] --> Store["Zustand cache"]
  Store --> Core["alarm-core Kotlin module"]
  Core --> Prefs["Device-protected storage"]
  Core --> AM["AlarmManager.setAlarmClock"]
  AM --> Rx["AlarmReceiver"]
  Boot["Boot / update / time change"] --> Core
  Rx --> Svc["RingService: native sound, ramp, vibration"]
  Svc --> Ring["Ring screen over the lock screen"]
```

- **The alarm core is ours** (`modules/alarm-core`): a small Kotlin module, not a
  third-party alarm library. It is the single source of truth for alarms, and it
  schedules and rings without the JavaScript runtime.
- **Next ring time is computed twice**, in Kotlin for scheduling and in TypeScript for
  the "7 h 20 min" sentence. Both pass the same test vectors, including daylight-saving
  gaps and overlaps.
- **The design system lives in [DESIGN.md](DESIGN.md):** the "Sentence" direction,
  Archivo type, one color per mission, and verified WCAG AA contrast.

## Spec-driven

This app is built with [GitHub Spec Kit](https://github.com/github/spec-kit). Nothing is
coded without a spec.
- [Constitution](.specify/memory/constitution.md): eight principles that every plan is
  checked against.
- [specs/001-alarm-core](specs/001-alarm-core/): the spec, clarifications, plan,
  research, data model, contracts, tasks, and validation guide for this milestone.
- [docs/DECISIONS.md](docs/DECISIONS.md): the main technical decisions, with the reasons
  behind them.

## Build

Requires Node, the Android SDK, and **JDK 17**.

```bash
npm ci
npx expo prebuild --platform android --clean      # android/ is generated, not committed
JAVA_HOME=/path/to/jdk-17 npx expo run:android --device
```

## Verify

```bash
npx tsc --noEmit && npm run lint && npm test
(cd android && ./gradlew :alarm-core:testDebugUnitTest assembleDebug)
```

Ringing must also be checked on a physical phone. See
[specs/001-alarm-core/quickstart.md](specs/001-alarm-core/quickstart.md) for the device
test matrix.

## License

MIT. Archivo font: SIL Open Font License 1.1. The alarm sound is synthesized in this
repository ([assets/sounds/SOURCES.md](assets/sounds/SOURCES.md)).
