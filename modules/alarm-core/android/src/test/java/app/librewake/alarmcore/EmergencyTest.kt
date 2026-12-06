package app.librewake.alarmcore

import java.time.LocalDate
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** 005 data-model.md EmergencyPin, EmergencyUse. */
class EmergencyTest {
  private val today = LocalDate.of(2027, 1, 4)
  private val now = 1_800_000_000_000L

  @Test
  fun onlyFourDigitsAreAPin() {
    assertTrue(PinHash.isValid("0427"))
    assertFalse(PinHash.isValid("123"))
    assertFalse(PinHash.isValid("12345"))
    assertFalse(PinHash.isValid("12a4"))
  }

  @Test
  fun theHashVerifiesTheRightPinOnlyAndNeverStoresIt() {
    val stored = PinHash.create("0427")
    assertTrue(PinHash.verify("0427", stored))
    assertFalse(PinHash.verify("0428", stored))
    assertFalse(stored.toJson().toString().contains("0427"))
    assertEquals(PinHash.ITERATIONS, stored.iterations)
  }

  @Test
  fun samePinGetsADifferentSaltAndHash() {
    val a = PinHash.create("1111")
    val b = PinHash.create("1111")
    assertNotEquals(a.salt, b.salt)
    assertNotEquals(a.hash, b.hash)
    assertEquals(a, EmergencyPin.fromJson(JSONObject(a.toJson().toString())))
  }

  @Test
  fun onceEachCalendarDay() {
    val fresh = EmergencyUse()
    assertEquals(EmergencyAvailability.AVAILABLE, EmergencyLogic.availability(true, fresh, today, now))
    val used = EmergencyLogic.onUsed(today)
    assertEquals(EmergencyAvailability.USED_TODAY, EmergencyLogic.availability(true, used, today, now))
    assertFalse(EmergencyLogic.usableToday(true, used, today))
    val tomorrow = today.plusDays(1)
    assertEquals(EmergencyAvailability.AVAILABLE, EmergencyLogic.availability(true, used, tomorrow, now))
  }

  @Test
  fun noPinComesFirst() {
    assertEquals(EmergencyAvailability.NO_PIN, EmergencyLogic.availability(false, EmergencyUse(), today, now))
    assertFalse(EmergencyLogic.usableToday(false, EmergencyUse(), today))
  }

  @Test
  fun fiveWrongTriesPauseThirtySeconds() {
    var use = EmergencyUse()
    repeat(4) { use = EmergencyLogic.onWrong(use, now) }
    assertEquals(4, use.wrongInRow)
    assertEquals(EmergencyAvailability.AVAILABLE, EmergencyLogic.availability(true, use, today, now))
    use = EmergencyLogic.onWrong(use, now)
    assertEquals(EmergencyAvailability.PAUSED, EmergencyLogic.availability(true, use, today, now + 29_999))
    assertEquals(EmergencyAvailability.AVAILABLE, EmergencyLogic.availability(true, use, today, now + 30_000))
    assertTrue(EmergencyLogic.usableToday(true, use, today))
    assertEquals(use, EmergencyUse.fromJson(JSONObject(use.toJson().toString())))
  }
}
