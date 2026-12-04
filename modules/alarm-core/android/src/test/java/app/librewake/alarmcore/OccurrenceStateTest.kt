package app.librewake.alarmcore

import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZonedDateTime
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** data-model.md state transitions (T032). */
class OccurrenceStateTest {
  private val zone = ZoneId.of("Europe/Istanbul")
  private fun at(iso: String) = ZonedDateTime.of(LocalDateTime.parse(iso), zone)
  private fun ms(iso: String) = at(iso).toInstant().toEpochMilli()

  private val oneTime =
    Alarm("once", 7, 0, "", emptyList(), 5, true, 1)
  private val weekdays =
    Alarm("weekdays", 7, 0, "", listOf(1, 2, 3, 4, 5), 5, true, 2)

  @Test
  fun scheduledToRingingToStoppedDisablesOneTime() {
    val ring = RingLogic.startRing(emptyMap(), listOf("once"), ms("2026-12-07T07:00:00"), false)
    assertEquals(OccurrenceState.RINGING, ring.occurrences.getValue("once").state)
    val stop = RingLogic.stop(ring.occurrences)
    assertTrue(stop.occurrences.isEmpty())
    assertEquals(listOf("once"), stop.ended)
    val alarms = RingLogic.endRing(listOf(oneTime, weekdays), stop.ended)
    assertFalse(alarms.first { it.id == "once" }.enabled)
    assertTrue(alarms.first { it.id == "weekdays" }.enabled)
  }

  @Test
  fun repeatingAlarmRollsToNextDayAfterStop() {
    // Monday 2026-12-07 07:00 rang and was stopped at 07:01.
    val ring =
      RingLogic.startRing(emptyMap(), listOf("weekdays"), ms("2026-12-07T07:00:00"), false)
    val stop = RingLogic.stop(ring.occurrences)
    val alarms = RingLogic.endRing(listOf(weekdays), stop.ended)
    val plan = Planner.plan(alarms, stop.occurrences, at("2026-12-07T07:01:00"))!!
    assertEquals(ms("2026-12-08T07:00:00"), plan.at)
    assertEquals(listOf("weekdays"), plan.alarmIds)
  }

  @Test
  fun fridayStopRollsOverWeekendToMonday() {
    val ring =
      RingLogic.startRing(emptyMap(), listOf("weekdays"), ms("2026-12-11T07:00:00"), false)
    val stop = RingLogic.stop(ring.occurrences)
    val plan = Planner.plan(listOf(weekdays), stop.occurrences, at("2026-12-11T07:02:00"))!!
    assertEquals(ms("2026-12-14T07:00:00"), plan.at)
  }

  @Test
  fun newDueAlarmReplacesTheRingingOne() {
    val first = RingLogic.startRing(emptyMap(), listOf("once"), ms("2026-12-07T07:00:00"), false)
    val second =
      RingLogic.startRing(first.occurrences, listOf("weekdays"), ms("2026-12-07T07:05:00"), false)
    assertEquals(listOf("once"), second.ended)
    assertEquals(setOf("weekdays"), second.occurrences.keys)
  }

  @Test
  fun alarmsDueInTheSameMinuteShareOneRingAndStopTogether() {
    val plan = Planner.plan(listOf(oneTime, weekdays), emptyMap(), at("2026-12-07T06:00:00"))!!
    assertEquals(listOf("once", "weekdays"), plan.alarmIds.sorted())
    val ring = RingLogic.startRing(emptyMap(), plan.alarmIds, plan.at, false)
    assertEquals(2, RingLogic.liveIds(ring.occurrences).size)
    val stop = RingLogic.stop(ring.occurrences)
    assertEquals(setOf("once", "weekdays"), stop.ended.toSet())
    assertTrue(stop.occurrences.isEmpty())
  }

  @Test
  fun ringingAlarmIsNotPlannedAgainWhileLive() {
    val ring = RingLogic.startRing(emptyMap(), listOf("once"), ms("2026-12-07T07:00:00"), false)
    assertNull(Planner.plan(listOf(oneTime), ring.occurrences, at("2026-12-07T07:00:10")))
  }

  @Test
  fun disabledAlarmsAreNeverPlanned() {
    assertNull(Planner.plan(listOf(oneTime.copy(enabled = false)), emptyMap(), at("2026-12-07T06:00:00")))
  }
}
