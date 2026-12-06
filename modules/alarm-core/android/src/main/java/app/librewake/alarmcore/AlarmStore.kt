package app.librewake.alarmcore

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

/**
 * Single source of truth for alarms and occurrences (research R2).
 *
 * Lives in device-protected storage so it can be read before the first unlock after a reboot
 * (Direct Boot). Writes use commit() so a failure is reported instead of silently lost.
 */
class AlarmStore(context: Context) {
  private val prefs: SharedPreferences =
    context.createDeviceProtectedStorageContext().getSharedPreferences(FILE, Context.MODE_PRIVATE)

  fun alarms(): List<Alarm> {
    val raw = prefs.getString(KEY_ALARMS, null) ?: return emptyList()
    val array = JSONArray(raw)
    return (0 until array.length()).map { Alarm.fromJson(array.getJSONObject(it)) }
  }

  fun occurrences(): Map<String, Occurrence> {
    val raw = prefs.getString(KEY_OCCURRENCES, null) ?: return emptyMap()
    val array = JSONArray(raw)
    return (0 until array.length())
      .map { Occurrence.fromJson(array.getJSONObject(it)) }
      .associateBy { it.alarmId }
  }

  /** Last time a schedule was computed; used to find alarms that passed while the phone was off. */
  fun lastComputedAt(): Long = prefs.getLong(KEY_COMPUTED_AT, 0L)

  fun pendingTrigger(): Trigger? = readTrigger(KEY_TRIGGER)

  private fun readTrigger(key: String): Trigger? {
    val raw = prefs.getString(key, null) ?: return null
    val o = JSONObject(raw)
    val ids = o.getJSONArray("alarmIds")
    return Trigger(
      at = o.getLong("at"),
      alarmIds = (0 until ids.length()).map { ids.getString(it) },
      isSnooze = o.getBoolean("isSnooze"),
    )
  }

  // --- 002 records (data-model.md) ---

  fun testAlarm(): TestAlarm =
    prefs.getString(KEY_TEST, null)?.let { TestAlarm.fromJson(JSONObject(it)) } ?: TestAlarm()

  fun saveTestAlarm(test: TestAlarm) = commitString(KEY_TEST, test.toJson().toString())

  fun bootEvidence(): BootEvidence =
    prefs.getString(KEY_BOOT, null)?.let {
      val o = JSONObject(it)
      BootEvidence(o.getInt("first"), o.getInt("receiver"), o.getInt("checked"))
    } ?: BootEvidence.NONE

  fun saveBootEvidence(e: BootEvidence) =
    commitString(
      KEY_BOOT,
      JSONObject()
        .put("first", e.firstSeenBootCount)
        .put("receiver", e.receiverBootCount)
        .put("checked", e.lastCheckedBootCount)
        .toString(),
    )

  /** ManufacturerConfirmation: family, autostartConfirmed, confirmedAt. */
  fun manufacturerConfirmation(): JSONObject? = prefs.getString(KEY_MAKER, null)?.let { JSONObject(it) }

  fun saveManufacturerConfirmation(family: String, confirmed: Boolean, at: Long) =
    commitString(
      KEY_MAKER,
      JSONObject().put("family", family).put("autostartConfirmed", confirmed).put("confirmedAt", at).toString(),
    )

  /** 004 AwakeCheck; null when no check is pending, showing or re-ringing. */
  fun awakeCheck(): AwakeCheck? =
    prefs.getString(KEY_CHECK, null)?.let { AwakeCheck.fromJson(JSONObject(it)) }

  fun saveAwakeCheck(check: AwakeCheck?) {
    val editor = prefs.edit()
    if (check == null) editor.remove(KEY_CHECK) else editor.putString(KEY_CHECK, check.toJson().toString())
    if (!editor.commit()) throw AlarmCoreException(ErrorCode.STORAGE_FAILED, "could not persist $KEY_CHECK")
  }

  /** 005: the emergency PIN hash and its daily use. */
  fun emergencyPin(): EmergencyPin? =
    prefs.getString(KEY_PIN, null)?.let { EmergencyPin.fromJson(JSONObject(it)) }

  fun saveEmergencyPin(pin: EmergencyPin) = commitString(KEY_PIN, pin.toJson().toString())

