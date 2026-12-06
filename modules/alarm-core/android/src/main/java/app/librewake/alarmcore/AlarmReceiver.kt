package app.librewake.alarmcore

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Settings

/**
 * Receives the setAlarmClock trigger and starts the ring. Starting a foreground service
 * from an exact-alarm broadcast is exempt from background-start limits (research R5).
 * 004: the same trigger may instead show the "Are you awake?" check.
 */
class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ACTION_TRIGGER) return
    val result = AlarmEngine(context).onTrigger()
    val ring = result.ring
    if (ring != null) {
      if (ring.state == OccurrenceState.RINGING) RingService.start(context)
      return
    }
    if (result.check != null) showCheck(context)
  }

  private fun showCheck(context: Context) {
    Notifications.showCheck(context)
    // Unlocked and in use: only with "display over other apps"; otherwise the heads-up
    // notification shows and opens the check (as for the ring, 001 research R5).
    if (Settings.canDrawOverlays(context)) {
      try {
        context.startActivity(Notifications.checkActivityIntent(context))
      } catch (e: RuntimeException) {
        // Background start refused; the full-screen notification still shows the check.
      }
    }
    val pending = goAsync()
    CheckChime.play(context) { pending.finish() }
  }

  companion object {
    const val ACTION_TRIGGER = "app.librewake.alarmcore.TRIGGER"
  }
}
