# Device Validation: 002-onboarding-readiness

**Purpose**: Record physical-device results for task T030. The procedure is in
[quickstart.md](../quickstart.md).

**Status**: Not run yet. No phone was connected when the implementation finished.

**Device**: POCO C40 (220333QPG), Android 11 / MIUI 13 · **Build**: release APK from `002-onboarding-readiness`

| # | Check | Expected | Result |
|---|---|---|---|
| 1 | Fresh install, open | Intro, then one step per open item; granted or inapplicable steps are skipped | |
| 2 | Skip everything | Home opens; an alarm can be set in < 30 s; the readiness line names the first open item | |
| 3 | Autostart step | Opens MIUI Autostart; on return, asks "did you turn it on?" | |
| 4 | Battery step | System exemption dialog; afterwards `dumpsys deviceidle whitelist` lists the app | |
| 5 | Test alarm | Rings about 60 s later, locked and unlocked; says it is a test; home shows ready plus the last test time; no alarm is left in the list | |
| 6 | Volume | `adb shell media volume --stream 4 --set 0`: the readiness line names the volume; the fix raises it to 70% | |
| 7 | Restart with Autostart off | `adb reboot`, then open the app: the readiness line says alarms may be lost after a restart | |
| 8 | **Restart with Autostart on (closes 001 row 5)** | Alarm set for +5 min, `adb reboot`, phone not unlocked: the native locked ring screen appears on time | |
| 9 | Revoke each permission | The readiness line names it; the fix opens the right screen; the line clears on return | |
| 10 | TR/EN, TalkBack, largest font | Onboarding and the readiness line are translated, labelled, and not clipped | |

- **SC-001 timing:** onboarding without the test ___ s (target < 90 s), with the test ___ s
  (target < 3 min).
