package app.librewake.alarmcore

import android.content.Context
import android.util.Log
import java.time.ZoneId
import java.time.ZonedDateTime

/** Listeners registered by the JS module; native-only paths (boot, receivers) also notify. */
object AlarmEvents {
  @Volatile var onAlarmsChanged: (() -> Unit)? = null
  @Volatile var onRingStateChanged: ((Map<String, Any?>?) -> Unit)? = null
  @Volatile var onReadinessChanged: (() -> Unit)? = null
}

/**
 * Every alarm operation goes through here: persist first, then schedule (contract guarantee).
 * Used by the JS module, the receivers and the ring service, so behavior is identical
 * whether or not JS is running.
 */
class AlarmEngine(context: Context) {
  private val appContext = context.applicationContext
  val store = AlarmStore(appContext)
  private val scheduler = Scheduler(appContext)

  private fun now(): ZonedDateTime = ZonedDateTime.now(ZoneId.systemDefault())

  fun alarms(): List<Alarm> = Alarm.sorted(store.alarms())

  /** Returns the saved alarm and its next trigger time (null if disabled). */
  fun save(alarm: Alarm): Pair<Alarm, Long?> {
    synchronized(LOCK) {
      val updated = Alarm.upsert(store.alarms(), alarm)
      val saved = updated.first { it.id == alarm.id }
      var occurrences = store.occurrences()
      // An edit replaces any pending snooze for this alarm (FR-002).
      val occ = occurrences[saved.id]
      if (occ?.state == OccurrenceState.SNOOZED) occurrences = occurrences - saved.id
      store.write(alarms = updated, occurrences = occurrences)
      reschedule()
      return saved to Planner.nextTriggerFor(saved, now())
    }
  }

  fun setEnabled(id: String, enabled: Boolean): Long? {
    synchronized(LOCK) {
      val alarms = store.alarms()
      val target = alarms.firstOrNull { it.id == id } ?: throw notFound(id)
      val updated = alarms.map { if (it.id == id) it.copy(enabled = enabled) else it }
      val occurrences =
        if (enabled) store.occurrences() else RingLogic.cancel(store.occurrences(), id).occurrences
      store.write(alarms = updated, occurrences = occurrences)
      reschedule()
      return Planner.nextTriggerFor(target.copy(enabled = enabled), now())
    }
  }

  fun delete(id: String) {
    synchronized(LOCK) {
      val alarms = store.alarms()
      if (alarms.none { it.id == id }) throw notFound(id)
      val occurrences = RingLogic.cancel(store.occurrences(), id).occurrences
      store.write(alarms = alarms.filterNot { it.id == id }, occurrences = occurrences)
      reschedule()
    }
  }

  /** Recomputes and installs the single system alarm. */
  fun reschedule(): Trigger? {
    synchronized(LOCK) {
      val planned =
        Planner.plan(store.alarms(), store.occurrences(), now(), TestLogic.pendingAt(store.testAlarm()))
      val late = store.lateRing()
      val trigger = if (late != null && (planned == null || late.at <= planned.at)) late else planned
      Log.i(TAG, "reschedule -> ${trigger?.let { "at=${it.at} ids=${it.alarmIds.size} snooze=${it.isSnooze}" } ?: "none"}")
      store.write(trigger = trigger, clearTrigger = trigger == null, computedAt = System.currentTimeMillis())
      scheduler.schedule(trigger)
      return trigger
    }
  }

  /**
   * The system alarm fired. Starts the ring for every alarm due at that trigger and returns
   * the ring state, or null if the trigger was stale (nothing due).
   */
  fun onTrigger(): RingState? {
    synchronized(LOCK) {
      val trigger = store.pendingTrigger()
      val nowMs = System.currentTimeMillis()
      Log.i(TAG, "trigger fired: pending=${trigger?.at} now=$nowMs")
      if (trigger == null || trigger.at > nowMs + EARLY_TOLERANCE_MS) {
        reschedule()
        return null
      }
      // A delivered late ring is consumed here so it never fires twice.
      if (store.lateRing()?.at == trigger.at) store.write(clearLateRing = true)
      val alarmsById = store.alarms().associateBy { it.id }
      val due = trigger.alarmIds.filter { alarmsById[it]?.enabled == true }
      val test = store.testAlarm()
      val testDue = TestLogic.ID in trigger.alarmIds && test.state == TestState.PENDING
      if (due.isEmpty() && testDue) {
        // Never start a test over a live real alarm (FR-015).
        if (store.occurrences().values.any { it.isLive && it.alarmId != TestLogic.ID }) {
          store.saveTestAlarm(TestLogic.cancel(test))
          reschedule()
          AlarmEvents.onReadinessChanged?.invoke()
          return null
        }
        return startRing(listOf(TestLogic.ID), trigger.at, false)
      }
      if (due.isEmpty()) {
        reschedule()
        return null
      }
      return startRing(due, trigger.at, trigger.isSnooze)
    }
  }

