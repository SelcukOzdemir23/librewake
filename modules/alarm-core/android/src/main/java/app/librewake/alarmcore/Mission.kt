package app.librewake.alarmcore

import org.json.JSONObject

/** How an alarm is turned off (003 data-model.md Alarm.mission). */
sealed class Mission {
  abstract val type: String

  object None : Mission() {
    override val type = "none"
  }

  object Light : Mission() {
    override val type = "light"
  }

  data class Math(val difficulty: String = "medium", val count: Int = 3) : Mission() {
    override val type = "math"
  }

  data class Step(val steps: Int = 30) : Mission() {
    override val type = "step"
  }

  val isNone: Boolean
    get() = this is None

  /** Sensor missions run natively and may fall back to the emergency path (FR-016). */
  val usesSensor: Boolean
    get() = this is Light || this is Step

  fun toJson(): JSONObject {
    val o = JSONObject().put("type", type)
    when (this) {
      is Math -> o.put("difficulty", difficulty).put("count", count)
      is Step -> o.put("steps", steps)
      else -> Unit
    }
    return o
  }

  fun toMap(): Map<String, Any?> =
    when (this) {
      is Math -> mapOf("type" to type, "difficulty" to difficulty, "count" to count)
      is Step -> mapOf("type" to type, "steps" to steps)
      else -> mapOf("type" to type)
    }

  companion object {
    val DIFFICULTIES = listOf("easy", "medium", "hard")
    const val COUNT_MIN = 1
    const val COUNT_MAX = 5
    const val STEPS_MIN = 10
    const val STEPS_MAX = 100
    const val STEPS_STEP = 5

    private fun invalid(message: String) = AlarmCoreException(ErrorCode.INVALID_ALARM, message)

    /** A missing mission (records saved before 003) loads as [None] (research R7). */
    fun fromJson(o: JSONObject?): Mission {
      if (o == null) return None
      return build(
        o.optString("type", "none"),
        if (o.has("difficulty")) o.getString("difficulty") else null,
        if (o.has("count")) o.getInt("count") else null,
        if (o.has("steps")) o.getInt("steps") else null,
      )
    }

    /** From the JS bridge map; numbers arrive as Double. */
    fun fromMap(m: Map<*, *>?): Mission {
      if (m == null) return None
      val type = m["type"] as? String ?: throw invalid("mission.type must be a string")
      return build(
        type,
        m["difficulty"] as? String,
        (m["count"] as? Number)?.toInt(),
        (m["steps"] as? Number)?.toInt(),
      )
    }

    private fun build(type: String, difficulty: String?, count: Int?, steps: Int?): Mission =
      when (type) {
        "none" -> None
        "light" -> Light
        "math" -> validated(Math(difficulty ?: "medium", count ?: 3))
        "step" -> validated(Step(steps ?: 30))
        else -> throw invalid("unknown mission type: $type")
      }

    fun validated(m: Mission): Mission {
      when (m) {
        is Math -> {
          if (m.difficulty !in DIFFICULTIES) throw invalid("mission.difficulty: ${m.difficulty}")
          if (m.count !in COUNT_MIN..COUNT_MAX) throw invalid("mission.count: ${m.count}")
        }
        is Step -> {
          if (m.steps !in STEPS_MIN..STEPS_MAX || m.steps % STEPS_STEP != 0) {
            throw invalid("mission.steps: ${m.steps}")
          }
        }
        else -> Unit
      }
      return m
    }
  }
}
