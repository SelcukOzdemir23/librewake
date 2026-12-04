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

  private fun notFound(id: String) = AlarmCoreException(ErrorCode.NOT_FOUND, "no alarm $id")

  companion object {
    val LOCK = Any()
  }
}