  /** Starts a ring for [alarmIds] (also used for a late ring after boot). */
  fun startRing(alarmIds: List<String>, scheduledAt: Long, isSnooze: Boolean): RingState? {
    synchronized(LOCK) {
      Log.i(TAG, "ring start: ids=${alarmIds.size} snooze=$isSnooze")
      val transition = RingLogic.startRing(store.occurrences(), alarmIds, scheduledAt, isSnooze)
      val alarms = RingLogic.endRing(store.alarms(), transition.ended)
      store.write(alarms = alarms, occurrences = transition.occurrences)
      val test = store.testAlarm()
      val nextTest = TestLogic.onRingStart(test, alarmIds, transition.ended)
      if (nextTest != test) {
        store.saveTestAlarm(nextTest)
        AlarmEvents.onReadinessChanged?.invoke()
      }
      reschedule()
      val state = ringState()
      notifyChanged(alarmsChanged = transition.ended.isNotEmpty())
      return state
    }
  }

  /**
   * Boot, app update, or a clock/time-zone change (FR-015..017). Alarms that came due while
   * nothing could ring either ring late (≤ 10 min) via a near-immediate system alarm, or are
   * reported as missed. Then the next trigger is installed. Never starts the ring service
   * directly: Android 15 forbids that from BOOT_COMPLETED (research R8).
   */
  fun onSystemEvent(): BootDecision.Decision {
    synchronized(LOCK) {
      val decision =
        BootDecision.decide(store.alarms(), store.occurrences(), store.lastComputedAt(), now())
      Log.i(TAG, "system event: late=${decision.lateRing.size} missed=${decision.missed.size}")
      val alarms = BootDecision.applyMissed(store.alarms(), decision.missed)
      // Missed snoozes end; their ring is over.
      val missedIds = decision.missed.map { it.id }.toSet() + TestLogic.ID
      val occurrences = store.occurrences().filterKeys { it !in missedIds }
      // A test cannot survive a restart: it is cancelled, never reported as a success.
      val test = store.testAlarm()
      if (test.state == TestState.PENDING || test.state == TestState.RINGING) {
        store.saveTestAlarm(TestLogic.cancel(test))
      }
      val late =
        decision.lateRing
          .takeIf { it.isNotEmpty() }
          ?.let { Trigger(System.currentTimeMillis() + LATE_RING_DELAY_MS, it, decision.lateIsSnooze) }
      store.write(alarms = alarms, occurrences = occurrences, lateRing = late)
      reschedule()
      if (decision.missed.isNotEmpty()) AlarmEvents.onAlarmsChanged?.invoke()
      return decision
    }
  }

  fun ringState(): RingState? {
    synchronized(LOCK) {
      val occurrences = store.occurrences()
      val live = occurrences.values.filter { it.isLive }
      if (live.isEmpty()) return null
      val alarms = store.alarms().associateBy { it.id }
      val testOcc = occurrences[TestLogic.ID]
      val primary =
        live.mapNotNull { alarms[it.alarmId] }.minWithOrNull(compareBy({ it.createdAt }, { it.id }))
          ?: testOcc?.takeIf { it.isLive }?.let { TestLogic.syntheticAlarm(it.scheduledAt, ZoneId.systemDefault()) }
          ?: return null
      val occ = occurrences.getValue(primary.id)
      val session =
        MissionRuntime.session?.takeIf {
          it.key == MissionRuntime.keyFor(primary.id, occ.scheduledAt) && it.mission == primary.mission
        }
      val now = System.currentTimeMillis()
      return RingState(
        alarm = primary,
        state = occ.state,
        snoozeAvailable = RingLogic.canSnooze(occurrences, primary),
        snoozeUntil = occ.snoozeUntil,
        isTest = primary.id == TestLogic.ID,
        scheduledAt = occ.scheduledAt,
        mission =
          if (primary.mission.isNone) null
          else session?.toMap(now) ?: MissionSession(primary.mission, "", now).toMap(now),
        emergencyAvailable = session?.emergencyAvailable(now) ?: false,
      )
    }
  }

