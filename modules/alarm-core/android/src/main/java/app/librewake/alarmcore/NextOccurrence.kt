package app.librewake.alarmcore

import java.time.LocalTime
import java.time.ZonedDateTime

/**
 * Next wall-clock occurrence strictly after [now] (research R4).
 *
 * [ZonedDateTime.of] resolves DST the way the spec wants: a time inside a gap moves forward
 * by the gap length, and a time inside an overlap keeps the earlier offset (rings once).
 * The TypeScript twin in src/features/alarm/nextOccurrence.ts passes the same fixtures.
 */
object NextOccurrence {
  fun next(hour: Int, minute: Int, repeatDays: List<Int>, now: ZonedDateTime): ZonedDateTime {
    val today = now.toLocalDate()
    for (offset in 0L..7L) {
      val date = today.plusDays(offset)
      if (repeatDays.isNotEmpty() && date.dayOfWeek.value !in repeatDays) continue
      val candidate = ZonedDateTime.of(date, LocalTime.of(hour, minute), now.zone)
      if (candidate.isAfter(now)) return candidate
    }
    throw IllegalStateException("No occurrence for $hour:$minute within a week")
  }

  fun next(alarm: Alarm, now: ZonedDateTime): ZonedDateTime =
    next(alarm.hour, alarm.minute, alarm.repeatDays, now)
}
