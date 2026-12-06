package app.librewake.alarmcore

import org.junit.Assert.assertEquals
import org.junit.Test

/** 007 FR-001..003. */
class HistoryTest {
  private val day = 24 * 60 * 60 * 1000L
  private val now = 1_800_000_000_000L
  private val alarm = Alarm("a", 7, 0, "Gym", emptyList(), 5, true, 1L, mission = Mission.Step(30))

  private fun rec(at: Long, outcome: String = "mission", check: String = "off", snoozed: Boolean = false) =
    WakeRecord.of(alarm, at, at + 60_000, snoozed, outcome, check)

  @Test
  fun oneRecordPerRingAndRoundTrip() {
    var list = HistoryLogic.record(emptyList(), rec(now - 1000), now)
    list = HistoryLogic.record(list, rec(now - 1000, check = "pending"), now)
    assertEquals(1, list.size)
    assertEquals("pending", list[0].check)
    assertEquals("Gym", list[0].label)
    assertEquals("step", list[0].mission)
    assertEquals(list, HistoryLogic.fromJson(HistoryLogic.toJson(list)))
  }

  @Test
  fun unansweredAndSnoozedAreNeverUndone() {
    var list = HistoryLogic.record(emptyList(), rec(now, check = "pending", snoozed = true), now)
    list = HistoryLogic.setCheck(list, "a", now, "unanswered")
    // The re-ring is completed and its new check confirmed: still unanswered, still snoozed.
    list = HistoryLogic.record(list, rec(now, check = "pending"), now)
    list = HistoryLogic.setCheck(list, "a", now, "confirmed")
    assertEquals("unanswered", list[0].check)
    assertEquals(true, list[0].snoozed)
  }

  @Test
  fun recordsOlderThanNinetyDaysAreRemoved() {
    var list = HistoryLogic.record(emptyList(), rec(now - 91 * day), now - 91 * day)
    list = HistoryLogic.record(list, rec(now - 10 * day), now)
    assertEquals(1, list.size)
    assertEquals(now - 10 * day, list[0].scheduledAt)
  }
}
