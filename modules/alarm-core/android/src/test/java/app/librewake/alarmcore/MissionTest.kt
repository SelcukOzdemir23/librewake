package app.librewake.alarmcore

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.fail
import org.junit.Test

/** 003 data-model.md Alarm.mission constraints. */
class MissionTest {
  private fun expectInvalid(block: () -> Unit) {
    try {
      block()
      fail("expected INVALID_ALARM")
    } catch (e: AlarmCoreException) {
      assertEquals(ErrorCode.INVALID_ALARM, e.code)
    }
  }

  @Test
  fun missingMissionLoadsAsNone() {
    assertEquals(Mission.None, Mission.fromJson(null))
    assertEquals(Mission.None, Mission.fromMap(null))
  }

  @Test
  fun defaultsApplyWhenSettingsAreMissing() {
    assertEquals(Mission.Math("medium", 3), Mission.fromMap(mapOf("type" to "math")))
    assertEquals(Mission.Step(30), Mission.fromMap(mapOf("type" to "step")))
  }

  @Test
  fun jsonRoundTripKeepsEveryType() {
    listOf(Mission.None, Mission.Light, Mission.Math("hard", 5), Mission.Step(100)).forEach {
      assertEquals(it, Mission.fromJson(JSONObject(it.toJson().toString())))
    }
  }

  @Test
  fun bridgeNumbersArriveAsDouble() {
    val m = Mission.fromMap(mapOf("type" to "math", "difficulty" to "easy", "count" to 2.0))
    assertEquals(Mission.Math("easy", 2), m)
  }

  @Test
  fun mathRangesAreEnforced() {
    expectInvalid { Mission.fromMap(mapOf("type" to "math", "difficulty" to "extreme")) }
    expectInvalid { Mission.fromMap(mapOf("type" to "math", "count" to 0.0)) }
    expectInvalid { Mission.fromMap(mapOf("type" to "math", "count" to 6.0)) }
  }

  @Test
  fun stepsAreTenToHundredInFives() {
    Mission.fromMap(mapOf("type" to "step", "steps" to 10.0))
    Mission.fromMap(mapOf("type" to "step", "steps" to 100.0))
    expectInvalid { Mission.fromMap(mapOf("type" to "step", "steps" to 5.0)) }
    expectInvalid { Mission.fromMap(mapOf("type" to "step", "steps" to 105.0)) }
    expectInvalid { Mission.fromMap(mapOf("type" to "step", "steps" to 33.0)) }
  }

  @Test
  fun unknownTypeIsRejected() {
    expectInvalid { Mission.fromMap(mapOf("type" to "photo")) }
  }
}
