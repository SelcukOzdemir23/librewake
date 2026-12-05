package app.librewake.alarmcore

import java.time.Instant
import java.time.ZoneId
import org.json.JSONObject

enum class TestState { NONE, PENDING, RINGING, SUCCEEDED, CANCELLED }

/** data-model.md TestAlarm. */
data class TestAlarm(
  val state: TestState = TestState.NONE,
  val at: Long? = null,
  val lastSuccessAt: Long? = null,
) {
  fun toJson(): JSONObject =
    JSONObject()
      .put("state", state.name)
      .put("at", at ?: JSONObject.NULL)
      .put("lastSuccessAt", lastSuccessAt ?: JSONObject.NULL)

  fun toMap(): Map<String, Any?> =
    mapOf(
      "state" to state.name.lowercase(),
      "at" to at?.toDouble(),
      "lastSuccessAt" to lastSuccessAt?.toDouble(),
    )

  companion object {
    fun fromJson(o: JSONObject) =
      TestAlarm(
        state = TestState.valueOf(o.optString("state", TestState.NONE.name)),
        at = if (o.isNull("at")) null else o.getLong("at"),
        lastSuccessAt = if (o.isNull("lastSuccessAt")) null else o.getLong("lastSuccessAt"),
      )
  }
}

/**
 * The test alarm rides the real ring path as a reserved occurrence (002 research R6).
 * Pure transitions; AlarmEngine persists them.
 */
object TestLogic {
  const val ID = "__test__"
  const val DELAY_MS = 60_000L

  fun schedule(test: TestAlarm, occurrences: Map<String, Occurrence>, now: Long): TestAlarm {
    if (occurrences.values.any { it.isLive && it.alarmId != ID }) {
      throw AlarmCoreException(ErrorCode.TEST_BLOCKED, "a real alarm is ringing or snoozed")
    }
    return test.copy(state = TestState.PENDING, at = now + DELAY_MS)
  }

  fun cancel(test: TestAlarm): TestAlarm =
    if (test.state == TestState.PENDING || test.state == TestState.RINGING) {
      test.copy(state = TestState.CANCELLED, at = null)
    } else {
      test
    }

  /** Planner candidate time, if a test is waiting to ring. */
  fun pendingAt(test: TestAlarm): Long? = if (test.state == TestState.PENDING) test.at else null

  /**
   * A ring starts for [ringIds]; [ended] are rings it replaced. A real alarm always wins:
   * if the test was pending or ringing and is not part of this ring, it is cancelled.
   */
  fun onRingStart(test: TestAlarm, ringIds: List<String>, ended: List<String>): TestAlarm =
    when {
      ID in ringIds -> test.copy(state = TestState.RINGING)
      ID in ended -> cancel(test)
      test.state == TestState.PENDING && ringIds.isNotEmpty() -> cancel(test)
      else -> test
    }

  /** Hold-to-stop ended the ring: a stopped test is a success (FR-014). */
  fun onStop(test: TestAlarm, ended: List<String>, now: Long): TestAlarm =
    if (ID in ended && test.state == TestState.RINGING) {
      TestAlarm(state = TestState.SUCCEEDED, at = null, lastSuccessAt = now)
    } else {
      test
    }

  /** Shown by the ring screen: the test's own time, no label, no snooze. */
  fun syntheticAlarm(scheduledAt: Long, zone: ZoneId): Alarm {
    val t = Instant.ofEpochMilli(scheduledAt).atZone(zone)
    return Alarm(ID, t.hour, t.minute, "", emptyList(), null, true, Long.MAX_VALUE)
  }
}