  /** Hold-to-stop completed: end the ring, disable one-time alarms, plan the next. */
  fun stop() {
    synchronized(LOCK) {
      val transition = RingLogic.stop(store.occurrences())
      Log.i(TAG, "stop: ended=${transition.ended.size}")
      val alarms = RingLogic.endRing(store.alarms(), transition.ended)
      store.write(alarms = alarms, occurrences = transition.occurrences)
      val test = store.testAlarm()
      val nextTest = TestLogic.onStop(test, transition.ended, System.currentTimeMillis())
      if (nextTest != test) store.saveTestAlarm(nextTest)
      reschedule()
      notifyChanged(alarmsChanged = true)
      if (nextTest != test) AlarmEvents.onReadinessChanged?.invoke()
    }
  }

  /**
   * 003 interim emergency path (FR-008, FR-017): a mission alarm may only be stopped from
   * the ring screen once the emergency path is available; otherwise the mission must finish.
   */
  fun checkStopAllowed() {
    val state = ringState() ?: return
    if (state.alarm.mission.isNone || state.emergencyAvailable) return
    throw AlarmCoreException(ErrorCode.MISSION_REQUIRED, "finish the mission to stop")
  }

  /** Math finished in the ring screen (contracts/alarm-core-missions.md). */
  fun completeMission() {
    synchronized(LOCK) {
      val state = ringState()
      if (state == null || state.alarm.mission !is Mission.Math) {
        throw AlarmCoreException(ErrorCode.MISSION_REQUIRED, "no math mission is ringing")
      }
      stop()
    }
  }

  /** 002 FR-012: a test alarm one minute ahead, through the real ring path. */
  fun scheduleTest(): Long {
    synchronized(LOCK) {
      val test = TestLogic.schedule(store.testAlarm(), store.occurrences(), System.currentTimeMillis())
      store.saveTestAlarm(test)
      reschedule()
      return test.at!!
    }
  }

  fun cancelTest() {
    synchronized(LOCK) {
      store.saveTestAlarm(TestLogic.cancel(store.testAlarm()))
      reschedule()
      AlarmEvents.onReadinessChanged?.invoke()
    }
  }

  /** Returns the time the alarm rings again. */
  fun snooze(): Long {
    synchronized(LOCK) {
      val primary = ringState()?.alarm
      Log.i(TAG, "snooze requested: minutes=${primary?.snoozeMinutes}")
      val transition = RingLogic.snooze(store.occurrences(), primary, System.currentTimeMillis())
      store.write(occurrences = transition.occurrences)
      reschedule()
      notifyChanged(alarmsChanged = true)
      return transition.occurrences.getValue(primary!!.id).snoozeUntil!!
    }
  }

  private fun notifyChanged(alarmsChanged: Boolean) {
    if (alarmsChanged) AlarmEvents.onAlarmsChanged?.invoke()
    AlarmEvents.onRingStateChanged?.invoke(ringState()?.toMap())
  }

  private fun notFound(id: String) = AlarmCoreException(ErrorCode.NOT_FOUND, "no alarm $id")

  companion object {
    /** Local logcat only; no user data beyond counts and times. */
    const val TAG = "LibreWake"
    val LOCK = Any()

    /** setAlarmClock may deliver slightly early; anything later than this is stale. */
    private const val EARLY_TOLERANCE_MS = 60_000L
    private const val LATE_RING_DELAY_MS = 5_000L
  }
}

/** What the ring screen shows (contracts/alarm-core-module.md RingState). */
data class RingState(
  val alarm: Alarm,
  val state: OccurrenceState,
  val snoozeAvailable: Boolean,
  val snoozeUntil: Long?,
  val isTest: Boolean = false,
  val scheduledAt: Long = 0L,
  /** 003: the mission and its live progress (data-model.md RingState.mission). */
  val mission: Map<String, Any?>? = null,
  val emergencyAvailable: Boolean = false,
) {
  fun toMap(): Map<String, Any?> =
    mapOf(
      "alarmId" to alarm.id,
      "hour" to alarm.hour,
      "minute" to alarm.minute,
      "label" to alarm.label,
      "state" to if (state == OccurrenceState.SNOOZED) "snoozed" else "ringing",
      "snoozeAvailable" to snoozeAvailable,
      "snoozeMinutes" to alarm.snoozeMinutes,
      "snoozeUntil" to snoozeUntil?.toDouble(),
      "isTest" to isTest,
      "mission" to mission,
      "emergencyAvailable" to emergencyAvailable,
    )
}
