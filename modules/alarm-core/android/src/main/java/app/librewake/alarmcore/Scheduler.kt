package app.librewake.alarmcore

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent

/**
 * Keeps exactly one system alarm: the earliest pending trigger (research R3).
 * Uses setAlarmClock, which is exempt from Doze and shows the system next-alarm indicator.
 */
class Scheduler(private val context: Context) {
  private val alarmManager = context.getSystemService(AlarmManager::class.java)

  fun schedule(trigger: Trigger?) {
    val operation = operationIntent()
    if (trigger == null) {
      alarmManager.cancel(operation)
      return
    }
    try {
      alarmManager.setAlarmClock(AlarmManager.AlarmClockInfo(trigger.at, showIntent()), operation)
    } catch (e: SecurityException) {
      throw AlarmCoreException(ErrorCode.SCHEDULE_FAILED, "exact alarms are not permitted", e)
    }
  }

  private fun operationIntent(): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      REQUEST_TRIGGER,
      Intent(context, AlarmReceiver::class.java).setAction(AlarmReceiver.ACTION_TRIGGER),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

  /** Opens the app when the user taps the system's next-alarm indicator. */
  private fun showIntent(): PendingIntent {
    val launch =
      context.packageManager.getLaunchIntentForPackage(context.packageName)
        ?: Intent(Intent.ACTION_MAIN).setPackage(context.packageName)
    return PendingIntent.getActivity(
      context,
      REQUEST_SHOW,
      launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  companion object {
    private const val REQUEST_TRIGGER = 1001
    private const val REQUEST_SHOW = 1002
  }
}
