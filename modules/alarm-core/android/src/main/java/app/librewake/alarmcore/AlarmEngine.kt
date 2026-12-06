package app.librewake.alarmcore

import android.content.Context
import android.util.Log
import java.time.LocalDate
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
      onAlarmChanged(saved.id)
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
      onAlarmChanged(id)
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
      onAlarmChanged(id)
      reschedule()
    }
  }

  /** Recomputes and installs the single system alarm. */
  fun reschedule(): Trigger? {
    synchronized(LOCK) {
      val planned =
        Planner.plan(
          store.alarms(),
          store.occurrences(),
          now(),
          TestLogic.pendingAt(store.testAlarm()),
          AwakeCheckLogic.plannerAt(store.awakeCheck()),
        )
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
  fun onTrigger(): TriggerResult {
    synchronized(LOCK) {
      val trigger = store.pendingTrigger()
      val nowMs = System.currentTimeMillis()
      Log.i(TAG, "trigger fired: pending=${trigger?.at} now=$nowMs")
      if (trigger == null || trigger.at > nowMs + EARLY_TOLERANCE_MS) {
        reschedule()
        return TriggerResult()
      }
      if (trigger.alarmIds == listOf(AwakeCheckLogic.ID)) return onCheckTrigger(nowMs)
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
          return TriggerResult()
        }
        return TriggerResult(ring = startRing(listOf(TestLogic.ID), trigger.at, false))
      }
      if (due.isEmpty()) {
        reschedule()
        return TriggerResult()
      }
      return TriggerResult(ring = startRing(due, trigger.at, trigger.isSnooze))
    }
  }

  /** 004: the check is due (show it) or its countdown ran out (ring again, FR-009). */
  private fun onCheckTrigger(nowMs: Long): TriggerResult {
    val check = store.awakeCheck()
    return when (check?.state) {
      CheckState.PENDING -> {
        val shown = AwakeCheckLogic.show(check, nowMs)
        store.saveAwakeCheck(shown)
        Log.i(TAG, "awake check: showing")
        reschedule()
        TriggerResult(check = shown)
      }
      CheckState.SHOWING -> {
        Log.i(TAG, "awake check: timed out (${check.timeouts + 1})")
        store.saveAwakeCheck(AwakeCheckLogic.timeOut(check))
        setRecordCheck(check, "unanswered")
        Notifications.clearCheck(appContext)
        TriggerResult(ring = startRing(listOf(check.alarmId), check.scheduledAt, false, noSnooze = true))
      }
      else -> {
        reschedule()
        TriggerResult()
      }
    }
  }

  /** 004 FR-007: "I'm awake" was tapped. */
  fun confirmCheck() {
    synchronized(LOCK) {
      Log.i(TAG, "awake check: confirmed")
      store.awakeCheck()?.let { setRecordCheck(it, "confirmed") }
      store.saveAwakeCheck(null)
      Notifications.clearCheck(appContext)
      reschedule()
    }
  }

  fun awakeCheck(): AwakeCheck? = store.awakeCheck()

  // --- 007: history ---

  fun history(): List<WakeRecord> = store.history()

  fun clearHistory() {
    synchronized(LOCK) { store.saveHistory(emptyList()) }
  }

  private fun addRecord(alarm: Alarm, scheduledAt: Long, snoozed: Boolean, outcome: String, check: String) {
    if (alarm.id == TestLogic.ID) return
    val now = System.currentTimeMillis()
    store.saveHistory(
      HistoryLogic.record(store.history(), WakeRecord.of(alarm, scheduledAt, now, snoozed, outcome, check), now)
    )
  }

  private fun setRecordCheck(check: AwakeCheck, result: String) {
    store.saveHistory(HistoryLogic.setCheck(store.history(), check.alarmId, check.scheduledAt, result))
  }

  /** FR-011: editing, disabling or deleting an alarm cancels its pending check. */
  private fun onAlarmChanged(alarmId: String) {
    val check = store.awakeCheck() ?: return
    if (AwakeCheckLogic.onAlarmChanged(check, alarmId) == null) {
      store.saveAwakeCheck(null)
      Notifications.clearCheck(appContext)
    }
  }

  /** Starts a ring for [alarmIds] (also used for a late ring after boot). */
  fun startRing(
    alarmIds: List<String>,
    scheduledAt: Long,
    isSnooze: Boolean,
    noSnooze: Boolean = false,
  ): RingState? {
    synchronized(LOCK) {
      Log.i(TAG, "ring start: ids=${alarmIds.size} snooze=$isSnooze recheck=$noSnooze")
      val before = store.occurrences()
      val transition = RingLogic.startRing(before, alarmIds, scheduledAt, isSnooze)
      // 007: a ring cut short by a newer one is recorded as replaced (counts neither way).
      val byId = store.alarms().associateBy { it.id }
      for (id in transition.ended) {
        val alarm = byId[id] ?: continue
        val occ = before[id] ?: continue
        addRecord(alarm, occ.scheduledAt, occ.snoozeUsed, "replaced", "off")
      }
      val alarms = RingLogic.endRing(store.alarms(), transition.ended)
      // A re-ring after an unanswered check offers no snooze (004 FR-009).
      val occurrences =
        if (!noSnooze) transition.occurrences
        else transition.occurrences.mapValues { (id, o) -> if (id in alarmIds) o.copy(snoozeUsed = true) else o }
      store.write(alarms = alarms, occurrences = occurrences)
      // Another alarm's ring replaces a pending or showing check (004 FR-011).
      val check = store.awakeCheck()
      if (check != null && AwakeCheckLogic.onRingStart(check, alarmIds) == null) {
        store.saveAwakeCheck(null)
        Notifications.clearCheck(appContext)
      }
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
      // 007: alarms missed while the phone was off are recorded as missed.
      val since = Planner.zoned(store.lastComputedAt(), ZoneId.systemDefault())
      for (alarm in decision.missed) {
        val at = Planner.nextTriggerFor(alarm, since) ?: continue
        addRecord(alarm, at, store.occurrences()[alarm.id]?.snoozeUsed == true, "missed", "off")
      }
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
      // 004 FR-012: a check survives a restart within the late window.
      val check = store.awakeCheck()
      val restored = AwakeCheckLogic.onRestart(check, System.currentTimeMillis())
      if (restored != check) store.saveAwakeCheck(restored)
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
          it.key == MissionRuntime.keyFor(primary.id, occ.scheduledAt) &&
            (it.mission == primary.mission || it.fallback)
        }
      val now = System.currentTimeMillis()
      val emergency =
        if (primary.mission.isNone) "none"
        else
          when (EmergencyLogic.availability(hasPin(), store.emergencyUse(), LocalDate.now(), now)) {
            EmergencyAvailability.AVAILABLE -> "available"
            EmergencyAvailability.USED_TODAY -> "usedToday"
            EmergencyAvailability.NO_PIN -> "noPin"
            EmergencyAvailability.PAUSED -> "paused"
          }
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
        emergency = emergency,
      )
    }
  }

  /**
   * The user ended the ring the normal way: a mission was completed (math in the ring
   * screen, a sensor mission in the service), or an alarm without a mission was held to
   * stop. The ring ends like stop, then the check follows if the alarm has it on (004).
   */
  fun finishRing(): MissionEnd {
    synchronized(LOCK) {
      val state = ringState() ?: return MissionEnd.NoCheck
      val previous = store.awakeCheck()
      val snoozed = store.occurrences()[state.alarm.id]?.snoozeUsed == true
      stop(clearCheck = false)
      val end =
        AwakeCheckLogic.onRingFinished(previous, state.alarm, state.scheduledAt, System.currentTimeMillis())
      // 007: the ring's record; the check result is filled in when it is answered.
      val check =
        when (end) {
          is MissionEnd.Check -> "pending"
          MissionEnd.Unanswered -> "unanswered"
          MissionEnd.NoCheck -> "off"
        }
      val outcome = if (state.alarm.mission.isNone) "hold" else "mission"
      addRecord(state.alarm, state.scheduledAt, snoozed, outcome, check)
      when (end) {
        is MissionEnd.Check -> {
          store.saveAwakeCheck(end.check)
          Notifications.showCheckPending(appContext, end.check.dueAt)
          Log.i(TAG, "awake check: pending (timeouts=${end.check.timeouts})")
        }
        MissionEnd.Unanswered -> {
          store.saveAwakeCheck(null)
          Notifications.showCheckUnanswered(appContext)
          Log.i(TAG, "awake check: unanswered three times, alarm ended")
        }
        MissionEnd.NoCheck -> if (previous != null) store.saveAwakeCheck(null)
      }
      reschedule()
      return end
    }
  }

  /**
   * Hold-to-stop or the emergency stop: end the ring, disable one-time alarms, plan the
   * next. An emergency stop is an escape, so it also drops any check (004 FR-001).
   */
  fun stop(clearCheck: Boolean = true) {
    synchronized(LOCK) {
      if (clearCheck && store.awakeCheck() != null) {
        store.saveAwakeCheck(null)
        Notifications.clearCheck(appContext)
      }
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
   * A mission alarm stops only through its mission or the emergency PIN (003 FR-008,
   * 005 FR-011); the interim hold-to-stop is gone.
   */
  fun checkStopAllowed() {
    val state = ringState() ?: return
    if (state.alarm.mission.isNone) return
    throw AlarmCoreException(ErrorCode.MISSION_REQUIRED, "finish the mission to stop")
  }

  // --- 006: own sounds ---

  fun ownSounds(): List<OwnSound> = store.ownSounds()

  fun addOwnSound(sound: OwnSound) {
    synchronized(LOCK) {
      val list = store.ownSounds()
      Sounds.checkImport(list, 1)
      store.saveOwnSounds(list + sound)
    }
  }

  /** FR-006: alarms that used it switch to Classic; the copy is deleted. */
  fun removeSound(id: String): OwnSound? {
    synchronized(LOCK) {
      val list = store.ownSounds()
      val removed = list.firstOrNull { it.id == id } ?: return null
      store.write(alarms = Sounds.afterRemove(store.alarms(), id))
      store.saveOwnSounds(list - removed)
      AlarmEvents.onAlarmsChanged?.invoke()
      return removed
    }
  }

  // --- 005: emergency PIN ---

  fun hasPin(): Boolean = store.emergencyPin() != null

  /** FR-003: sets a new PIN without the old one, but never while an alarm rings. */
  fun setPin(pin: String) {
    synchronized(LOCK) {
      if (!PinHash.isValid(pin)) throw AlarmCoreException(ErrorCode.INVALID_PIN, "the PIN is 4 digits")
      if (ringState() != null) throw AlarmCoreException(ErrorCode.PIN_BUSY, "an alarm is ringing")
      store.saveEmergencyPin(PinHash.create(pin))
      AlarmEvents.onReadinessChanged?.invoke()
    }
  }

  /** Whether the PIN can still end a ring today (005 FR-008); pauses are temporary. */
  fun emergencyUsableToday(): Boolean =
    EmergencyLogic.usableToday(hasPin(), store.emergencyUse(), LocalDate.now())

  /** 005 FR-007..009: returns the result and, when paused, the end of the pause. */
  fun emergencyStop(pin: String): Pair<String, Long?> {
    synchronized(LOCK) {
      val state = ringState() ?: return "stopped" to null
      if (state.alarm.mission.isNone) {
        stop()
        return "stopped" to null
      }
      val now = System.currentTimeMillis()
      val today = LocalDate.now()
      val stored = store.emergencyPin()
      val use = store.emergencyUse()
      when (EmergencyLogic.availability(stored != null, use, today, now)) {
        EmergencyAvailability.NO_PIN -> return "noPin" to null
        EmergencyAvailability.USED_TODAY -> return "usedToday" to null
        EmergencyAvailability.PAUSED -> return "paused" to use.pausedUntil
        EmergencyAvailability.AVAILABLE -> Unit
      }
      if (!PinHash.verify(pin, stored!!)) {
        val next = EmergencyLogic.onWrong(use, now)
        store.saveEmergencyUse(next)
        Log.i(TAG, "emergency stop: wrong PIN (${next.wrongInRow})")
        val paused = next.pausedUntil
        return if (paused != null && paused > now) "paused" to paused else "wrong" to null
      }
      store.saveEmergencyUse(EmergencyLogic.onUsed(today))
      Log.i(TAG, "emergency stop: used")
      val snoozed = store.occurrences()[state.alarm.id]?.snoozeUsed == true
      addRecord(state.alarm, state.scheduledAt, snoozed, "emergency", "off")
      // An escape, not a normal end: no "Are you awake?" check (004 FR-001).
      stop()
      AlarmEvents.onReadinessChanged?.invoke()
      return "stopped" to null
    }
  }

  /** 005 FR-010: the stop is not available and the mission cannot be finished: switch to Math. */
  fun startMathFallback() {
    synchronized(LOCK) {
      val state = ringState() ?: return
      if (state.alarm.mission.isNone || emergencyUsableToday()) {
        throw AlarmCoreException(ErrorCode.MISSION_REQUIRED, "the emergency stop is still available")
      }
      val key = MissionRuntime.keyFor(state.alarm.id, state.scheduledAt)
      if (MissionRuntime.session?.let { it.fallback && it.key == key } == true) return
      Log.i(TAG, "mission fallback: math")
      MissionRuntime.session = MissionSession.fallbackFor(key, System.currentTimeMillis())
      MissionRuntime.onFallback?.invoke()
      AlarmEvents.onRingStateChanged?.invoke(ringState()?.toMap())
    }
  }

  /** Math finished in the ring screen (contracts/alarm-core-missions.md). */
  fun completeMission() {
    synchronized(LOCK) {
      val state = ringState()
      if (state == null || state.mission?.get("type") != "math") {
        throw AlarmCoreException(ErrorCode.MISSION_REQUIRED, "no math mission is ringing")
      }
      finishRing()
    }
  }

  /**
   * Hold-to-stop from a ring screen: for an alarm without a mission it is the normal end
   * (the check may follow); for a mission alarm it is the emergency stop (no check).
   */
  fun stopFromUser() {
    synchronized(LOCK) {
      val state = ringState() ?: return
      if (state.alarm.mission.isNone) finishRing() else stop()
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

/** What a system-alarm trigger led to: a ring to start, or a check to show (004). */
data class TriggerResult(val ring: RingState? = null, val check: AwakeCheck? = null)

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
  /** 005: 'available' | 'usedToday' | 'noPin' | 'paused' | 'none' (no mission). */
  val emergency: String = "none",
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
      "emergency" to emergency,
    )
}
