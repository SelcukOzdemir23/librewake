package app.librewake.alarmcore

import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Code reaches JS as `error.code` (contracts/alarm-core-module.md). */
private class BridgeException(code: ErrorCode, message: String?, cause: Throwable?) :
  CodedException(code.name, message ?: code.name, cause)

class AlarmCoreModule : Module() {
  private val context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val engine by lazy { AlarmEngine(context) }

  /** Maps core errors to coded bridge errors; anything else is a bug and propagates as-is. */
  private inline fun <T> bridged(block: () -> T): T =
    try {
      block()
    } catch (e: AlarmCoreException) {
      throw BridgeException(e.code, e.message, e)
    }

  override fun definition() = ModuleDefinition {
    Name("AlarmCore")

    Events("onAlarmsChanged", "onRingStateChanged")

    OnStartObserving {
      AlarmEvents.onAlarmsChanged = { sendEvent("onAlarmsChanged", emptyMap<String, Any?>()) }
      AlarmEvents.onRingStateChanged = { state ->
        sendEvent("onRingStateChanged", mapOf("ringState" to state))
      }
    }

    OnStopObserving {
      AlarmEvents.onAlarmsChanged = null
      AlarmEvents.onRingStateChanged = null
    }

    AsyncFunction("getAlarms") { bridged { engine.alarms().map { it.toMap() } } }

    AsyncFunction("saveAlarm") { alarm: Map<String, Any?> ->
      bridged {
        val (saved, next) = engine.save(Alarm.fromMap(alarm))
        mapOf("alarm" to saved.toMap(), "nextTriggerAt" to next?.toDouble())
      }
    }

    AsyncFunction("setEnabled") { id: String, enabled: Boolean ->
      bridged { mapOf("nextTriggerAt" to engine.setEnabled(id, enabled)?.toDouble()) }
    }

    AsyncFunction("deleteAlarm") { id: String -> bridged { engine.delete(id) } }

    AsyncFunction("getRingState") { bridged { engine.ringState()?.toMap() } }

    AsyncFunction("getPermissions") { Permissions.status(context) }

    AsyncFunction("openPermissionSettings") { key: String ->
      val intent = Permissions.settingsIntent(context, key)
      val activity = appContext.currentActivity
      if (activity != null) {
        activity.startActivity(intent)
      } else {
        context.startActivity(intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK))
      }
    }

    AsyncFunction("stopRinging") {
      bridged {
        engine.stop()
        RingService.stop(context)
        Notifications.clearSnoozed(context)
        RingUi.closeAll()
      }
    }

    AsyncFunction("snooze") {
      bridged {
        val until = engine.snooze()
        RingService.stop(context)
        Notifications.showSnoozed(context, until)
        RingUi.closeAll()
        mapOf("snoozeUntil" to until.toDouble())
      }
    }
  }
}
