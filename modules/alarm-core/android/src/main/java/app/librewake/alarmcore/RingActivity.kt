package app.librewake.alarmcore

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

/**
 * Hosts the React ring screen ("LibreWakeRing") over the lock screen (research R6).
 * Lock-screen flags apply to this activity only, never to the main app.
 */
class RingActivity : ReactActivity() {
  override fun getMainComponentName(): String = "LibreWakeRing"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
    DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    setShowWhenLocked(true)
    setTurnScreenOn(true)
    super.onCreate(null)
    RingUi.register(this)
    // Opened after the ring already ended (e.g. stale notification tap): close at once.
    if (AlarmEngine(this).ringState() == null) finish()
  }

  override fun onResume() {
    super.onResume()
    Notifications.quietRing(this)
  }

  override fun onDestroy() {
    RingUi.unregister(this)
    super.onDestroy()
  }

  /** Back must not dismiss a ringing alarm. */
  @Deprecated("Back is intentionally ignored while an alarm rings")
  override fun invokeDefaultOnBackPressed() = Unit
}
