# Device Validation: 002-onboarding-readiness

**Purpose**: Record physical-device results for task T030. The procedure is in
[quickstart.md](../quickstart.md).

**Status**: Partially run on 2026-12-05. The open rows are deferred by the owner to one
device session before the v1 release (see docs/ROADMAP.md, release gate).

**Device**: POCO C40 (220333QPG), Android 11 / MIUI 13 · **Build**: release APK from `002-onboarding-readiness`

| # | Check | Expected | Result |
|---|---|---|---|
| 1 | Fresh install, open | Intro, then one step per open item; granted or inapplicable steps are skipped | Pass: 5 steps on Android 11 (intro, battery, autostart, overlay, test) |
| 2 | Skip everything | Home opens; an alarm can be set in < 30 s; the readiness line names the first open item | |
| 3 | Autostart step | Opens MIUI Autostart; on return, asks "did you turn it on?" | Pass (MIUIOP 10008 allow afterwards) |
| 4 | Battery step | System exemption dialog; afterwards `dumpsys deviceidle whitelist` lists the app | Pass (MIUI opened its own battery screen; whitelist `user,com.librewake.app`) |
| 5 | Test alarm | Rings about 60 s later, locked and unlocked; says it is a test; home shows ready plus the last test time; no alarm is left in the list | Pass: rang 10 ms after its time, home showed "Son test 1 dakika önce". The first try was cancelled by hand because the waiting screen looked stuck; a countdown was added (T035) and is **not yet re-checked** |
| 6 | Volume | `adb shell media volume --stream 4 --set 0`: the readiness line names the volume; the fix raises it to 70% | |
| 7 | Restart with Autostart off | `adb reboot`, then open the app: the readiness line says alarms may be lost after a restart | Open |
| 8 | **Restart with Autostart on (closes 001 row 5)** | Alarm set for +5 min, `adb reboot`, phone not unlocked: the native locked ring screen appears on time | Partial: the boot broadcast now arrives (alarm re-armed while locked), but the ring was 18 s late and showed no screen on the lock screen. Fixed by T032 (foreground broadcast) and T033 (MIUI lock-screen permission); **re-check open**. This phone has no PIN, so the native pre-unlock screen cannot be tested on it |
| 9 | Revoke each permission | The readiness line names it; the fix opens the right screen; the line clears on return | |
| 10 | TR/EN, TalkBack, largest font | Onboarding and the readiness line are translated, labelled, and not clipped | |

- **SC-001 timing:** onboarding without the test ___ s (target < 90 s), with the test ___ s
  (target < 3 min).

## Open before the v1 release

1. Re-run rows 5 and 8 with the build that contains T032–T036 (countdown, lock-screen
   step, foreground broadcast).
2. Row 7, row 9, and row 10.
3. Confirm the MIUI ops 10020/10021 are readable on the device. If they are not, the
   lock-screen step never shows and the guidance has to fall back to written directions.
4. Pre-unlock native ring screen on a phone with a PIN.

