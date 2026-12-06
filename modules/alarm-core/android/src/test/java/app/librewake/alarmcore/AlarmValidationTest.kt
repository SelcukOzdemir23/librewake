package app.librewake.alarmcore

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.fail
import org.junit.Test

/** data-model.md Alarm field constraints. */
class AlarmValidationTest {
  private val base =
    Alarm(
      id = "a1",
      hour = 7,
      minute = 0,
      label = "",
      repeatDays = emptyList(),
      snoozeMinutes = 5,
      enabled = true,
      createdAt = 1_700_000_000_000,
    )

  private fun expectCode(code: ErrorCode, block: () -> Unit) {
    try {
      block()
      fail("expected $code")
    } catch (e: AlarmCoreException) {
      assertEquals(code, e.code)
    }
  }

  @Test
  fun acceptsValidAlarmAndNormalizes() {
    val v = Alarm.validated(base.copy(label = "  Gym  ", repeatDays = listOf(5, 1, 3)))
    assertEquals("Gym", v.label)
    assertEquals(listOf(1, 3, 5), v.repeatDays)
  }

  @Test
  fun labelLimitIsFortyAfterTrim() {
    Alarm.validated(base.copy(label = "x".repeat(40) + "   "))
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(label = "x".repeat(41))) }
  }

  @Test
  fun rejectsOutOfRangeTime() {
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(hour = 24)) }
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(minute = 60)) }
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(hour = -1)) }
  }

  @Test
  fun repeatDaysMustBeUniqueIsoWeekdays() {
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(repeatDays = listOf(0))) }
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(repeatDays = listOf(8))) }
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(repeatDays = listOf(1, 1))) }
  }

  @Test
  fun snoozeIsNullOrOneToTen() {
    Alarm.validated(base.copy(snoozeMinutes = null))
    Alarm.validated(base.copy(snoozeMinutes = 1))
    Alarm.validated(base.copy(snoozeMinutes = 10))
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(snoozeMinutes = 0)) }
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(snoozeMinutes = 11)) }
  }

  @Test
  fun idMustNotBeBlank() {
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(id = " ")) }
  }

  @Test
  fun limitIsFiftyAlarmsButEditsStillWork() {
    val fifty = (1..50).map { base.copy(id = "a$it") }
    expectCode(ErrorCode.LIMIT_REACHED) { Alarm.upsert(fifty, base.copy(id = "new")) }
    val edited = Alarm.upsert(fifty, base.copy(id = "a3", hour = 9))
    assertEquals(9, edited.first { it.id == "a3" }.hour)
  }

  @Test
  fun createdAtNeverChangesOnEdit() {
    val list = Alarm.upsert(emptyList(), base)
    val edited = Alarm.upsert(list, base.copy(minute = 30, createdAt = 42))
    assertEquals(base.createdAt, edited.single().createdAt)
  }

  @Test
  fun jsonRoundTripKeepsNullSnooze() {
    val a = base.copy(snoozeMinutes = null, repeatDays = listOf(6, 7))
    val back = Alarm.fromJson(JSONObject(a.toJson().toString()))
    assertNull(back.snoozeMinutes)
    assertEquals(a, back)
  }

  @Test
  fun missionSurvivesJsonRoundTrip() {
    val a = base.copy(mission = Mission.Step(45))
    assertEquals(a, Alarm.fromJson(JSONObject(a.toJson().toString())))
  }

  @Test
  fun recordsSavedBefore003LoadWithNoMission() {
    val old = base.toJson().apply { remove("mission") }
    assertEquals(Mission.None, Alarm.fromJson(old).mission)
  }

  @Test
  fun invalidMissionRejectsTheAlarm() {
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(mission = Mission.Step(7))) }
  }

  @Test
  fun awakeCheckIsOffOrOneToTenMinutes() {
    assertNull(Alarm.validated(base).awakeCheckMinutes)
    assertEquals(10, Alarm.validated(base.copy(awakeCheckMinutes = 10)).awakeCheckMinutes)
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(awakeCheckMinutes = 0)) }
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(awakeCheckMinutes = 11)) }
    val a = base.copy(awakeCheckMinutes = 3)
    assertEquals(a, Alarm.fromJson(JSONObject(a.toJson().toString())))
  }

  @Test
  fun soundAndVibrationDefaultAndRoundTrip() {
    assertEquals(Sounds.CLASSIC, base.sound)
    assertEquals(true, base.vibrate)
    val old = base.toJson().apply { remove("sound"); remove("vibrate") }
    assertEquals(base, Alarm.fromJson(old))
    val a = base.copy(sound = "own:abc", vibrate = false)
    assertEquals(a, Alarm.fromJson(JSONObject(a.toJson().toString())))
    expectCode(ErrorCode.INVALID_ALARM) { Alarm.validated(base.copy(sound = "siren")) }
  }

  @Test
  fun sortsByTimeThenCreation() {
    val list =
      listOf(
        base.copy(id = "late", hour = 9),
        base.copy(id = "b", createdAt = 2),
        base.copy(id = "a", createdAt = 1),
      )
    assertEquals(listOf("a", "b", "late"), Alarm.sorted(list).map { it.id })
  }
}
