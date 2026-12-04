# Quickstart & Validation: 002-onboarding-readiness

Build and run steps are the same as [001 quickstart](../001-alarm-core/quickstart.md).
Install the release APK with `adb install -r`. For a fresh install, uninstall first so
onboarding shows.

## Automated gates

```bash
npx tsc --noEmit && npm run lint && npm test
(cd android && ./gradlew :alarm-core:testDebugUnitTest assembleRelease)
```

## Device checks (reference: POCO C40, MIUI 13)

| # | Check | Expected |
|---|---|---|
| 1 | Fresh install, open | Intro, then one step per open item; steps that are already granted or do not apply are skipped |
| 2 | Skip everything | Lands on home; an alarm can be set in < 30 s; readiness names the first open item |
| 3 | Autostart step | Opens MIUI Autostart; on return, asks "did you turn it on?" |
| 4 | Battery step | System dialog to exempt the app; afterwards `dumpsys deviceidle whitelist` lists `com.librewake.app` |
| 5 | Test alarm from onboarding | Rings ~60 s later, locked and unlocked; ring screen says it is a test; after stop, home says ready + last test time; no alarm left in the list |
| 6 | Volume | `adb shell media volume --stream 4 --set 0`: readiness names volume; fix raises it to 70% with the system volume UI |
| 7 | Restart without Autostart | Turn Autostart off, `adb reboot`, open the app: readiness says alarms may be lost after a restart (even if confirmed earlier) |
| 8 | **Restart with Autostart (closes 001 row 5)** | Turn Autostart on, set an alarm +5 min, `adb reboot`, **do not unlock**: native locked ring screen appears on time |
| 9 | Revoke each permission | Readiness names it; fix opens the right screen; clears on return |
| 10 | TR/EN, TalkBack, largest font | All onboarding steps and the readiness line are translated, labelled, and unclipped |
