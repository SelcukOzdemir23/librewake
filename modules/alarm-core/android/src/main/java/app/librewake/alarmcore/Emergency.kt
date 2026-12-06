package app.librewake.alarmcore

import java.security.MessageDigest
import java.security.SecureRandom
import java.time.LocalDate
import java.util.Base64
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec
import org.json.JSONObject

/** 005 data-model.md EmergencyPin: never the PIN itself, only a salted slow hash. */
data class EmergencyPin(val hash: String, val salt: String, val iterations: Int) {
  fun toJson(): JSONObject =
    JSONObject().put("hash", hash).put("salt", salt).put("iterations", iterations)

  companion object {
    fun fromJson(o: JSONObject) =
      EmergencyPin(o.getString("hash"), o.getString("salt"), o.getInt("iterations"))
  }
}

/** 005 data-model.md EmergencyUse. */
data class EmergencyUse(
  val lastUsedDay: String? = null,
  val wrongInRow: Int = 0,
  val pausedUntil: Long? = null,
) {
  fun toJson(): JSONObject =
    JSONObject()
      .put("lastUsedDay", lastUsedDay ?: JSONObject.NULL)
      .put("wrongInRow", wrongInRow)
      .put("pausedUntil", pausedUntil ?: JSONObject.NULL)

  companion object {
    fun fromJson(o: JSONObject) =
      EmergencyUse(
        lastUsedDay = if (o.isNull("lastUsedDay")) null else o.getString("lastUsedDay"),
        wrongInRow = o.optInt("wrongInRow", 0),
        pausedUntil = if (o.isNull("pausedUntil")) null else o.getLong("pausedUntil"),
      )
  }
}

/** PBKDF2-HMAC-SHA256 (005 research R1). */
object PinHash {
  const val ITERATIONS = 120_000
  private const val KEY_BITS = 256
  private const val SALT_BYTES = 16
  private val PIN_FORM = Regex("^[0-9]{4}$")

  fun isValid(pin: String): Boolean = PIN_FORM.matches(pin)

  fun create(pin: String, random: SecureRandom = SecureRandom()): EmergencyPin {
    require(isValid(pin))
    val salt = ByteArray(SALT_BYTES).also { random.nextBytes(it) }
    return EmergencyPin(encode(derive(pin, salt, ITERATIONS)), encode(salt), ITERATIONS)
  }

  fun verify(pin: String, stored: EmergencyPin): Boolean {
    if (!isValid(pin)) return false
    val actual = derive(pin, decode(stored.salt), stored.iterations)
    return MessageDigest.isEqual(actual, decode(stored.hash))
  }

  private fun derive(pin: String, salt: ByteArray, iterations: Int): ByteArray {
    val spec = PBEKeySpec(pin.toCharArray(), salt, iterations, KEY_BITS)
    try {
      return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
    } finally {
      spec.clearPassword()
    }
  }

  private fun encode(bytes: ByteArray) = Base64.getEncoder().encodeToString(bytes)

  private fun decode(text: String) = Base64.getDecoder().decode(text)
}

enum class EmergencyAvailability { AVAILABLE, USED_TODAY, NO_PIN, PAUSED }

/** Pure rules of the emergency stop (005 FR-008, FR-009). */
object EmergencyLogic {
  const val MAX_WRONG = 5
  const val PAUSE_MS = 30_000L

  fun availability(hasPin: Boolean, use: EmergencyUse, today: LocalDate, now: Long): EmergencyAvailability =
    when {
      !hasPin -> EmergencyAvailability.NO_PIN
      use.lastUsedDay == today.toString() -> EmergencyAvailability.USED_TODAY
      use.pausedUntil != null && now < use.pausedUntil -> EmergencyAvailability.PAUSED
      else -> EmergencyAvailability.AVAILABLE
    }

  /** Whether the ring may still be ended by the PIN today (pauses are temporary). */
  fun usableToday(hasPin: Boolean, use: EmergencyUse, today: LocalDate): Boolean =
    hasPin && use.lastUsedDay != today.toString()

  fun onWrong(use: EmergencyUse, now: Long): EmergencyUse {
    val wrong = use.wrongInRow + 1
    return if (wrong >= MAX_WRONG) use.copy(wrongInRow = 0, pausedUntil = now + PAUSE_MS)
    else use.copy(wrongInRow = wrong)
  }

  fun onUsed(today: LocalDate): EmergencyUse = EmergencyUse(lastUsedDay = today.toString())
}
