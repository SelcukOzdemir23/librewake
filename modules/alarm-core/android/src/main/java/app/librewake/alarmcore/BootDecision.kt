package app.librewake.alarmcore

import java.time.ZonedDateTime

/**
 * After the phone (re)starts: which alarms came due while it was off, and should they ring
 * late (≤ 10 minutes ago) or be reported as missed (spec FR-017, clarification 1).
 */
object BootDecision {
  const val LATE_WINDOW_MS = 10 * 60_000L

  data class Decision(
    val lateRing: List<String>,
    val lateScheduledAt: Long?,
    val lateIsSnooze: Boolean,
    val missed: List<Alarm>,
  )

  /**
   * [computedAt] is when the schedule was last computed (data-model.md Occurrence.scheduledAt
   * values after it and before [now] passed while nothing could ring).
   */
  fun decide(
    alarms: List<Alarm>,
    occurrences: Map<String, Occurrence>,
    computedAt: Long,
    now: ZonedDateTime,
  ): Decision {
    val nowMs = now.toInstant().toEpochMilli()
    if (computedAt <= 0L) return Decision(emptyList(), null, false, emptyList())
    val since = Planner.zoned(computedAt, now.zone)

    // (alarm, dueAt, isSnooze) for everything that came due in (computedAt, now].
    val due = mutableListOf<Triple<Alarm, Long, Boolean>>()
    for (alarm in alarms) {
      if (!alarm.enabled) continue
      val occ = occurrences[alarm.id]
      val snoozeUntil = occ?.snoozeUntil
      if (occ?.state == OccurrenceState.SNOOZED && snoozeUntil != null) {
        if (snoozeUntil <= nowMs) due += Triple(alarm, snoozeUntil, true)
        continue
      }
      if (occ?.isLive == true) continue
      val at = NextOccurrence.next(alarm, since).toInstant().toEpochMilli()
      if (at <= nowMs) due += Triple(alarm, at, false)
    }

    val late = due.filter { nowMs - it.second <= LATE_WINDOW_MS }
    val missed = due.filter { nowMs - it.second > LATE_WINDOW_MS }.map { it.first }
    // Ring the most recent due time; anything else that is late joins the same ring.
    val newest = late.maxOfOrNull { it.second }
    return Decision(
      lateRing = late.map { it.first.id },
      lateScheduledAt = newest,
      lateIsSnooze = late.isNotEmpty() && late.all { it.third },
      missed = missed,
    )
  }

  /** Missed one-time alarms are disabled; repeating ones roll on to their next day. */
  fun applyMissed(alarms: List<Alarm>, missed: List<Alarm>): List<Alarm> {
    val ids = missed.filter { it.isOneTime }.map { it.id }.toSet()
    return alarms.map { if (it.id in ids) it.copy(enabled = false) else it }
  }
}
