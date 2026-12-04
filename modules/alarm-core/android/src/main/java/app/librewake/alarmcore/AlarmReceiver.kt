package app.librewake.alarmcore

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Receives the setAlarmClock trigger and starts the ring. Starting a foreground service
 * from an exact-alarm broadcast is exempt from background-start limits (research R5).
 */
class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ACTION_TRIGGER) return
    val state = AlarmEngine(context).onTrigger() ?: return
    if (state.state == OccurrenceState.RINGING) RingService.start(context)
  }

  companion object {
    const val ACTION_TRIGGER = "app.librewake.alarmcore.TRIGGER"
  }
}
