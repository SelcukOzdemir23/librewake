package app.librewake.alarmcore

import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZonedDateTime
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** Late ring within 10 minutes vs missed (spec FR-017, data-model.md Occurrence.scheduledAt). */
class BootDecisionTest {
  private val zone = ZoneId.of("Europe/Istanbul")
  private fun at(iso: String) = ZonedDateTime.of(LocalDateTime.parse(iso), zone)
  private fun ms(iso: String) = at(iso).toInstant().toEpochMilli()

  private val oneTime = Alarm("once", 7, 0, "", emptyList(), 5, true, 1)
  private val daily = Alarm("daily", 7, 0, "", listOf(1, 2, 3, 4, 5, 6, 7), 5, true, 2)

  // Phone last computed a schedule at 06:58 and finished booting at `now`.
  private val computedAt = ms("2026-12-07T06:58:00")

  @Test
  fun nothingPassedWhileOff() {
    val d = BootDecision.decide(listOf(oneTime), emptyMap(), computedAt, at("2026-12-07T06:59:30"))
    assertTrue(d.lateRing.isEmpty())
    assertTrue(d.missed.isEmpty())
  }

  @Test
  fun withinTenMinutesRingsLate() {
    val d = BootDecision.decide(listOf(oneTime), emptyMap(), computedAt, at("2026-12-07T07:06:00"))
    assertEquals(listOf("once"), d.lateRing)
    assertEquals(ms("2026-12-07T07:00:00"), d.lateScheduledAt)
    assertTrue(d.missed.isEmpty())
  }

  @Test
  fun exactlyTenMinutesStillRings() {
    val d = BootDecision.decide(listOf(oneTime), emptyMap(), computedAt, at("2026-12-07T07:10:00"))
    assertEquals(listOf("once"), d.lateRing)
  }

  @Test
  fun laterThanTenMinutesIsMissedAndOneTimeIsDisabled() {
    val d = BootDecision.decide(listOf(oneTime, daily), emptyMap(), computedAt, at("2026-12-07T07:15:00"))
    assertTrue(d.lateRing.isEmpty())
    assertEquals(setOf("once", "daily"), d.missed.map { it.id }.toSet())
    val alarms = BootDecision.applyMissed(listOf(oneTime, daily), d.missed)
    assertFalse(alarms.first { it.id == "once" }.enabled)
    assertTrue(alarms.first { it.id == "daily" }.enabled)
    // The repeating alarm continues with its next occurrence.
    val plan = Planner.plan(alarms, emptyMap(), at("2026-12-07T07:15:00"))!!
    assertEquals(ms("2026-12-08T07:00:00"), plan.at)
  }

  @Test
  fun disabledAlarmsAreIgnored() {
    val d =
      BootDecision.decide(
        listOf(oneTime.copy(enabled = false)),
        emptyMap(),
        computedAt,
        at("2026-12-07T07:05:00"),
      )
    assertTrue(d.lateRing.isEmpty() && d.missed.isEmpty())
  }

  @Test
  fun aPendingSnoozeThatPassedRingsLate() {
    val snoozed =
      mapOf(
        "once" to
          Occurrence(
            "once",
            ms("2026-12-07T07:00:00"),
            OccurrenceState.SNOOZED,
            snoozeUsed = true,
            snoozeUntil = ms("2026-12-07T07:05:00"),
          )
      )
    val d = BootDecision.decide(listOf(oneTime), snoozed, ms("2026-12-07T07:01:00"), at("2026-12-07T07:08:00"))
    assertEquals(listOf("once"), d.lateRing)
    assertTrue(d.lateIsSnooze)
  }

  @Test
  fun noComputedAtMeansFreshInstallNothingMissed() {
    val d = BootDecision.decide(listOf(oneTime), emptyMap(), 0L, at("2026-12-07T07:05:00"))
    assertTrue(d.lateRing.isEmpty() && d.missed.isEmpty())
  }
}
