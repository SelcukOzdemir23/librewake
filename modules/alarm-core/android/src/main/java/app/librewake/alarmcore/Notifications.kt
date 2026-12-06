package app.librewake.alarmcore

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.UserManager
import android.text.format.DateFormat
import androidx.core.app.NotificationCompat
import java.util.Date

/** Notification channels and builders; all text comes from string resources (TR/EN). */
object Notifications {
  const val CHANNEL_RING = "librewake_ring"
  const val CHANNEL_STATUS = "librewake_status"
  const val CHANNEL_CHECK = "librewake_check"
  const val ID_RING = 1
  const val ID_SNOOZED = 2
  const val ID_CHECK = 3
  private const val ID_CHECK_UNANSWERED = 4
  private const val ID_MISSED_BASE = 100

  fun ensureChannels(context: Context) {
    val manager = context.getSystemService(NotificationManager::class.java)
    val ring =
      NotificationChannel(
          CHANNEL_RING,
          context.getString(R.string.channel_ring),
          NotificationManager.IMPORTANCE_HIGH,
        )
        .apply {
          description = context.getString(R.string.channel_ring_desc)
          // Sound and vibration come from RingService, not the notification.
          setSound(null, null)
          enableVibration(false)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
    val status =
      NotificationChannel(
          CHANNEL_STATUS,
          context.getString(R.string.channel_status),
          NotificationManager.IMPORTANCE_DEFAULT,
        )
        .apply {
          description = context.getString(R.string.channel_status_desc)
          setSound(null, null)
        }
    val check =
      NotificationChannel(
          CHANNEL_CHECK,
          context.getString(R.string.channel_check),
          NotificationManager.IMPORTANCE_HIGH,
        )
        .apply {
          description = context.getString(R.string.channel_check_desc)
          // The one chime comes from CheckChime on the alarm stream (004 research R3).
          setSound(null, null)
          enableVibration(false)
          lockscreenVisibility = Notification.VISIBILITY_PUBLIC
        }
    manager.createNotificationChannels(listOf(ring, status, check))
  }

  fun formatTime(context: Context, epochMs: Long): String =
    DateFormat.getTimeFormat(context).format(Date(epochMs))

  fun formatTime(context: Context, hour: Int, minute: Int): String {
    val cal = java.util.Calendar.getInstance()
    cal.set(java.util.Calendar.HOUR_OF_DAY, hour)
    cal.set(java.util.Calendar.MINUTE, minute)
    return DateFormat.getTimeFormat(context).format(cal.time)
  }

  /** The ring screen to open: the React one, or the native one before first unlock. */
  fun ringActivityIntent(context: Context): Intent {
    val unlocked = context.getSystemService(UserManager::class.java).isUserUnlocked
    val target = if (unlocked) RingActivity::class.java else LockedRingActivity::class.java
    return Intent(context, target)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
  }

  fun ring(context: Context, state: RingState): Notification {
    val open =
      PendingIntent.getActivity(
        context,
        0,
        ringActivityIntent(context),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    val time = formatTime(context, state.alarm.hour, state.alarm.minute)
    return NotificationCompat.Builder(context, CHANNEL_RING)
      .setSmallIcon(R.drawable.ic_lw_alarm)
      .setContentTitle(context.getString(R.string.ring_title, time))
      .setContentText(state.alarm.label.ifBlank { context.getString(R.string.ring_text) })
      .setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setAutoCancel(false)
      .setContentIntent(open)
      .setFullScreenIntent(open, true)
      .build()
  }

  /**
   * Design pass 2026-12-06: once a ring screen is visible, the same ongoing notification is
   * re-posted on the quiet status channel, so Android drops the heads-up banner that would
   * otherwise sit over the screen. The service stays in the foreground with it.
   */
  fun quietRing(context: Context) {
    val state = AlarmEngine(context).ringState() ?: return
    if (state.state != OccurrenceState.RINGING) return
    val open =
      PendingIntent.getActivity(
        context,
        0,
        ringActivityIntent(context),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    val time = formatTime(context, state.alarm.hour, state.alarm.minute)
    val notification =
      NotificationCompat.Builder(context, CHANNEL_STATUS)
        .setSmallIcon(R.drawable.ic_lw_alarm)
        .setContentTitle(context.getString(R.string.ring_title, time))
        .setContentText(state.alarm.label.ifBlank { context.getString(R.string.ring_text) })
        .setCategory(NotificationCompat.CATEGORY_ALARM)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setSilent(true)
        .setContentIntent(open)
        .build()
    notify(context, ID_RING, notification)
  }

  /** FR-014: while snoozed, show when it rings again. */
  fun showSnoozed(context: Context, until: Long) {
    val open =
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        PendingIntent.getActivity(context, 1, it, PendingIntent.FLAG_IMMUTABLE)
      }
    val notification =
      NotificationCompat.Builder(context, CHANNEL_STATUS)
        .setSmallIcon(R.drawable.ic_lw_alarm)
        .setContentTitle(context.getString(R.string.snoozed_title, formatTime(context, until)))
        .setContentText(context.getString(R.string.snoozed_text))
        .setOngoing(true)
        .setContentIntent(open)
        .build()
    notify(context, ID_SNOOZED, notification)
  }

  fun clearSnoozed(context: Context) {
    context.getSystemService(NotificationManager::class.java).cancel(ID_SNOOZED)
  }

  fun showMissed(context: Context, alarm: Alarm) {
    val notification =
      NotificationCompat.Builder(context, CHANNEL_STATUS)
        .setSmallIcon(R.drawable.ic_lw_alarm)
        .setContentTitle(
          context.getString(R.string.missed_title, formatTime(context, alarm.hour, alarm.minute))
        )
        .setContentText(context.getString(R.string.missed_text))
        .setAutoCancel(true)
        .build()
    notify(context, ID_MISSED_BASE + (alarm.id.hashCode() and 0xFFFF), notification)
  }

  // --- 004: "Are you awake?" check ---

  fun checkActivityIntent(context: Context): Intent =
    Intent(context, CheckActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)

  /** FR-002: a quiet notice of when the check comes. */
  fun showCheckPending(context: Context, dueAt: Long) {
    val notification =
      NotificationCompat.Builder(context, CHANNEL_STATUS)
        .setSmallIcon(R.drawable.ic_lw_alarm)
        .setContentTitle(context.getString(R.string.check_pending_title, formatTime(context, dueAt)))
        .setContentText(context.getString(R.string.check_pending_text))
        .setOngoing(true)
        .build()
    notify(context, ID_CHECK, notification)
  }

  /** FR-003: the check over the lock screen through a full-screen intent. */
  fun showCheck(context: Context) {
    val open =
      PendingIntent.getActivity(
        context,
        2,
        checkActivityIntent(context),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    val notification =
      NotificationCompat.Builder(context, CHANNEL_CHECK)
        .setSmallIcon(R.drawable.ic_lw_alarm)
        .setContentTitle(context.getString(R.string.check_showing_title))
        .setContentText(context.getString(R.string.check_showing_text))
        .setCategory(NotificationCompat.CATEGORY_ALARM)
        .setPriority(NotificationCompat.PRIORITY_MAX)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setOngoing(true)
        .setContentIntent(open)
        .setFullScreenIntent(open, true)
        .build()
    notify(context, ID_CHECK, notification)
  }

  /** Like [quietRing]: once the check screen shows, drop its heads-up banner. */
  fun quietCheck(context: Context) {
    val open =
      PendingIntent.getActivity(
        context,
        2,
        checkActivityIntent(context),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    val notification =
      NotificationCompat.Builder(context, CHANNEL_STATUS)
        .setSmallIcon(R.drawable.ic_lw_alarm)
        .setContentTitle(context.getString(R.string.check_showing_title))
        .setContentText(context.getString(R.string.check_showing_text))
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setSilent(true)
        .setContentIntent(open)
        .build()
    notify(context, ID_CHECK, notification)
  }

  fun clearCheck(context: Context) {
    context.getSystemService(NotificationManager::class.java).cancel(ID_CHECK)
  }

  /** FR-010: three unanswered checks ended the alarm. */
  fun showCheckUnanswered(context: Context) {
    clearCheck(context)
    val notification =
      NotificationCompat.Builder(context, CHANNEL_STATUS)
        .setSmallIcon(R.drawable.ic_lw_alarm)
        .setContentTitle(context.getString(R.string.check_unanswered_title))
        .setContentText(context.getString(R.string.check_unanswered_text))
        .setAutoCancel(true)
        .build()
    notify(context, ID_CHECK_UNANSWERED, notification)
  }

  private fun notify(context: Context, id: Int, notification: Notification) {
    ensureChannels(context)
    try {
      context.getSystemService(NotificationManager::class.java).notify(id, notification)
    } catch (e: SecurityException) {
      // Notification permission is missing; PermissionNotice tells the user (FR-025).
    }
  }
}
