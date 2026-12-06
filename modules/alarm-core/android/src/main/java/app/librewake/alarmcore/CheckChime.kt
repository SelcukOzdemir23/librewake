package app.librewake.alarmcore

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/**
 * 004 FR-006: one short sound and one short vibration when the check appears, on the alarm
 * stream so silent mode does not hide it. Never loops. Skipped during a call (as the ring).
 */
object CheckChime {
  private const val SOUND_MS = 2_000L
  private const val VIBRATION_MS = 400L
  private const val VOLUME = 0.6f

  /** Plays, then calls [done] (the receiver's goAsync finish) once released. */
  fun play(context: Context, done: () -> Unit) {
    vibrate(context)
    val audio = context.getSystemService(AudioManager::class.java)
    if (audio.mode == AudioManager.MODE_IN_CALL || audio.mode == AudioManager.MODE_IN_COMMUNICATION) {
      done()
      return
    }
    val player = MediaPlayer()
    try {
      context.resources.openRawResourceFd(R.raw.alarm_default).use { fd ->
        player.setDataSource(fd.fileDescriptor, fd.startOffset, fd.length)
      }
      player.setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
          .build()
      )
      player.setVolume(VOLUME, VOLUME)
      player.prepare()
      player.start()
    } catch (e: java.io.IOException) {
      // The screen and notification still show the check; only the chime is lost.
      player.release()
      done()
      return
    } catch (e: IllegalStateException) {
      player.release()
      done()
      return
    }
    Handler(Looper.getMainLooper()).postDelayed(
      {
        try {
          player.stop()
        } catch (e: IllegalStateException) {
          // Already stopped; release below is still safe.
        }
        player.release()
        done()
      },
      SOUND_MS,
    )
  }

  private fun vibrate(context: Context) {
    val vibrator =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        context.getSystemService(VibratorManager::class.java).defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
      }
    val effect = VibrationEffect.createOneShot(VIBRATION_MS, VibrationEffect.DEFAULT_AMPLITUDE)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      vibrator.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM))
    } else {
      @Suppress("DEPRECATION")
      vibrator.vibrate(effect, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build())
    }
  }
}
