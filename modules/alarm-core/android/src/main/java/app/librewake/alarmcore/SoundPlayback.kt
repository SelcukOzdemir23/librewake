package app.librewake.alarmcore

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import java.io.File
import java.io.IOException
import java.util.UUID

/** Opens alarm sounds for playback, with Classic as the never-silent fallback (006 FR-007). */
object SoundPlayback {
  /** Explicit ids, so release resource shrinking can never drop a bundled sound. */
  private val RAW =
    mapOf(
      "classic" to R.raw.alarm_default,
      "rising" to R.raw.alarm_rising,
      "chime" to R.raw.alarm_chime,
      "pulse" to R.raw.alarm_pulse,
      "bright" to R.raw.alarm_bright,
      "calm" to R.raw.alarm_calm,
    )

  val ALARM_ATTRIBUTES: AudioAttributes =
    AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

  /** A prepared, looping player for [sound]; Classic if that sound cannot be prepared. */
  fun prepare(context: Context, sound: String, library: List<OwnSound>): MediaPlayer {
    val source = Sounds.resolve(sound, library)
    return tryPrepare(context, source)
      ?: tryPrepare(context, SoundSource.Bundled(Sounds.CLASSIC)).also {
        Log.w(AlarmEngine.TAG, "sound unavailable, playing Classic")
      }
      ?: throw IllegalStateException("the bundled Classic sound cannot be played")
  }

  private fun tryPrepare(context: Context, source: SoundSource): MediaPlayer? {
    val player = MediaPlayer()
    return try {
      when (source) {
        is SoundSource.Bundled -> {
          val res = RAW[source.id] ?: throw IOException("no raw resource for ${source.id}")
          context.resources.openRawResourceFd(res).use { fd ->
            player.setDataSource(fd.fileDescriptor, fd.startOffset, fd.length)
          }
        }
        is SoundSource.File -> player.setDataSource(source.path)
      }
      player.setAudioAttributes(ALARM_ATTRIBUTES)
      player.isLooping = true
      player.prepare()
      player
    } catch (e: IOException) {
      player.release()
      null
    } catch (e: IllegalStateException) {
      player.release()
      null
    } catch (e: IllegalArgumentException) {
      player.release()
      null
    } catch (e: SecurityException) {
      player.release()
      null
    }
  }

  /** Device-protected, so own sounds play before the first unlock (006 FR-005). */
  private fun soundsDir(context: Context): File =
    File(context.createDeviceProtectedStorageContext().filesDir, "sounds").apply { mkdirs() }

  /** Copies the picked file, checks it plays, and returns the new own sound (FR-005). */
  fun import(context: Context, uri: String, name: String, library: List<OwnSound>): OwnSound {
    val parsed = Uri.parse(uri)
    val resolver = context.contentResolver
    val size =
      resolver.openAssetFileDescriptor(parsed, "r")?.use { it.length }
        ?: throw AlarmCoreException(ErrorCode.SOUND_INVALID, "cannot open the file")
    // Unknown length (-1) is checked again on the copied file.
    Sounds.checkImport(library, if (size < 0) 1 else size)
    val id = UUID.randomUUID().toString()
    val target = File(soundsDir(context), id)
    try {
      resolver.openInputStream(parsed)?.use { input -> target.outputStream().use { input.copyTo(it) } }
        ?: throw IOException("no input stream")
    } catch (e: IOException) {
      target.delete()
      throw AlarmCoreException(ErrorCode.SOUND_INVALID, "could not copy the file", e)
    }
    if (target.length() > Sounds.MAX_BYTES) {
      target.delete()
      throw AlarmCoreException(ErrorCode.SOUND_TOO_BIG, "larger than 20 MB")
    }
    val check = tryPrepare(context, SoundSource.File(target.absolutePath))
    if (check == null) {
      target.delete()
      throw AlarmCoreException(ErrorCode.SOUND_INVALID, "not a playable sound")
    }
    check.release()
    return OwnSound(id, Sounds.displayName(name), target.absolutePath)
  }

  fun deleteFile(sound: OwnSound) {
    File(sound.file).delete()
  }
}

/** One short preview at a time, on the alarm stream (006 FR-003). */
object SoundPreview {
  private const val MAX_MS = 5_000L
  private const val VOLUME = 0.7f
  private val handler = Handler(Looper.getMainLooper())
  private var player: MediaPlayer? = null
  private val stopper = Runnable { stop() }

  fun play(context: Context, sound: String, library: List<OwnSound>) {
    handler.post {
      stop()
      val p = SoundPlayback.prepare(context, sound, library)
      p.setVolume(VOLUME, VOLUME)
      p.start()
      player = p
      handler.postDelayed(stopper, MAX_MS)
    }
  }

  fun stop() {
    handler.removeCallbacks(stopper)
    player?.let {
      try {
        it.stop()
      } catch (e: IllegalStateException) {
        // Never started; release below is still safe.
      }
      it.release()
    }
    player = null
  }
}
