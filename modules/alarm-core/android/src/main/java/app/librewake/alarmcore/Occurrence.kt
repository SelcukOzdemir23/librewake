package app.librewake.alarmcore

import java.time.Instant
import java.time.ZonedDateTime
import org.json.JSONObject

enum class OccurrenceState { SCHEDULED, RINGING, SNOOZED, STOPPED, MISSED }

/** One concrete ring of an alarm (data-model.md Occurrence). */
data class Occurrence(
  val alarmId: String,
  val scheduledAt: Long,
  val state: OccurrenceState,
  val snoozeUsed: Boolean = false,
  val snoozeUntil: Long? = null,
) {
  val isLive: Boolean
    get() = state == OccurrenceState.RINGING || state == OccurrenceState.SNOOZED

  fun toJson(): JSONObject =
    JSONObject()
      .put("alarmId", alarmId)
      .put("scheduledAt", scheduledAt)
      .put("state", state.name)
      .put("snoozeUsed", snoozeUsed)
      .put("snoozeUntil", snoozeUntil ?: JSONObject.NULL)

  companion object {
    fun fromJson(o: JSONObject) =
      Occurrence(
        alarmId = o.getString("alarmId"),
        scheduledAt = o.getLong("scheduledAt"),
        state = OccurrenceState.valueOf(o.getString("state")),
        snoozeUsed = o.optBoolean("snoozeUsed", false),
        snoozeUntil = if (o.isNull("snoozeUntil")) null else o.getLong("snoozeUntil"),
      )
  }
}

/** The single next system alarm: when, which alarms, and whether it ends a snooze. */
data class Trigger(val at: Long, val alarmIds: List<String>, val isSnooze: Boolean)

/** Result of a ring-state transition: new occurrences, plus alarms whose ring ended. */
data class Transition(val occurrences: Map<String, Occurrence>, val ended: List<String>)

/**
 * Pure state machine over occurrences (data-model.md state transitions). Callers persist
 * the result and apply [endRing] to disable one-time alarms.
 */
object RingLogic {
  /**
   * Alarms [alarmIds] are due now. Any ring still live (ringing or snoozed) is replaced and
   * counts as ended. Alarms due in the same minute share one ring.
   */
  fun startRing(
    occurrences: Map<String, Occurrence>,
    alarmIds: List<String>,
    scheduledAt: Long,
    isSnooze: Boolean,
  ): Transition {
    val replaced = occurrences.values.filter { it.isLive && it.alarmId !in alarmIds }
    val next = occurrences.toMutableMap()
    replaced.forEach { next.remove(it.alarmId) }
    for (id in alarmIds) {
      val previous = occurrences[id]
      next[id] =
        Occurrence(
          alarmId = id,
          scheduledAt = if (isSnooze && previous != null) previous.scheduledAt else scheduledAt,
          state = OccurrenceState.RINGING,
          snoozeUsed = isSnooze && previous?.snoozeUsed == true,
          snoozeUntil = null,
        )
    }
    return Transition(next, replaced.map { it.alarmId })
  }

  /** The alarms in the live ring, earliest-created first is decided by the caller. */
  fun liveIds(occurrences: Map<String, Occurrence>): List<String> =
    occurrences.values.filter { it.isLive }.map { it.alarmId }

  /** Snooze is allowed when the ringing alarm has snooze on and has not used it. */
  fun canSnooze(occurrences: Map<String, Occurrence>, primary: Alarm?): Boolean {
    if (primary == null || primary.snoozeMinutes == null) return false
    val occ = occurrences[primary.id] ?: return false
    return occ.state == OccurrenceState.RINGING && !occ.snoozeUsed
  }

  fun snooze(occurrences: Map<String, Occurrence>, primary: Alarm?, now: Long): Transition {
    if (!canSnooze(occurrences, primary)) {
      throw AlarmCoreException(ErrorCode.SNOOZE_UNAVAILABLE, "snooze is off or already used")
    }
    val until = now + (primary!!.snoozeMinutes!! * 60_000L)
    val next = occurrences.toMutableMap()
    for (occ in occurrences.values.filter { it.state == OccurrenceState.RINGING }) {
      next[occ.alarmId] =
        occ.copy(state = OccurrenceState.SNOOZED, snoozeUsed = true, snoozeUntil = until)
    }
    return Transition(next, emptyList())
  }

  /** Hold-to-stop: every live occurrence ends. */
  fun stop(occurrences: Map<String, Occurrence>): Transition {
    val live = liveIds(occurrences)
    return Transition(occurrences - live.toSet(), live)
  }

  /** Disabling or deleting an alarm ends its pending snooze or ring. */
  fun cancel(occurrences: Map<String, Occurrence>, alarmId: String): Transition {
    val occ = occurrences[alarmId] ?: return Transition(occurrences, emptyList())
    return Transition(occurrences - alarmId, if (occ.isLive) listOf(alarmId) else emptyList())
  }

  /** After a ring ends, one-time alarms are disabled; repeating ones simply roll on. */
  fun endRing(alarms: List<Alarm>, ended: Collection<String>): List<Alarm> =
    alarms.map { if (it.id in ended && it.isOneTime) it.copy(enabled = false) else it }
}

/** Picks the earliest pending trigger across enabled alarms and live snoozes (research R3). */
object Planner {
  fun plan(
    alarms: List<Alarm>,
    occurrences: Map<String, Occurrence>,
    now: ZonedDateTime,
    testAt: Long? = null,
    checkAt: Long? = null,
  ): Trigger? {
    val candidates = mutableListOf<Triple<Long, String, Boolean>>()
    // 004: the pending or showing "Are you awake?" check (research R1).
    if (checkAt != null) candidates += Triple(checkAt, AwakeCheckLogic.ID, false)
    if (testAt != null && occurrences[TestLogic.ID]?.isLive != true) {
      candidates += Triple(testAt, TestLogic.ID, false)
    }
    val byId = alarms.associateBy { it.id }
    for (occ in occurrences.values) {
      val until = occ.snoozeUntil
      if (occ.state == OccurrenceState.SNOOZED && until != null && byId[occ.alarmId]?.enabled == true) {
        candidates += Triple(until, occ.alarmId, true)
      }
    }
    for (alarm in alarms) {
      if (!alarm.enabled) continue
      if (occurrences[alarm.id]?.isLive == true) continue
      val at = NextOccurrence.next(alarm, now).toInstant().toEpochMilli()
      candidates += Triple(at, alarm.id, false)
    }
    val earliest = candidates.minOfOrNull { it.first } ?: return null
    // A real alarm due at the same moment wins over the test (FR-015) and the check (004).
    val reserved = setOf(TestLogic.ID, AwakeCheckLogic.ID)
    val due =
      candidates.filter { it.first == earliest }.let { same ->
        if (same.any { it.second !in reserved }) same.filter { it.second !in reserved } else same
      }
    return Trigger(earliest, due.map { it.second }.distinct(), due.all { it.third })
  }

  fun nextTriggerFor(alarm: Alarm, now: ZonedDateTime): Long? =
    if (alarm.enabled) NextOccurrence.next(alarm, now).toInstant().toEpochMilli() else null

  fun zoned(epochMs: Long, zone: java.time.ZoneId): ZonedDateTime =
    ZonedDateTime.ofInstant(Instant.ofEpochMilli(epochMs), zone)
}
