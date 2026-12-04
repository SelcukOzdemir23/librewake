package app.librewake.alarmcore

import android.app.AlarmManager
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat

/** What ringing depends on (data-model.md PermissionStatus) and where to fix each. */
object Permissions {
  const val NOTIFICATIONS = "notifications"
  const val EXACT_ALARMS = "exactAlarms"
  const val FULL_SCREEN = "fullScreen"
  const val OVERLAY = "overlay"

  fun status(context: Context): Map<String, Map<String, Boolean>> {
    fun entry(granted: Boolean) = mapOf("granted" to granted)
    return mapOf(
      // Covers both the API 33+ runtime permission and the user switching notifications off.
      NOTIFICATIONS to entry(NotificationManagerCompat.from(context).areNotificationsEnabled()),
      EXACT_ALARMS to entry(canScheduleExact(context)),
      FULL_SCREEN to entry(canUseFullScreen(context)),
      OVERLAY to entry(Settings.canDrawOverlays(context)),
    )
  }

  private fun canScheduleExact(context: Context): Boolean =
    // USE_EXACT_ALARM is granted at install on 33+; only 31-32 can lack it.
    if (Build.VERSION.SDK_INT in Build.VERSION_CODES.S..Build.VERSION_CODES.S_V2) {
      context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()
    } else {
      true
    }

  private fun canUseFullScreen(context: Context): Boolean =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      context.getSystemService(NotificationManager::class.java).canUseFullScreenIntent()
    } else {
      true
    }

  /** The system screen where the user can grant [key]. */
  fun settingsIntent(context: Context, key: String): Intent {
    val pkg = Uri.parse("package:${context.packageName}")
    val intent =
      when (key) {
        NOTIFICATIONS ->
          Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
        EXACT_ALARMS ->
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, pkg)
          } else {
            appDetails(pkg)
          }
        FULL_SCREEN ->
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkg)
          } else {
            appDetails(pkg)
          }
        OVERLAY -> Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, pkg)
        else -> throw IllegalArgumentException("unknown permission key $key")
      }
    return intent
  }

  private fun appDetails(pkg: Uri) = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)
}
