package app.librewake.alarmcore

import android.app.Activity
import android.os.Handler
import android.os.Looper
import java.lang.ref.WeakReference

/** Tracks open ring screens so they close as soon as the ring ends (stop or snooze). */
object RingUi {
  private val open = mutableListOf<WeakReference<Activity>>()
  private val main = Handler(Looper.getMainLooper())

  @Synchronized
  fun register(activity: Activity) {
    open.removeAll { it.get() == null || it.get() === activity }
    open.add(WeakReference(activity))
  }

  @Synchronized
  fun unregister(activity: Activity) {
    open.removeAll { it.get() == null || it.get() === activity }
  }

  fun closeAll() {
    val activities = synchronized(this) { open.mapNotNull { it.get() }.also { open.clear() } }
    main.post { activities.forEach { if (!it.isFinishing) it.finish() } }
  }
}
