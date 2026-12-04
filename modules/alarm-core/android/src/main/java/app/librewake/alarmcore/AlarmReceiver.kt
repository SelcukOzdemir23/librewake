package app.librewake.alarmcore

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Receives the setAlarmClock trigger. The ring pipeline is wired in User Story 1 (T035). */
class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ACTION_TRIGGER) return
  }

  companion object {
    const val ACTION_TRIGGER = "app.librewake.alarmcore.TRIGGER"
  }
}
