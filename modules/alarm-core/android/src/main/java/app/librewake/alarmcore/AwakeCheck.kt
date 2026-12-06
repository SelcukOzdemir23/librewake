package app.librewake.alarmcore

import org.json.JSONObject

enum class CheckState { PENDING, SHOWING, RERINGING }

/** The "Are you awake?" check of one occurrence (004 data-model.md AwakeCheck). */
data class AwakeCheck(
  val alarmId: String,
  val scheduledAt: Long,
  val state: CheckState,
  val dueAt: Long,
  val deadline: Long? = null,
  val timeouts: Int = 0,
) {
  fun toJson(): JSONObject =
    JSONObject()
      .put("alarmId", alarmId)
      .put("scheduledAt", scheduledAt)
      .put("state", state.name)
      .put("dueAt", dueAt)
      .put("deadline", deadline ?: JSONObject.NULL)
      .put("timeouts", timeouts)

  companion object {
    fun fromJson(o: JSONObject) =
      AwakeCheck(
        alarmId = o.getString("alarmId"),
        scheduledAt = o.getLong("scheduledAt"),
        state = CheckState.valueOf(o.getString("state")),
        dueAt = o.getLong("dueAt"),
        deadline = if (o.isNull("deadline")) null else o.getLong("deadline"),
        timeouts = o.optInt("timeouts", 0),
      )
  }
}

/** What finishing a mission leads to. */
sealed class MissionEnd {
  data class Check(val check: AwakeCheck) : MissionEnd()

  /** Three checks went unanswered: the alarm ends, a notification says so (FR-010). */
  object Unanswered : MissionEnd()

  /** No mission, the test alarm, or nothing was ringing: no check. */
  object NoCheck : MissionEnd()
}

/** Pure transitions of the check (004 data-model.md); AlarmEngine persists the results. */
object AwakeCheckLogic {
  const val ID = "__check__"
  const val COUNTDOWN_MS = 60_000L
  const val MAX_TIMEOUTS = 3
  const val LATE_WINDOW_MS = 10 * 60_000L
  const val LATE_SHOW_DELAY_MS = 5_000L

  /**
   * The ring of [alarm] was ended by the user the normal way (mission completed, or
   * hold-to-stop for an alarm without a mission) at [now]. [current] is the check record.
   * Only alarms with the check turned on get one (clarification 2026-12-06).
   */
  fun onRingFinished(
    current: AwakeCheck?,
    alarm: Alarm,
    scheduledAt: Long,
    now: Long,
  ): MissionEnd {
    val minutes = alarm.awakeCheckMinutes
    if (minutes == null || alarm.id == TestLogic.ID) return MissionEnd.NoCheck
    // Timeouts carry over only within the same occurrence (a re-ring keeps scheduledAt).
    val timeouts =
      current
        ?.takeIf { it.alarmId == alarm.id && it.scheduledAt == scheduledAt }
        ?.timeouts ?: 0
    if (timeouts >= MAX_TIMEOUTS) return MissionEnd.Unanswered
    return MissionEnd.Check(
      AwakeCheck(alarm.id, scheduledAt, CheckState.PENDING, now + minutes * 60_000L, null, timeouts)
    )
  }

  /** Planner candidate time: the due time while pending, the deadline while showing. */
  fun plannerAt(check: AwakeCheck?): Long? =
    when (check?.state) {
      CheckState.PENDING -> check.dueAt
      CheckState.SHOWING -> check.deadline
      else -> null
    }

  fun show(check: AwakeCheck, now: Long): AwakeCheck =
    check.copy(state = CheckState.SHOWING, deadline = now + COUNTDOWN_MS)

  /** The countdown ran out: the alarm rings again and the count goes up (FR-009). */
  fun timeOut(check: AwakeCheck): AwakeCheck =
    check.copy(state = CheckState.RERINGING, deadline = null, timeouts = check.timeouts + 1)

  /** A ring of other alarms replaces the check (FR-011); a re-ring of its own keeps it. */
  fun onRingStart(check: AwakeCheck?, ringIds: List<String>): AwakeCheck? =
    check?.takeIf { it.alarmId in ringIds }

  /** Editing, disabling or deleting [alarmId] cancels its check (FR-011). */
  fun onAlarmChanged(check: AwakeCheck?, alarmId: String): AwakeCheck? =
    check?.takeIf { it.alarmId != alarmId }

  /**
   * After a restart (FR-012): a check whose time passed by at most 10 minutes comes back
   * shortly after start-up; later than that it is dropped. A re-ring in progress was a
   * ring and follows the alarm rules instead, so it is kept as is.
   */
  fun onRestart(check: AwakeCheck?, now: Long): AwakeCheck? {
    if (check == null || check.state == CheckState.RERINGING) return check
    val at = plannerAt(check) ?: return null
    if (at > now) return if (check.state == CheckState.SHOWING) pendingSoon(check, now) else check
    if (now - at > LATE_WINDOW_MS) return null
    return pendingSoon(check, now)
  }

  private fun pendingSoon(check: AwakeCheck, now: Long) =
    check.copy(state = CheckState.PENDING, dueAt = now + LATE_SHOW_DELAY_MS, deadline = null)
}
