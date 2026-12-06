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

    Events("onAlarmsChanged", "onRingStateChanged", "onReadinessChanged")

    // Some OEMs (MIUI with autostart off) block boot broadcasts entirely. Whenever the app
    // starts, re-establish the schedule ourselves, with the same late/missed rules as boot.
    OnCreate {
      try {
        engine.store.saveBootEvidence(
          BootEvidence.onAppStart(engine.store.bootEvidence(), Readiness.currentBootCount(context))
        )
        val decision = engine.onSystemEvent()
        decision.missed.forEach { Notifications.showMissed(context, it) }
      } catch (e: AlarmCoreException) {
        android.util.Log.w(AlarmEngine.TAG, "startup reschedule failed: ${e.code}")
      } catch (e: Exceptions.ReactContextLost) {
        // No context yet; the next call into the module schedules on demand.
      }
    }

    OnStartObserving {
      AlarmEvents.onAlarmsChanged = { sendEvent("onAlarmsChanged", emptyMap<String, Any?>()) }
      AlarmEvents.onRingStateChanged = { state ->
        sendEvent("onRingStateChanged", mapOf("ringState" to state))
      }
      AlarmEvents.onReadinessChanged = { sendEvent("onReadinessChanged", emptyMap<String, Any?>()) }
    }

    OnStopObserving {
      AlarmEvents.onAlarmsChanged = null
      AlarmEvents.onRingStateChanged = null
      AlarmEvents.onReadinessChanged = null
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

    // --- 002 readiness, onboarding, test alarm (contracts/alarm-core-additions.md) ---

    AsyncFunction("getReadiness") { Readiness.facts(context, engine.store) }

    AsyncFunction("openReadinessFix") { key: String ->
      val activity = appContext.currentActivity
      val opened =
        Readiness.open(context, key) { intent ->
          if (activity != null) activity.startActivity(intent)
          else context.startActivity(intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK))
        }
      mapOf("opened" to opened)
    }

    AsyncFunction("raiseAlarmVolume") {
      bridged {
        val (level, max) = Readiness.raiseAlarmVolume(context)
        AlarmEvents.onReadinessChanged?.invoke()
        mapOf("level" to level, "max" to max)
      }
    }

    AsyncFunction("confirmAutostart") { on: Boolean ->
      bridged {
        engine.store.saveManufacturerConfirmation(
          Readiness.profile()?.family ?: "unknown",
          on,
          System.currentTimeMillis(),
        )
        AlarmEvents.onReadinessChanged?.invoke()
      }
    }

    AsyncFunction("getOnboarding") { engine.store.onboarding()?.let { jsonToMap(it) } }

    AsyncFunction("saveOnboarding") { progress: Map<String, Any?> ->
      bridged { engine.store.saveOnboarding(org.json.JSONObject(progress)) }
    }

    AsyncFunction("scheduleTest") { bridged { mapOf("at" to engine.scheduleTest().toDouble()) } }

    AsyncFunction("cancelTest") { bridged { engine.cancelTest() } }

    AsyncFunction("getTest") { engine.store.testAlarm().toMap() }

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
        engine.checkStopAllowed()
        engine.stopFromUser()
        RingService.stop(context)
        Notifications.clearSnoozed(context)
        RingUi.closeAll()
      }
    }

    // --- 003 missions (contracts/alarm-core-missions.md) ---

    AsyncFunction("getMissionSupport") { MissionSensors.support(context) }

    AsyncFunction("completeMission") {
      bridged {
        engine.completeMission()
        RingService.stop(context)
        Notifications.clearSnoozed(context)
        RingUi.closeAll()
      }
    }

    // --- 007 history ---

    AsyncFunction("getHistory") { engine.history().map { it.toMap() } }

    AsyncFunction("clearHistory") { bridged { engine.clearHistory() } }

    // --- 006 sounds ---

    AsyncFunction("listOwnSounds") { engine.ownSounds().map { it.toMap() } }

    AsyncFunction("importSound") { uri: String, name: String ->
      bridged {
        val sound = SoundPlayback.import(context, uri, name, engine.ownSounds())
        try {
          engine.addOwnSound(sound)
        } catch (e: AlarmCoreException) {
          SoundPlayback.deleteFile(sound)
          throw e
        }
        sound.toMap()
      }
    }

    AsyncFunction("removeSound") { id: String ->
      bridged { engine.removeSound(id)?.let { SoundPlayback.deleteFile(it) } }
      Unit
    }

    AsyncFunction("previewSound") { sound: String ->
      SoundPreview.play(context, sound, engine.ownSounds())
    }

    AsyncFunction("stopPreview") { SoundPreview.stop() }

    // --- 005 emergency PIN (contracts/alarm-core-pin.md) ---

    AsyncFunction("hasEmergencyPin") { engine.hasPin() }

    AsyncFunction("setEmergencyPin") { pin: String -> bridged { engine.setPin(pin) } }

    AsyncFunction("emergencyStop") { pin: String ->
      bridged {
        val (result, pausedUntil) = engine.emergencyStop(pin)
        if (result == "stopped") {
          RingService.stop(context)
          Notifications.clearSnoozed(context)
          RingUi.closeAll()
        }
        mapOf("result" to result, "pausedUntil" to pausedUntil?.toDouble())
      }
    }

    AsyncFunction("startMathFallback") { bridged { engine.startMathFallback() } }

    AsyncFunction("reportMissionActivity") {
      MissionRuntime.session?.onActivity(System.currentTimeMillis())
      MissionRuntime.onActivity?.invoke()
      Unit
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

/** Converts stored JSON back to plain maps and lists for the JS bridge. */
private fun jsonToMap(o: org.json.JSONObject): Map<String, Any?> =
  o.keys().asSequence().associateWith { key -> jsonValue(o.get(key)) }

private fun jsonValue(v: Any?): Any? =
  when (v) {
    org.json.JSONObject.NULL -> null
    is org.json.JSONObject -> jsonToMap(v)
    is org.json.JSONArray -> (0 until v.length()).map { jsonValue(v.get(it)) }
    else -> v
  }
