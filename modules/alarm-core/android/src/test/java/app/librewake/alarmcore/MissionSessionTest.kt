package app.librewake.alarmcore

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** 003 data-model.md MissionSession rules. */
class MissionSessionTest {
  private val t0 = 1_000_000L

  private fun session(m: Mission, sensor: Boolean = true) = MissionSession(m, "a@1", t0, sensor)

  @Test
  fun stepsCountFromTheFirstEvent() {
    val s = session(Mission.Step(20))
    s.onStepCounter(5_000f, t0 + 100)
    assertEquals(0, s.progress)
    assertTrue(s.onStepCounter(5_012f, t0 + 2_000))
    assertEquals(12, s.progress)
    s.onStepCounter(5_030f, t0 + 4_000)
    assertEquals(20, s.progress)
    assertTrue(s.isComplete)
  }

  @Test
  fun lightCompletesAfterThreeBrightSeconds() {
    val s = session(Mission.Light)
    assertTrue(s.onLight(120f, t0 + 1_000))
    assertFalse(s.isComplete)
    s.tick(t0 + 3_000)
    assertFalse(s.isComplete)
    s.tick(t0 + 4_000)
    assertTrue(s.isComplete)
  }

  @Test
  fun lightDipRestartsTheCount() {
    val s = session(Mission.Light)
    s.onLight(80f, t0)
    s.tick(t0 + 2_500)
    s.onLight(40f, t0 + 2_600)
    assertEquals(0, s.progress)
    s.onLight(80f, t0 + 2_700)
    s.tick(t0 + 5_000)
    assertFalse(s.isComplete)
    s.tick(t0 + 5_700)
    assertTrue(s.isComplete)
  }

  @Test
  fun dimLightChangesAreNotProgress() {
    val s = session(Mission.Light)
    assertFalse(s.onLight(10f, t0 + 1_000))
    assertFalse(s.onLight(50f, t0 + 2_000))
    assertEquals(t0, s.lastProgressAt)
    assertFalse(s.isDucked(t0 + 2_000))
  }

  @Test
  fun sensorMissionsStallAfterSixtySeconds() {
    val s = session(Mission.Step(30))
    assertFalse(s.isStuck(t0 + 59_999))
    assertTrue(s.isStuck(t0 + 60_000))
    s.onStepCounter(10f, t0 + 61_000)
    s.onStepCounter(11f, t0 + 62_000)
    assertFalse(s.isStuck(t0 + 62_000))
  }

  @Test
  fun mathNeverStalls() {
    val s = session(Mission.Math())
    assertFalse(s.isStuck(t0 + 10 * 60_000))
  }

  @Test
  fun unavailableSensorOffersTheEmergencyPathAtOnce() {
    assertTrue(session(Mission.Light, sensor = false).isStuck(t0))
    val s = session(Mission.Step(30))
    s.markSensorUnavailable()
    assertTrue(s.isStuck(t0))
  }

  @Test
  fun theFallbackIsMediumMathWithThreeSumsAndNeverStuck() {
    val f = MissionSession.fallbackFor("a@1", t0)
    assertEquals(Mission.Math("medium", 3), f.mission)
    assertEquals(3, f.target)
    assertTrue(f.fallback)
    assertFalse(f.isStuck(t0 + 10 * 60_000))
    assertEquals(true, f.toMap(t0)["fallback"])
  }

  @Test
  fun activityDucksForTenSeconds() {
    val s = session(Mission.Math())
    assertFalse(s.isDucked(t0))
    s.onActivity(t0 + 1_000)
    assertTrue(s.isDucked(t0 + 10_999))
    assertFalse(s.isDucked(t0 + 11_000))
    // A key press never resets the stall clock.
    assertEquals(t0, s.lastProgressAt)
  }

  @Test
  fun duckedVolumeIsTwentyPercentOfTheRamp() {
    assertEquals(0.5f, MissionSession.volumeFor(0.5f, false), 0.0001f)
    assertEquals(0.1f, MissionSession.volumeFor(0.5f, true), 0.0001f)
  }
}
