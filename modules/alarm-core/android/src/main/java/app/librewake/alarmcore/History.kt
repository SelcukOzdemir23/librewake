package app.librewake.alarmcore

import org.json.JSONArray
import org.json.JSONObject

/** 007 FR-001: one record per ring of a real alarm, written when the ring ends. */
data class WakeRecord(
  val alarmId: String,
  val label: String,
  /** none | light | math | step */
  val mission: String,
  val scheduledAt: Long,
  val endedAt: Long,
  val snoozed: Boolean,
  /** mission | hold | emergency | missed | replaced */
  val outcome: String,
  /** off | pending | confirmed | unanswered */
  val check: String,
) {
  val key: String
    get() = "$alarmId@$scheduledAt"

  fun toJson(): JSONObject =
    JSONObject()
      .put("alarmId", alarmId)
      .put("label", label)
      .put("mission", mission)
      .put("scheduledAt", scheduledAt)
      .put("endedAt", endedAt)
      .put("snoozed", snoozed)
      .put("outcome", outcome)
      .put("check", check)

  fun toMap(): Map<String, Any?> =
    mapOf(
      "alarmId" to alarmId,
      "label" to label,
      "mission" to mission,
      "scheduledAt" to scheduledAt.toDouble(),
      "endedAt" to endedAt.toDouble(),
      "snoozed" to snoozed,
      "outcome" to outcome,
      "check" to check,
    )

  companion object {
    fun fromJson(o: JSONObject) =
      WakeRecord(
        alarmId = o.getString("alarmId"),
        label = o.optString("label", ""),
        mission = o.optString("mission", "none"),
        scheduledAt = o.getLong("scheduledAt"),
        endedAt = o.getLong("endedAt"),
        snoozed = o.optBoolean("snoozed", false),
        outcome = o.getString("outcome"),
        check = o.optString("check", "off"),
      )

    fun of(alarm: Alarm, scheduledAt: Long, endedAt: Long, snoozed: Boolean, outcome: String, check: String) =
      WakeRecord(alarm.id, alarm.label, alarm.mission.type, scheduledAt, endedAt, snoozed, outcome, check)
  }
}

/** Pure history rules (007 FR-001..003); AlarmEngine persists the results. */
object HistoryLogic {
  const val KEEP_MS = 90L * 24 * 60 * 60 * 1000
  const val MAX_RECORDS = 2_000

  /**
   * Adds or merges the record of one ring. A re-ring after an unanswered check is the same
   * ring: "unanswered" and "snoozed" are never undone by a later end of it.
   */
  fun record(list: List<WakeRecord>, rec: WakeRecord, now: Long): List<WakeRecord> {
    val old = list.firstOrNull { it.key == rec.key }
    val merged =
      if (old == null) rec
      else
        rec.copy(
          snoozed = rec.snoozed || old.snoozed,
          check = if (old.check == "unanswered") "unanswered" else rec.check,
        )
    return prune(list.filterNot { it.key == rec.key } + merged, now)
  }

  /** Sets the check result of a ring; "unanswered" is final. */
  fun setCheck(list: List<WakeRecord>, alarmId: String, scheduledAt: Long, check: String): List<WakeRecord> =
    list.map {
      if (it.alarmId == alarmId && it.scheduledAt == scheduledAt && it.check != "unanswered") it.copy(check = check)
      else it
    }

  fun prune(list: List<WakeRecord>, now: Long): List<WakeRecord> =
    list.filter { now - it.scheduledAt <= KEEP_MS }.sortedBy { it.scheduledAt }.takeLast(MAX_RECORDS)

  fun toJson(list: List<WakeRecord>): String = JSONArray(list.map { it.toJson() }).toString()

  fun fromJson(raw: String?): List<WakeRecord> {
    if (raw == null) return emptyList()
    val a = JSONArray(raw)
    return (0 until a.length()).map { WakeRecord.fromJson(a.getJSONObject(it)) }
  }
}
