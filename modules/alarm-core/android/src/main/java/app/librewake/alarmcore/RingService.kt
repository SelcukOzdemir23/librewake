package app.librewake.alarmcore

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.util.Log
import androidx.core.app.ServiceCompat

/**
 * Plays the ring natively so it starts without the JS runtime (research R5, R7):
 * alarm-usage audio with a 60 s volume ramp, repeating vibration, a full-screen
 * notification, and (with the overlay permission) the ring screen in front of other apps.
 */
class RingService : Service() {
  private val handler = Handler(Looper.getMainLooper())
  private var player: MediaPlayer? = null
  private var vibrator: Vibrator? = null
  private var wakeLock: PowerManager.WakeLock? = null
  private var focusRequest: AudioFocusRequest? = null
  private var rampStep = 0
  private val sensors by lazy { MissionSensors(this, handler) }
  private var lastNotifyAt = 0L
  private var notifyPending = false
  private var lastEmergency = false

  private val audioManager by lazy { getSystemService(AudioManager::class.java) }

  private val rampTick =
    object : Runnable {
      override fun run() {
        if (player == null) return
        rampStep = (rampStep + 1).coerceAtMost(RAMP_STEPS)
        applyVolume()
        if (rampStep < RAMP_STEPS) handler.postDelayed(this, RAMP_STEP_MS)
      }
    }

  /** 003: light timing, duck restore and stall detection, every 250 ms (SC-004: < 1 s). */
  private val missionTick =
    object : Runnable {
      override fun run() {
        val session = MissionRuntime.session ?: return
        val now = System.currentTimeMillis()
        val progressed = session.tick(now)
        applyVolume()
        val stuck = session.isStuck(now)
        // 005 FR-010: stuck, and the PIN cannot end it today: switch to the Math fallback.
        if (stuck && !session.fallback && !AlarmEngine(this@RingService).emergencyUsableToday()) {
          AlarmEngine(this@RingService).startMathFallback()
          handler.postDelayed(this, MISSION_TICK_MS)
          return
        }
        if (progressed || stuck != lastEmergency) {
          lastEmergency = stuck
          onMissionProgress()
        }
        if (!session.isComplete) handler.postDelayed(this, MISSION_TICK_MS)
      }
    }

  private val notifyRunnable = Runnable {
    notifyPending = false
    lastNotifyAt = System.currentTimeMillis()
    AlarmEvents.onRingStateChanged?.invoke(AlarmEngine(this).ringState()?.toMap())
  }

  /** The ramp level, ducked to 20% while the user is making progress (FR-021). */
  private fun applyVolume() {
    val p = player ?: return
    val ramp = RAMP_START + (1f - RAMP_START) * rampStep / RAMP_STEPS
    val ducked = MissionRuntime.session?.isDucked(System.currentTimeMillis()) == true
    val volume = MissionSession.volumeFor(ramp, ducked)
    p.setVolume(volume, volume)
  }

  private fun onMissionProgress() {
    applyVolume()
    val session = MissionRuntime.session
    if (session != null && session.isComplete) {
      completeMission()
      return
    }
    // Throttle ring-state events to at most 4 per second (contracts).
    if (notifyPending) return
    val wait = (lastNotifyAt + NOTIFY_MIN_MS - System.currentTimeMillis()).coerceAtLeast(0)
    notifyPending = true
    handler.postDelayed(notifyRunnable, wait)
  }

  /** A sensor mission finished: same effects as stop (FR-015). */
  private fun completeMission() {
    Log.i(AlarmEngine.TAG, "mission complete")
    sensors.stop()
    // 004: completing a mission may lead to the "Are you awake?" check.
    AlarmEngine(this).finishRing()
    Notifications.clearSnoozed(this)
    RingUi.closeAll()
    stopSelf()
  }

  /** Creates the session for this ring, or keeps it when the service is started again. */
  private fun ensureSession(state: RingState) {
    val key = MissionRuntime.keyFor(state.alarm.id, state.scheduledAt)
    val current = MissionRuntime.session
    if (current != null && current.key == key && (current.mission == state.alarm.mission || current.fallback)) return
    sensors.stop()
    if (state.alarm.mission.isNone) {
      MissionRuntime.session = null
      return
    }
    val session = MissionSession(state.alarm.mission, key, System.currentTimeMillis())
    MissionRuntime.session = session
    MissionRuntime.onActivity = { handler.post { applyVolume() } }
    MissionRuntime.onFallback = { handler.post { sensors.stop() } }
    lastEmergency = false
    sensors.start(session) { onMissionProgress() }
    handler.removeCallbacks(missionTick)
    handler.post(missionTick)
  }

