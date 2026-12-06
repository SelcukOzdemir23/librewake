package app.librewake.alarmcore

import java.time.ZoneId
import java.time.ZonedDateTime
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** 004 data-model.md AwakeCheck transitions. */
class AwakeCheckTest {
  private val now = 1_800_000_000_000L
  private val at = now - 60_000L
  private val alarm =
    Alarm("a", 7, 0, "", emptyList(), 5, true, 1L, mission = Mission.Math("easy", 1), awakeCheckMinutes = 5)

  private fun pending() =
    (AwakeCheckLogic.onRingFinished(null, alarm, at, now) as MissionEnd.Check).check

  @Test
  fun theCheckComesAfterTheAlarmsOwnDelay() {
    val two = alarm.copy(awakeCheckMinutes = 2)
    val c = (AwakeCheckLogic.onRingFinished(null, two, at, now) as MissionEnd.Check).check
    assertEquals(now + 2 * 60_000L, c.dueAt)
  }

  @Test
  fun missionCompletionSchedulesTheCheckFiveMinutesLater() {
    val c = pending()
    assertEquals(CheckState.PENDING, c.state)
    assertEquals(now + 5 * 60_000L, c.dueAt)
    assertEquals(c.dueAt, AwakeCheckLogic.plannerAt(c))
  }

  @Test
  fun onlyAlarmsWithTheCheckOnGetOneWithOrWithoutAMission() {
    val off = alarm.copy(awakeCheckMinutes = null)
    assertEquals(MissionEnd.NoCheck, AwakeCheckLogic.onRingFinished(null, off, at, now))
    val plain = alarm.copy(mission = Mission.None)
    assertTrue(AwakeCheckLogic.onRingFinished(null, plain, at, now) is MissionEnd.Check)
    val test = alarm.copy(id = TestLogic.ID)
    assertEquals(MissionEnd.NoCheck, AwakeCheckLogic.onRingFinished(null, test, at, now))
  }

  @Test
  fun showingSetsASixtySecondDeadline() {
    val shown = AwakeCheckLogic.show(pending(), now + 300_000)
    assertEquals(CheckState.SHOWING, shown.state)
    assertEquals(now + 360_000, shown.deadline)
    assertEquals(shown.deadline, AwakeCheckLogic.plannerAt(shown))
  }

  @Test
  fun timeoutsCountUpAndStopAfterThree() {
    var record: AwakeCheck? = null
    repeat(3) {
      val end = AwakeCheckLogic.onRingFinished(record, alarm, at, now)
      val check = (end as MissionEnd.Check).check
      record = AwakeCheckLogic.timeOut(AwakeCheckLogic.show(check, now))
      assertNull(AwakeCheckLogic.plannerAt(record))
    }
    assertEquals(3, record!!.timeouts)
    assertEquals(MissionEnd.Unanswered, AwakeCheckLogic.onRingFinished(record, alarm, at, now))
  }

  @Test
  fun timeoutsDoNotCarryToAnotherOccurrence() {
    val old = pending().copy(timeouts = 3, state = CheckState.RERINGING)
    val end = AwakeCheckLogic.onRingFinished(old, alarm, at + 86_400_000L, now)
    assertEquals(0, (end as MissionEnd.Check).check.timeouts)
  }

  @Test
  fun otherRingsAndEditsClearTheCheck() {
    val c = pending()
    assertNull(AwakeCheckLogic.onRingStart(c, listOf("b")))
    assertEquals(c, AwakeCheckLogic.onRingStart(c, listOf("a", "b")))
    assertNull(AwakeCheckLogic.onAlarmChanged(c, "a"))
    assertEquals(c, AwakeCheckLogic.onAlarmChanged(c, "b"))
  }

  @Test
  fun restartWithinTenMinutesBringsItBackLaterDropsIt() {
    val c = pending()
    val due = c.dueAt
    assertEquals(c, AwakeCheckLogic.onRestart(c, due - 1_000))
    val late = AwakeCheckLogic.onRestart(c, due + 9 * 60_000)!!
    assertEquals(CheckState.PENDING, late.state)
    assertEquals(due + 9 * 60_000 + 5_000, late.dueAt)
    assertNull(AwakeCheckLogic.onRestart(c, due + 11 * 60_000))
    val shown = AwakeCheckLogic.show(c, due)
    assertEquals(CheckState.PENDING, AwakeCheckLogic.onRestart(shown, due + 10_000)!!.state)
  }

  @Test
  fun jsonRoundTrip() {
    val c = AwakeCheckLogic.show(pending(), now).copy(timeouts = 2)
    assertEquals(c, AwakeCheck.fromJson(JSONObject(c.toJson().toString())))
  }

  @Test
  fun plannerRingsTheCheckButARealAlarmWinsATie() {
    val zone = ZoneId.of("UTC")
    val clock = ZonedDateTime.of(2027, 1, 4, 6, 0, 0, 0, zone)
    val sevenAm = clock.withHour(7).toInstant().toEpochMilli()
    val early = Planner.plan(listOf(alarm), emptyMap(), clock, null, sevenAm - 60_000)!!
    assertEquals(listOf(AwakeCheckLogic.ID), early.alarmIds)
    val tie = Planner.plan(listOf(alarm), emptyMap(), clock, null, sevenAm)!!
    assertEquals(listOf("a"), tie.alarmIds)
    assertTrue(Planner.plan(emptyList(), emptyMap(), clock, null, null) == null)
  }
}
