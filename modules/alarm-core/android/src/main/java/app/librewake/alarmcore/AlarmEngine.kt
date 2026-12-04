package app.librewake.alarmcore

import android.content.Context
import java.time.ZoneId
import java.time.ZonedDateTime

/** Listeners registered by the JS module; native-only paths (boot, receivers) also notify. */
object AlarmEvents {
  @Volatile var onAlarmsChanged: (() -> Unit)? = null
  @Volatile var onRingStateChanged: ((Map<String, Any?>?) -> Unit)? = null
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
      val trigger = Planner.plan(store.alarms(), store.occurrences(), now())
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
      if (trigger == null || trigger.at > nowMs + EARLY_TOLERANCE_MS) {
        reschedule()
        return null
      }
      val alarmsById = store.alarms().associateBy { it.id }
      val due = trigger.alarmIds.filter { alarmsById[it]?.enabled == true }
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
      val transition = RingLogic.startRing(store.occurrences(), alarmIds, scheduledAt, isSnooze)
      val alarms = RingLogic.endRing(store.alarms(), transition.ended)
      store.write(alarms = alarms, occurrences = transition.occurrences)
      reschedule()
      val state = ringState()
      notifyChanged(alarmsChanged = transition.ended.isNotEmpty())
      return state
    }
  }

  fun ringState(): RingState? {
    synchronized(LOCK) {
      val occurrences = store.occurrences()
      val live = occurrences.values.filter { it.isLive }
      if (live.isEmpty()) return null
      val alarms = store.alarms().associateBy { it.id }
      val primary =
        live.mapNotNull { alarms[it.alarmId] }.minWithOrNull(compareBy({ it.createdAt }, { it.id }))
          ?: return null
      val occ = occurrences.getValue(primary.id)
      return RingState(
        alarm = primary,
        state = occ.state,
        snoozeAvailable = RingLogic.canSnooze(occurrences, primary),
        snoozeUntil = occ.snoozeUntil,
      )
    }
  }

  /** Hold-to-stop completed: end the ring, disable one-time alarms, plan the next. */
  fun stop() {
    synchronized(LOCK) {
      val transition = RingLogic.stop(store.occurrences())
      val alarms = RingLogic.endRing(store.alarms(), transition.ended)
      store.write(alarms = alarms, occurrences = transition.occurrences)
      reschedule()
      notifyChanged(alarmsChanged = true)
    }
  }

  /** Returns the time the alarm rings again. */
  fun snooze(): Long {
    synchronized(LOCK) {
      val primary = ringState()?.alarm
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
    val LOCK = Any()

    /** setAlarmClock may deliver slightly early; anything later than this is stale. */
    private const val EARLY_TOLERANCE_MS = 60_000L
  }
}

/** What the ring screen shows (contracts/alarm-core-module.md RingState). */
data class RingState(
  val alarm: Alarm,
  val state: OccurrenceState,
  val snoozeAvailable: Boolean,
  val snoozeUntil: Long?,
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
    )
}
