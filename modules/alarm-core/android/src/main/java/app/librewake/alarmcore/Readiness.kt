package app.librewake.alarmcore

import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import kotlin.math.ceil

/**
 * Raw readiness facts (002 contracts ReadinessFacts). Which one to show is decided in TS
 * (src/features/readiness/evaluate.ts); this only reports what the platform says.
 */
object Readiness {
  fun currentBootCount(context: Context): Int =
    Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, -1)

  fun profile(): ManufacturerProfile? = Manufacturers.match(Build.MANUFACTURER, Build.BRAND)

  fun facts(context: Context, store: AlarmStore): Map<String, Any?> {
    val perms = Permissions.status(context)
    fun granted(key: String) = perms.getValue(key).getValue("granted")
    val sdk = Build.VERSION.SDK_INT
    val power = context.getSystemService(PowerManager::class.java)
    val audio = context.getSystemService(AudioManager::class.java)
    val profile = profile()
    val evidence = store.bootEvidence()
    val confirmation = store.manufacturerConfirmation()
    val autostartState =
      when {
        evidence.firstSeenBootCount >= 0 && evidence.autostartFailed(currentBootCount(context)) -> "failed"
        evidence.receivedAnyBoot -> "ok"
        confirmation?.optBoolean("autostartConfirmed") == true -> "confirmed"
        else -> "unknown"
      }
    val test = store.testAlarm()
    return mapOf(
      "notifications" to mapOf("applies" to true, "granted" to granted(Permissions.NOTIFICATIONS)),
      "exactAlarms" to
        mapOf(
          "applies" to (sdk in Build.VERSION_CODES.S..Build.VERSION_CODES.S_V2),
          "granted" to granted(Permissions.EXACT_ALARMS),
        ),
      "fullScreen" to
        mapOf(
          "applies" to (sdk >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE),
          "granted" to granted(Permissions.FULL_SCREEN),
        ),
      "battery" to
        mapOf("applies" to true, "granted" to power.isIgnoringBatteryOptimizations(context.packageName)),
      "overlay" to mapOf("applies" to true, "granted" to granted(Permissions.OVERLAY)),
      "autostart" to
        mapOf(
          "applies" to (profile != null),
          "family" to profile?.family,
          "state" to autostartState,
        ),
      "volume" to
        mapOf(
          "level" to audio.getStreamVolume(AudioManager.STREAM_ALARM),
          "max" to audio.getStreamMaxVolume(AudioManager.STREAM_ALARM),
        ),
      "test" to mapOf("lastSuccessAt" to test.lastSuccessAt?.toDouble(), "state" to test.state.name.lowercase()),
    )
  }

  /** Opens the place that fixes [key]; returns 'screen', 'fallback' or 'none'. */
  fun open(context: Context, key: String, start: (Intent) -> Unit): String {
    val pkgUri = Uri.parse("package:${context.packageName}")
    fun tryStart(intent: Intent): Boolean =
      if (intent.resolveActivity(context.packageManager) != null) {
        start(intent)
        true
      } else {
        false
      }
    return when (key) {
      Permissions.NOTIFICATIONS,
      Permissions.EXACT_ALARMS,
      Permissions.FULL_SCREEN,
      Permissions.OVERLAY ->
        if (tryStart(Permissions.settingsIntent(context, key))) "screen"
        else if (tryStart(Manufacturers.appDetails(context))) "fallback" else "none"
      "battery" -> {
        @Suppress("BatteryLife")
        val request = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, pkgUri)
        if (tryStart(request)) "screen"
        else if (tryStart(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))) "fallback"
        else "none"
      }
      "autostart" -> {
        val screen = profile()?.let { Manufacturers.firstResolvable(context, it.autostart) }
        if (screen != null) {
          start(screen)
          "screen"
        } else if (tryStart(Manufacturers.appDetails(context))) "fallback" else "none"
      }
      "volume" -> if (tryStart(Intent(Settings.ACTION_SOUND_SETTINGS))) "screen" else "none"
      else -> throw IllegalArgumentException("unknown readiness key $key")
    }
  }

  /** Raises the alarm stream to 70% of max, with the system volume UI (FR-019). */
  fun raiseAlarmVolume(context: Context): Pair<Int, Int> {
    val audio = context.getSystemService(AudioManager::class.java)
    val max = audio.getStreamMaxVolume(AudioManager.STREAM_ALARM)
    val target = ceil(max * 0.7).toInt().coerceAtMost(max)
    try {
      audio.setStreamVolume(AudioManager.STREAM_ALARM, target, AudioManager.FLAG_SHOW_UI)
    } catch (e: SecurityException) {
      throw AlarmCoreException(ErrorCode.VOLUME_FAILED, "alarm volume change not allowed", e)
    }
    return audio.getStreamVolume(AudioManager.STREAM_ALARM) to max
  }
}
