<p align="center">
  <img src="assets/icon.png" width="96" alt="" />
</p>

<h1 align="center">LibreWake</h1>

<p align="center">
  An Android alarm that gets you out of bed and asks nothing in return.<br />
  No ads · no account · no tracking · no internet · MIT<br />
  <a href="https://selcukozdemir23.github.io/librewake/">selcukozdemir23.github.io/librewake</a>
</p>

<p align="center">
  <img src="docs/screenshots/home.png" width="200" alt="Home: next alarm sentence and two alarms" />
  <img src="docs/screenshots/ring.png" width="200" alt="Ringing with the Math mission" />
  <img src="docs/screenshots/check.png" width="200" alt="Are you awake? check with a countdown" />
  <img src="docs/screenshots/history.png" width="200" alt="History with a three-day streak" />
</p>

## Why

Most alarm apps that are good at waking you up are full of ads, accounts and trackers.
LibreWake keeps the useful parts (missions, a wake-up check, a streak) and drops the rest.
The release APK has **no `INTERNET` permission**, so the privacy claim can be checked:

```bash
aapt2 dump permissions LibreWake-1.0.0.apk | grep INTERNET   # prints nothing
```

## Features

- **Reliable alarms:** native scheduling (`AlarmManager.setAlarmClock`), full-screen over
  the lock screen, volume ramp, vibration. Alarms survive restarts (even before the first
  unlock), app updates, clock and time zone changes, Doze, and the app being swiped away.
- **Missions:** stop an alarm only by
  - **Math:** Easy, Medium or Hard, 1–5 sums
  - **Steps:** 10–100, counted with the screen off
  - **Light:** turn on the room light
- **Emergency PIN:** a 4-digit PIN can stop a mission alarm, once a day. If the sensor fails
  and the PIN is used up, the alarm switches to sums; it is never impossible to stop.
- **"Are you awake?":** optional per alarm. A few minutes after the alarm stops, one tap
  confirms; no answer and it rings again.
- **Sounds:** six sounds made in this repository, or your own file. Vibration per alarm.
- **History and streak:** 90 days on the phone, with a streak of mornings without snooze.
- **Readiness:** onboarding and a small status chip check every setting that can silently
  stop alarms: notifications, exact alarms, battery saving, and Xiaomi/Redmi/POCO Autostart
  and lock-screen permissions. A test alarm rings through the real alarm path.
- **Sentences, not settings:** an alarm reads as a sentence; tap a highlighted part to
  change it. Turkish and English, light and dark.

<p align="center">
  <img src="docs/screenshots/editor.png" width="200" alt="Alarm editor as a sentence, one clause per line" />
  <img src="docs/screenshots/home-dark.png" width="200" alt="Home in dark theme" />
  <img src="docs/screenshots/history-dark.png" width="200" alt="History in dark theme" />
  <img src="docs/screenshots/settings.png" width="200" alt="Settings" />
</p>

## Install

Download `LibreWake-1.0.0.apk` from
[Releases](https://github.com/SelcukOzdemir23/librewake/releases), open it on the phone and
allow installing from that source. Android 10 or newer. The SHA-256 of the signing
certificate is in the release notes.

## How it is built

```mermaid
flowchart LR
  UI["Expo Router screens"] --> Store["Zustand cache"]
  Store --> Core["alarm-core Kotlin module"]
  Core --> Prefs["Device-protected storage"]
  Core --> AM["AlarmManager.setAlarmClock"]
  AM --> Rx["AlarmReceiver"]
  Boot["Boot / update / time change"] --> Core
  Rx --> Svc["RingService: sound, ramp, sensors"]
  Svc --> Ring["Ring screen over the lock screen"]
  Rx --> Check["Are you awake? screen"]
```

- **The alarm core is ours** (`modules/alarm-core`): a Kotlin module that schedules and
  rings without the JavaScript runtime. It owns alarms, missions (sensor missions run in
  the ring service), the awake check, the emergency PIN (a salted PBKDF2 hash) and the
  history.
- **Pure logic is unit-tested on both sides:** JUnit for scheduling, recurrence, missions,
  the check, the PIN and history; Jest for the streak, the math generator (10,000 sums
  per level), sentences and every screen flow.
- **Design system:** [DESIGN.md](DESIGN.md): warm neutrals, Archivo, one color per
  mission, WCAG AA contrast checked.

## Spec-driven

Built with [GitHub Spec Kit](https://github.com/github/spec-kit): nothing is coded without
a spec.
- [Constitution](.specify/memory/constitution.md): the principles every plan is checked
  against.
- [specs/](specs/): one folder per feature (001–008), each with its spec, clarifications,
  plan, research, data model, tasks and device checklist.
- [docs/DECISIONS.md](docs/DECISIONS.md) and [docs/ROADMAP.md](docs/ROADMAP.md).

## Build

Requires Node, the Android SDK and **JDK 17**.

```bash
npm ci
npx expo prebuild --platform android --clean      # android/ is generated, not committed
npx tsc --noEmit && npm run lint && npm test
(cd android && ./gradlew :alarm-core:testDebugUnitTest assembleRelease)
```

Without the release key the release APK is signed with the debug key, which is fine for
trying it out. How releases are made: [docs/RELEASING.md](docs/RELEASING.md).

## Website

The landing page lives in [`site/`](site/) (Astro, no client JavaScript). It is built
locally and pushed to the `gh-pages` branch with `site/deploy.sh`, so publishing uses no
GitHub Actions minutes.

## License

MIT. Archivo: SIL Open Font License 1.1. All sounds are synthesized in this repository
([assets/sounds/SOURCES.md](assets/sounds/SOURCES.md)).

---

## Türkçe

LibreWake; reklamsız, hesapsız, internetsiz ve açık kaynak bir Android alarm uygulaması.
Alarm başına görev seçilebiliyor: matematik, adım ya da ışık. Görevli bir alarm, görev
bitmeden susmuyor. Gerçek bir acil durum için günde bir kez kullanılabilen 4 haneli bir
acil PIN var. İsteğe bağlı "Uyanık mısın?" kontrolü, alarm sustuktan birkaç dakika sonra
soruyor; cevap gelmezse alarm tekrar çalıyor. Altı hazır ses var, kendi ses dosyanı da
seçebiliyorsun. Geçmiş ve ertelemeden geçen günlerin serisi yalnızca telefonda tutuluyor.

Kurulum: [Releases](https://github.com/SelcukOzdemir23/librewake/releases) sayfasından
`LibreWake-1.0.0.apk` dosyasını indirip telefonda aç. Android 10 ve üzeri gerekiyor.
