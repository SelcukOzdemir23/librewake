package app.librewake.alarmcore

/**
 * The in-memory state of one mission during one ring (003 data-model.md MissionSession).
 * Pure: time comes in as arguments, so the rules are unit-tested without Android.
 * Never persisted (FR-020); a new ring or a snooze starts a new session (FR-014).
 */
class MissionSession(
  val mission: Mission,
  /** Identifies the ring this session belongs to (alarm id + scheduled time). */
  val key: String,
  val startedAt: Long,
  sensorAvailable: Boolean = true,
  /** 005 FR-010: this ring switched to Math because the emergency stop is not available. */
  val fallback: Boolean = false,
) {
  var sensorAvailable: Boolean = sensorAvailable
    private set

  /** Correct answers (math), steps since baseline (step), or bright ms (light). */
  var progress: Int = 0
    private set

  var lux: Float? = null
    private set

  var lastProgressAt: Long = startedAt
    private set

  /** Last time anything counted as activity, including math key presses (ducking only). */
  var lastActivityAt: Long? = null
    private set

  private var stepBaseline: Float? = null
  private var brightSince: Long? = null

  val target: Int =
    when (mission) {
      is Mission.Math -> mission.count
      is Mission.Step -> mission.steps
      Mission.Light -> LIGHT_HOLD_MS.toInt()
      Mission.None -> 0
    }

  val isComplete: Boolean
    get() = !mission.isNone && progress >= target

  /** Sensor missions only: the sensor is unavailable, or 60 s passed without progress. */
  fun isStuck(now: Long): Boolean =
    mission.usesSensor && (!sensorAvailable || now - lastProgressAt >= STALL_MS)

  /** Sound is ducked for 10 s after any activity (FR-021). */
  fun isDucked(now: Long): Boolean = lastActivityAt?.let { now - it < DUCK_MS } ?: false

  fun markSensorUnavailable() {
    sensorAvailable = false
  }

  /** TYPE_STEP_COUNTER is cumulative since boot; the first event is the baseline. */
  fun onStepCounter(total: Float, now: Long): Boolean {
    val base = stepBaseline ?: total.also { stepBaseline = it }
    val steps = (total - base).toInt().coerceAtLeast(0)
    if (steps <= progress) return false
    progress = steps.coerceAtMost(target)
    progressAt(now)
    return true
  }

  /**
   * Light: bright time counts while lux ≥ 60 and restarts on a dip (FR-012).
   * Progress means bright time increasing; changes below the threshold are not progress.
   */
  fun onLight(value: Float, now: Long): Boolean {
    lux = value
    if (value < LIGHT_LUX) {
      brightSince = null
      val changed = progress != 0
      progress = 0
      return changed
    }
    val since = brightSince ?: now.also { brightSince = it }
    val bright = (now - since).coerceAtMost(LIGHT_HOLD_MS).toInt()
    // The first bright reading counts as progress too: light just came on.
    val first = since == now
    if (bright > progress || first) {
      progress = bright
      progressAt(now)
      return true
    }
    return false
  }

  /** Light needs time to pass while bright even without new sensor events. */
  fun tick(now: Long): Boolean {
    val since = brightSince ?: return false
    if (mission != Mission.Light) return false
    val bright = (now - since).coerceAtMost(LIGHT_HOLD_MS).toInt()
    if (bright <= progress) return false
    progress = bright
    progressAt(now)
    return true
  }

  /** A math key press: ducks the sound, never feeds the stall rule. */
  fun onActivity(now: Long) {
    lastActivityAt = now
  }

  private fun progressAt(now: Long) {
    lastProgressAt = now
    lastActivityAt = now
  }

  fun toMap(now: Long): Map<String, Any?> =
    buildMap {
      put("type", mission.type)
      put("target", target)
      put("progress", progress)
      if (mission == Mission.Light) put("lux", lux?.toDouble())
      if (mission is Mission.Math) {
        put("difficulty", mission.difficulty)
      }
      put("sensorAvailable", sensorAvailable)
      put("stuck", isStuck(now))
      put("fallback", fallback)
    }

  companion object {
    const val LIGHT_LUX = 60f
    const val LIGHT_HOLD_MS = 3_000L
    const val STALL_MS = 60_000L
    const val DUCK_MS = 10_000L
    const val DUCK_FACTOR = 0.2f

    /** 005 FR-010: Math (Medium, 3) needs no sensor and still takes deliberate effort. */
    val FALLBACK: Mission = Mission.Math("medium", 3)

    fun fallbackFor(key: String, now: Long) = MissionSession(FALLBACK, key, now, fallback = true)

    /** The ramp level, ducked to 20% while the user is making progress (research R3). */
    fun volumeFor(rampLevel: Float, ducked: Boolean): Float =
      if (ducked) rampLevel * DUCK_FACTOR else rampLevel
  }
}

/** The one live session, shared by the ring service, the engine and the module. */
object MissionRuntime {
  @Volatile var session: MissionSession? = null

  /** Set by the service; stops the sensors when the ring switches to the Math fallback. */
  @Volatile var onFallback: (() -> Unit)? = null

  /** Set by the service; re-applies the ducked volume after a math key press. */
  @Volatile var onActivity: (() -> Unit)? = null

  fun keyFor(alarmId: String, scheduledAt: Long) = "$alarmId@$scheduledAt"
}
