package app.librewake.alarmcore

import org.json.JSONArray
import org.json.JSONObject

/** Error codes shared with JS (contracts/alarm-core-module.md). */
enum class ErrorCode {
  INVALID_ALARM,
  NOT_FOUND,
  LIMIT_REACHED,
  SNOOZE_UNAVAILABLE,
  STORAGE_FAILED,
  SCHEDULE_FAILED,
  VOLUME_FAILED,
  TEST_BLOCKED,
  MISSION_REQUIRED,
  INVALID_PIN,
  PIN_BUSY,
  SOUND_INVALID,
  SOUND_TOO_BIG,
  SOUND_LIMIT,
}

class AlarmCoreException(val code: ErrorCode, message: String, cause: Throwable? = null) :
  Exception(message, cause)

/** An alarm as defined in data-model.md (Alarm). */
data class Alarm(
  val id: String,
  val hour: Int,
  val minute: Int,
  val label: String,
  /** ISO weekdays 1..7, unique and sorted; empty = one-time. */
  val repeatDays: List<Int>,
  /** null = snooze off, else 1..10 minutes. */
  val snoozeMinutes: Int?,
  val enabled: Boolean,
  /** Epoch ms, set once on create. */
  val createdAt: Long,
  /** 003: how the alarm is turned off; [Mission.None] = hold to stop. */
  val mission: Mission = Mission.None,
  /** 004: null = no "Are you awake?" check, else the delay in minutes (1..10). */
  val awakeCheckMinutes: Int? = null,
  /** 006: a bundled sound id or "own:<id>"; Classic by default. */
  val sound: String = Sounds.CLASSIC,
  /** 006: vibrate while ringing; on by default. */
  val vibrate: Boolean = true,
) {
  val isOneTime: Boolean
    get() = repeatDays.isEmpty()

  fun toJson(): JSONObject =
    JSONObject()
      .put("id", id)
      .put("hour", hour)
      .put("minute", minute)
      .put("label", label)
      .put("repeatDays", JSONArray(repeatDays))
      .put("snoozeMinutes", snoozeMinutes ?: JSONObject.NULL)
      .put("enabled", enabled)
      .put("createdAt", createdAt)
      .put("mission", mission.toJson())
      .put("awakeCheckMinutes", awakeCheckMinutes ?: JSONObject.NULL)
      .put("sound", sound)
      .put("vibrate", vibrate)

  fun toMap(): Map<String, Any?> =
    mapOf(
      "id" to id,
      "hour" to hour,
      "minute" to minute,
      "label" to label,
      "repeatDays" to repeatDays,
      "snoozeMinutes" to snoozeMinutes,
      "enabled" to enabled,
      "createdAt" to createdAt.toDouble(),
      "mission" to mission.toMap(),
      "awakeCheckMinutes" to awakeCheckMinutes,
      "sound" to sound,
      "vibrate" to vibrate,
    )

  companion object {
    const val MAX_ALARMS = 50
    const val MAX_LABEL = 40
    const val SNOOZE_MIN = 1
    const val SNOOZE_MAX = 10
    const val CHECK_MIN = 1
    const val CHECK_MAX = 10

    fun fromJson(o: JSONObject): Alarm {
      val days = o.getJSONArray("repeatDays")
      return Alarm(
        id = o.getString("id"),
        hour = o.getInt("hour"),
        minute = o.getInt("minute"),
        label = o.optString("label", ""),
        repeatDays = (0 until days.length()).map { days.getInt(it) },
        snoozeMinutes = if (o.isNull("snoozeMinutes")) null else o.getInt("snoozeMinutes"),
        enabled = o.getBoolean("enabled"),
        createdAt = o.getLong("createdAt"),
        mission = Mission.fromJson(o.optJSONObject("mission")),
        awakeCheckMinutes =
          if (!o.has("awakeCheckMinutes") || o.isNull("awakeCheckMinutes")) null
          else o.getInt("awakeCheckMinutes"),
        sound = o.optString("sound", Sounds.CLASSIC),
        vibrate = o.optBoolean("vibrate", true),
      )
    }

    /** Builds an alarm from the JS bridge map; numbers arrive as Double. */
    fun fromMap(m: Map<String, Any?>): Alarm {
      fun int(key: String): Int =
        (m[key] as? Number)?.toInt() ?: throw invalid("$key must be a number")
      val rawDays = m["repeatDays"] as? List<*> ?: throw invalid("repeatDays must be a list")
      return Alarm(
        id = m["id"] as? String ?: throw invalid("id must be a string"),
        hour = int("hour"),
        minute = int("minute"),
        label = m["label"] as? String ?: "",
        repeatDays = rawDays.map { (it as? Number)?.toInt() ?: throw invalid("repeatDays") },
        snoozeMinutes = (m["snoozeMinutes"] as? Number)?.toInt(),
        enabled = m["enabled"] as? Boolean ?: throw invalid("enabled must be a boolean"),
        createdAt = (m["createdAt"] as? Number)?.toLong() ?: throw invalid("createdAt"),
        mission = Mission.fromMap(m["mission"] as? Map<*, *>),
        awakeCheckMinutes = (m["awakeCheckMinutes"] as? Number)?.toInt(),
        sound = m["sound"] as? String ?: Sounds.CLASSIC,
        vibrate = m["vibrate"] as? Boolean ?: true,
      )
    }

    private fun invalid(message: String) = AlarmCoreException(ErrorCode.INVALID_ALARM, message)

    /**
     * Validates and normalizes (label trimmed, repeatDays sorted).
     * Rules: data-model.md Alarm.* constraints.
     */
    fun validated(a: Alarm): Alarm {
      if (a.id.isBlank()) throw invalid("id is empty")
      if (a.hour !in 0..23) throw invalid("hour out of range: ${a.hour}")
      if (a.minute !in 0..59) throw invalid("minute out of range: ${a.minute}")
      val label = a.label.trim()
      if (label.length > MAX_LABEL) throw invalid("label longer than $MAX_LABEL")
      if (a.repeatDays.any { it !in 1..7 }) throw invalid("repeatDays must be ISO weekdays 1-7")
      if (a.repeatDays.toSet().size != a.repeatDays.size) {
        throw invalid("repeatDays must be unique")
      }
      val snooze = a.snoozeMinutes
      if (snooze != null && snooze !in SNOOZE_MIN..SNOOZE_MAX) {
        throw invalid("snoozeMinutes must be null or $SNOOZE_MIN-$SNOOZE_MAX")
      }
      if (a.createdAt <= 0) throw invalid("createdAt must be positive")
      Mission.validated(a.mission)
      if (!Sounds.isValid(a.sound)) throw invalid("sound: ${a.sound}")
      val check = a.awakeCheckMinutes
      if (check != null && check !in CHECK_MIN..CHECK_MAX) {
        throw invalid("awakeCheckMinutes must be null or $CHECK_MIN-$CHECK_MAX")
      }
      return a.copy(label = label, repeatDays = a.repeatDays.sorted())
    }

    /** Inserts or replaces [alarm] in [existing], enforcing the alarm limit. */
    fun upsert(existing: List<Alarm>, alarm: Alarm): List<Alarm> {
      val valid = validated(alarm)
      val index = existing.indexOfFirst { it.id == valid.id }
      if (index >= 0) {
        // createdAt is immutable once set.
        val kept = valid.copy(createdAt = existing[index].createdAt)
        return existing.toMutableList().also { it[index] = kept }
      }
      if (existing.size >= MAX_ALARMS) {
        throw AlarmCoreException(ErrorCode.LIMIT_REACHED, "at most $MAX_ALARMS alarms")
      }
      return existing + valid
    }

    fun sorted(list: List<Alarm>): List<Alarm> =
      list.sortedWith(compareBy<Alarm>({ it.hour }, { it.minute }, { it.createdAt }))
  }
}
