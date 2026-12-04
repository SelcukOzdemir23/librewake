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
    private const val KEY_LATE = "late_ring_v1"
    private const val FILE = "librewake_alarm_core"
    private const val KEY_ALARMS = "alarms_v1"
    private const val KEY_OCCURRENCES = "occurrences_v1"
    private const val KEY_TRIGGER = "trigger_v1"
    private const val KEY_COMPUTED_AT = "computed_at_v1"
  }
}
