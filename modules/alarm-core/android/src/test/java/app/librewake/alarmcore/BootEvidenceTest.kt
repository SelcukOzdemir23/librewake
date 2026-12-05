package app.librewake.alarmcore

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** data-model.md BootEvidence (T003). */
class BootEvidenceTest {
  @Test
  fun freshInstallIsNotAFailure() {
    val e = BootEvidence.onAppStart(BootEvidence.NONE, currentBootCount = 8)
    assertFalse(e.autostartFailed(8))
    assertFalse(e.receivedAnyBoot)
  }

  @Test
  fun restartWithoutReceiverIsAFailure() {
    // Installed at boot 8, phone restarted (boot 9), receiver never ran, app opened.
    val installed = BootEvidence.onAppStart(BootEvidence.NONE, 8)
    val afterRestart = BootEvidence.onAppStart(installed, 9)
    assertTrue(afterRestart.autostartFailed(9))
  }

  @Test
  fun restartWithReceiverIsFine() {
    val installed = BootEvidence.onAppStart(BootEvidence.NONE, 8)
    val booted = BootEvidence.onBootReceived(installed, 9)
    val opened = BootEvidence.onAppStart(booted, 9)
    assertFalse(opened.autostartFailed(9))
    assertTrue(opened.receivedAnyBoot)
  }

  @Test
  fun aLaterGoodBootClearsAnEarlierFailure() {
    val installed = BootEvidence.onAppStart(BootEvidence.NONE, 8)
    val failed = BootEvidence.onAppStart(installed, 9)
    assertTrue(failed.autostartFailed(9))
    // User enables autostart; next restart delivers the broadcast.
    val fixed = BootEvidence.onBootReceived(failed, 10)
    assertFalse(fixed.autostartFailed(10))
  }

  @Test
  fun aFirstBootReceiptBeforeAnyAppStartInitializes() {
    val e = BootEvidence.onBootReceived(BootEvidence.NONE, 5)
    assertFalse(e.autostartFailed(5))
  }
}