  fun emergencyUse(): EmergencyUse =
    prefs.getString(KEY_EMERGENCY_USE, null)?.let { EmergencyUse.fromJson(JSONObject(it)) } ?: EmergencyUse()

  fun saveEmergencyUse(use: EmergencyUse) = commitString(KEY_EMERGENCY_USE, use.toJson().toString())

  /** 007: wake-up history (90 days). */
  fun history(): List<WakeRecord> = HistoryLogic.fromJson(prefs.getString(KEY_HISTORY, null))

  fun saveHistory(list: List<WakeRecord>) = commitString(KEY_HISTORY, HistoryLogic.toJson(list))

  /** 006: the user's own sounds. */
  fun ownSounds(): List<OwnSound> = Sounds.libraryFromJson(prefs.getString(KEY_SOUNDS, null))

  fun saveOwnSounds(list: List<OwnSound>) = commitString(KEY_SOUNDS, Sounds.libraryToJson(list))

  /** OnboardingProgress, stored as the JSON object JS sends. */
  fun onboarding(): JSONObject? = prefs.getString(KEY_ONBOARDING, null)?.let { JSONObject(it) }

  fun saveOnboarding(progress: JSONObject) = commitString(KEY_ONBOARDING, progress.toString())

  private fun commitString(key: String, value: String) {
    if (!prefs.edit().putString(key, value).commit()) {
      throw AlarmCoreException(ErrorCode.STORAGE_FAILED, "could not persist $key")
    }
  }

  /** A late ring requested after boot, delivered through the normal alarm path (R8). */
  fun lateRing(): Trigger? = readTrigger(KEY_LATE)

  /** Writes everything in one commit. Throws STORAGE_FAILED and leaves the old state. */
  fun write(
    alarms: List<Alarm>? = null,
    occurrences: Map<String, Occurrence>? = null,
    trigger: Trigger? = null,
    clearTrigger: Boolean = false,
    computedAt: Long? = null,
    lateRing: Trigger? = null,
    clearLateRing: Boolean = false,
  ) {
    val editor = prefs.edit()
    if (lateRing != null) {
      editor.putString(KEY_LATE, triggerJson(lateRing))
    } else if (clearLateRing) {
      editor.remove(KEY_LATE)
    }
    alarms?.let { list ->
      editor.putString(KEY_ALARMS, JSONArray(list.map { it.toJson() }).toString())
    }
    occurrences?.let { map ->
      editor.putString(KEY_OCCURRENCES, JSONArray(map.values.map { it.toJson() }).toString())
    }
    if (trigger != null) {
      editor.putString(KEY_TRIGGER, triggerJson(trigger))
    } else if (clearTrigger) {
      editor.remove(KEY_TRIGGER)
    }
    computedAt?.let { editor.putLong(KEY_COMPUTED_AT, it) }
    if (!editor.commit()) {
      throw AlarmCoreException(ErrorCode.STORAGE_FAILED, "could not persist alarm state")
    }
  }

  private fun triggerJson(t: Trigger): String =
    JSONObject()
      .put("at", t.at)
      .put("alarmIds", JSONArray(t.alarmIds))
      .put("isSnooze", t.isSnooze)
      .toString()

  companion object {
    private const val KEY_CHECK = "awake_check_v1"
    private const val KEY_PIN = "emergency_pin_v1"
    private const val KEY_SOUNDS = "own_sounds_v1"
    private const val KEY_HISTORY = "history_v1"
    private const val KEY_EMERGENCY_USE = "emergency_use_v1"
    private const val KEY_LATE = "late_ring_v1"
    private const val KEY_TEST = "test_alarm_v1"
    private const val KEY_BOOT = "boot_evidence_v1"
    private const val KEY_MAKER = "manufacturer_v1"
    private const val KEY_ONBOARDING = "onboarding_v1"
    private const val FILE = "librewake_alarm_core"
    private const val KEY_ALARMS = "alarms_v1"
    private const val KEY_OCCURRENCES = "occurrences_v1"
    private const val KEY_TRIGGER = "trigger_v1"
    private const val KEY_COMPUTED_AT = "computed_at_v1"
  }
}
