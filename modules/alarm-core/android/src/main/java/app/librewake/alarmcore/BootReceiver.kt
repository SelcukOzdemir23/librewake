package app.librewake.alarmcore

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Re-establishes alarms without the app being opened (FR-015) after: locked boot (Direct
 * Boot), boot, app update, manual time change, and time zone change.
 */
class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action !in HANDLED) return
    val engine = AlarmEngine(context)
    // Evidence that boot broadcasts reach us (002 FR-011). Only real boots count.
    if (intent.action == Intent.ACTION_LOCKED_BOOT_COMPLETED || intent.action == Intent.ACTION_BOOT_COMPLETED) {
      try {
        engine.store.saveBootEvidence(
          BootEvidence.onBootReceived(engine.store.bootEvidence(), Readiness.currentBootCount(context))
        )
      } catch (e: AlarmCoreException) {
        android.util.Log.w(AlarmEngine.TAG, "boot evidence not saved: ${e.code}")
      }
    }
    val decision = engine.onSystemEvent()
    if (decision.missed.isNotEmpty()) {
      Notifications.ensureChannels(context)
      decision.missed.forEach { Notifications.showMissed(context, it) }
    }
  }

  companion object {
    private val HANDLED =
      setOf(
        Intent.ACTION_LOCKED_BOOT_COMPLETED,
        Intent.ACTION_BOOT_COMPLETED,
        Intent.ACTION_MY_PACKAGE_REPLACED,
        Intent.ACTION_TIME_CHANGED,
        Intent.ACTION_TIMEZONE_CHANGED,
      )
  }
}
