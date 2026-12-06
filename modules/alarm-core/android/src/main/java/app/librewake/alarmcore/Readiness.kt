package app.librewake.alarmcore

import android.app.AppOpsManager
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

  /**
   * Manufacturer app ops (MIUI 10020/10021) through the hidden int-op check. Returns null
   * when the platform does not let us read them; the readiness item then does not apply.
   */
  private fun manufacturerOpsAllowed(context: Context, ops: List<Int>): Boolean? {
    if (ops.isEmpty()) return null
    return try {
      val appOps = context.getSystemService(AppOpsManager::class.java)
      val check =
        AppOpsManager::class.java.getMethod(
          "checkOpNoThrow",
          Int::class.javaPrimitiveType,
          Int::class.javaPrimitiveType,
          String::class.java,
        )
      ops.all { op ->
        (check.invoke(appOps, op, android.os.Process.myUid(), context.packageName) as Int) ==
          AppOpsManager.MODE_ALLOWED
      }
    } catch (e: ReflectiveOperationException) {
      null
    } catch (e: SecurityException) {
      null
    }
  }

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
    val lockScreen = profile?.let { manufacturerOpsAllowed(context, it.ringScreenOps) }
    // 003 FR-018: only when an enabled alarm uses the Step mission.
    val usesStep = store.alarms().any { it.enabled && it.mission is Mission.Step }
    val usesMission = store.alarms().any { it.enabled && !it.mission.isNone }
    return mapOf(
      // 005 FR-005: mission alarms need an emergency PIN.
      "emergencyPin" to
        mapOf("applies" to usesMission, "granted" to (store.emergencyPin() != null)),
      "activity" to
        mapOf(
          "applies" to (usesStep && sdk >= Build.VERSION_CODES.Q),
          "granted" to MissionSensors.activityGranted(context),
        ),
      "lockScreen" to
        mapOf(
          "applies" to (lockScreen != null && profile?.otherPermissions?.isNotEmpty() == true),
          "granted" to (lockScreen ?: true),
        ),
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
      "test" to
        mapOf(
          "lastSuccessAt" to test.lastSuccessAt?.toDouble(),
          "state" to test.state.name.lowercase(),
          "at" to test.at?.toDouble(),
        ),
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
      "lockScreen" -> {
        val screen = profile()?.let { Manufacturers.firstResolvable(context, it.otherPermissions) }
        if (screen != null) {
          start(screen)
          "screen"
        } else if (tryStart(Manufacturers.appDetails(context))) "fallback" else "none"
      }
      "volume" -> if (tryStart(Intent(Settings.ACTION_SOUND_SETTINGS))) "screen" else "none"
      // The runtime request happens in JS; this is the fallback after a permanent refusal.
      // Opened in JS (the PIN screen); nothing to open natively.
      "emergencyPin" -> "none"
      "activity" -> if (tryStart(Manufacturers.appDetails(context))) "fallback" else "none"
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
