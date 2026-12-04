package app.librewake.alarmcore

import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZonedDateTime
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.fail
import org.junit.Test

/** 002 research R6, FR-012..015 (T020). */
class TestAlarmTest {
  private val zone = ZoneId.of("Europe/Istanbul")
  private fun at(iso: String) = ZonedDateTime.of(LocalDateTime.parse(iso), zone)
  private fun ms(iso: String) = at(iso).toInstant().toEpochMilli()
  private val real = Alarm("real", 23, 0, "", emptyList(), 5, true, 1)

  @Test
  fun scheduledOneMinuteAheadAndPlanned() {
    val now = ms("2026-12-07T22:00:00")
    val test = TestLogic.schedule(TestAlarm(), emptyMap(), now)
    assertEquals(TestState.PENDING, test.state)
    assertEquals(now + 60_000, test.at)
    val plan = Planner.plan(listOf(real), emptyMap(), at("2026-12-07T22:00:00"), TestLogic.pendingAt(test))!!
    assertEquals(listOf(TestLogic.ID), plan.alarmIds)
    assertEquals(now + 60_000, plan.at)
  }

  @Test
  fun blockedWhileARealAlarmIsLive() {
    val ringing = RingLogic.startRing(emptyMap(), listOf("real"), ms("2026-12-07T23:00:00"), false)
    try {
      TestLogic.schedule(TestAlarm(), ringing.occurrences, ms("2026-12-07T23:00:10"))
      fail("expected TEST_BLOCKED")
    } catch (e: AlarmCoreException) {
      assertEquals(ErrorCode.TEST_BLOCKED, e.code)
    }
  }

  @Test
  fun stopRecordsSuccessAndNeverTouchesAlarms() {
    var test = TestLogic.schedule(TestAlarm(), emptyMap(), ms("2026-12-07T22:00:00"))
    val ring = RingLogic.startRing(emptyMap(), listOf(TestLogic.ID), test.at!!, false)
    test = TestLogic.onRingStart(test, listOf(TestLogic.ID), ring.ended)
    assertEquals(TestState.RINGING, test.state)
    assertFalse(RingLogic.canSnooze(ring.occurrences, TestLogic.syntheticAlarm(test.at!!, zone)))
    val stop = RingLogic.stop(ring.occurrences)
    test = TestLogic.onStop(test, stop.ended, ms("2026-12-07T22:01:05"))
    assertEquals(TestState.SUCCEEDED, test.state)
    assertEquals(ms("2026-12-07T22:01:05"), test.lastSuccessAt)
    // The reserved id is not an alarm, so ending it changes no alarm.
    assertEquals(listOf(real), RingLogic.endRing(listOf(real), stop.ended))
  }

  @Test
  fun aRealAlarmTakesPrecedenceAndCancelsTheTest() {
    var test = TestLogic.schedule(TestAlarm(), emptyMap(), ms("2026-12-07T22:59:30"))
    // Real alarm at 23:00:00 comes first; ringing it cancels the pending test.
    test = TestLogic.onRingStart(test, listOf("real"), emptyList())
    assertEquals(TestState.CANCELLED, test.state)
    assertNull(TestLogic.pendingAt(test))
  }

  @Test
  fun aRealAlarmReplacingARingingTestCancelsIt() {
    var test = TestLogic.schedule(TestAlarm(), emptyMap(), ms("2026-12-07T22:58:30"))
    val testRing = RingLogic.startRing(emptyMap(), listOf(TestLogic.ID), test.at!!, false)
    test = TestLogic.onRingStart(test, listOf(TestLogic.ID), testRing.ended)
    val realRing = RingLogic.startRing(testRing.occurrences, listOf("real"), ms("2026-12-07T23:00:00"), false)
    test = TestLogic.onRingStart(test, listOf("real"), realRing.ended)
    assertEquals(TestState.CANCELLED, test.state)
  }

  @Test
  fun cancelKeepsTheLastSuccess() {
    val test = TestAlarm(TestState.PENDING, 5L, lastSuccessAt = 1L)
    assertEquals(1L, TestLogic.cancel(test).lastSuccessAt)
  }
}
