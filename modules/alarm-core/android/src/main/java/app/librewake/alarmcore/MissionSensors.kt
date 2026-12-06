package app.librewake.alarmcore

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler

/**
 * Feeds the step counter or the light sensor into the live [MissionSession] (research R1,
 * R2). Runs inside the ring service, so steps count with the screen off. Readings are used
 * in memory only and never stored (FR-020).
 */
class MissionSensors(private val context: Context, private val handler: Handler) {
  private val manager = context.getSystemService(SensorManager::class.java)
  private var listener: SensorEventListener? = null

  /** Registers the sensor for [session]; marks it unavailable when missing or not permitted. */
  fun start(session: MissionSession, onProgress: () -> Unit) {
    stop()
    val type =
      when (session.mission) {
        is Mission.Step -> Sensor.TYPE_STEP_COUNTER
        Mission.Light -> Sensor.TYPE_LIGHT
        else -> return
      }
    val sensor = manager?.getDefaultSensor(type)
    if (sensor == null || (type == Sensor.TYPE_STEP_COUNTER && !activityGranted(context))) {
      session.markSensorUnavailable()
      return
    }
    val l =
      object : SensorEventListener {
        override fun onSensorChanged(event: SensorEvent) {
          val now = System.currentTimeMillis()
          val value = event.values.firstOrNull() ?: return
          val changed =
            if (type == Sensor.TYPE_STEP_COUNTER) session.onStepCounter(value, now)
            else session.onLight(value, now)
          if (changed || type == Sensor.TYPE_LIGHT) onProgress()
        }

        override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) = Unit
      }
    val ok = manager.registerListener(l, sensor, SensorManager.SENSOR_DELAY_NORMAL, handler)
    if (ok) listener = l else session.markSensorUnavailable()
  }

  fun stop() {
    listener?.let { manager?.unregisterListener(it) }
    listener = null
  }

  companion object {
    /** FR-005: which sensor missions this phone can run. */
    fun support(context: Context): Map<String, Boolean> {
      val m = context.getSystemService(SensorManager::class.java)
      return mapOf(
        "light" to (m?.getDefaultSensor(Sensor.TYPE_LIGHT) != null),
        "step" to (m?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null),
      )
    }

    /** ACTIVITY_RECOGNITION is a runtime permission from API 29 (the minimum). */
    fun activityGranted(context: Context): Boolean =
      Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
        context.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) ==
          PackageManager.PERMISSION_GRANTED
  }
}