  /** During a call, sound waits and vibration continues; sound starts when the call ends. */
  private val callWatch =
    object : Runnable {
      override fun run() {
        if (inCall()) {
          handler.postDelayed(this, CALL_POLL_MS)
        } else {
          startSound()
        }
      }
    }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val state = AlarmEngine(this).ringState()
    // A snoozed alarm is live but silent; only RINGING may alert (also after a sticky restart).
    if (state == null || state.state != OccurrenceState.RINGING) {
      stopSelf()
      return START_NOT_STICKY
    }
    Log.i(AlarmEngine.TAG, "ring service: alerting")
    Notifications.ensureChannels(this)
    Notifications.clearSnoozed(this)
    ServiceCompat.startForeground(
      this,
      Notifications.ID_RING,
      Notifications.ring(this, state),
      ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK,
    )
    acquireWakeLock()
    ensureSession(state)
    startAlerting()
    bringRingScreenToFront()
    // If the system kills the service mid-ring, restart it: the ring state is persisted.
    return START_STICKY
  }

  private fun startAlerting() {
    // 006: vibration follows the ringing alarm's setting.
    val vibrate = AlarmEngine(this).ringState()?.alarm?.vibrate ?: true
    if (vibrator == null && vibrate) startVibration()
    if (player != null) return
    if (inCall()) {
      handler.removeCallbacks(callWatch)
      handler.postDelayed(callWatch, CALL_POLL_MS)
    } else {
      startSound()
    }
  }

  private fun inCall(): Boolean =
    audioManager.mode == AudioManager.MODE_IN_CALL ||
      audioManager.mode == AudioManager.MODE_IN_COMMUNICATION

  private fun startSound() {
    if (player != null) return
    val attributes =
      AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
    focusRequest =
      AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
        .setAudioAttributes(attributes)
        .build()
        .also { audioManager.requestAudioFocus(it) }
    // 006: the alarm's own sound, Classic if it cannot be played (never silent).
    val engine = AlarmEngine(this)
    val sound = engine.ringState()?.alarm?.sound ?: Sounds.CLASSIC
    val mp = SoundPlayback.prepare(this, sound, engine.store.ownSounds())
    mp.setVolume(RAMP_START, RAMP_START)
    mp.start()
    player = mp
    rampStep = 0
    applyVolume()
    handler.removeCallbacks(rampTick)
    handler.postDelayed(rampTick, RAMP_STEP_MS)
  }

  private fun startVibration() {
    val v =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        getSystemService(VibratorManager::class.java).defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
      }
    val effect = VibrationEffect.createWaveform(VIBRATION_PATTERN, 0)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      v.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM))
    } else {
      @Suppress("DEPRECATION")
      v.vibrate(
        effect,
        AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build(),
      )
    }
    vibrator = v
  }

  private fun bringRingScreenToFront() {
    // Locked: the full-screen intent opens it. Unlocked and in use: only allowed with
    // the "display over other apps" exemption (research R5); otherwise a banner shows.
    if (Settings.canDrawOverlays(this)) {
      try {
        startActivity(Notifications.ringActivityIntent(this))
      } catch (e: RuntimeException) {
        // Background start refused; the full-screen notification still shows the ring.
      }
    }
  }

  private fun acquireWakeLock() {
    if (wakeLock?.isHeld == true) return
    wakeLock =
      getSystemService(PowerManager::class.java)
        .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "LibreWake:ring")
        .apply { acquire(WAKE_LOCK_TIMEOUT_MS) }
  }

  override fun onDestroy() {
    Log.i(AlarmEngine.TAG, "ring service: stopped")
    handler.removeCallbacksAndMessages(null)
    // The session ends with the ring: stop, snooze, or replacement (FR-014).
    sensors.stop()
    MissionRuntime.session = null
    MissionRuntime.onActivity = null
    MissionRuntime.onFallback = null
    player?.let {
      try {
        it.stop()
      } catch (e: IllegalStateException) {
        // Not started yet; release below is still safe.
      }
      it.release()
    }
    player = null
    focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
    vibrator?.cancel()
    vibrator = null
    wakeLock?.let { if (it.isHeld) it.release() }
    super.onDestroy()
  }

  companion object {
    private const val RAMP_START = 0.15f
    private const val RAMP_STEPS = 60
    private const val RAMP_STEP_MS = 1_000L
    private const val CALL_POLL_MS = 2_000L
    private const val MISSION_TICK_MS = 250L
    private const val NOTIFY_MIN_MS = 250L
    private const val WAKE_LOCK_TIMEOUT_MS = 60 * 60 * 1000L
    private val VIBRATION_PATTERN = longArrayOf(0, 800, 600)

    fun start(context: Context) {
      context.startForegroundService(Intent(context, RingService::class.java))
    }

    fun stop(context: Context) {
      context.stopService(Intent(context, RingService::class.java))
    }
  }
}
