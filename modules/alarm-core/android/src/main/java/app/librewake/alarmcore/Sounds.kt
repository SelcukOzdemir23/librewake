package app.librewake.alarmcore

import org.json.JSONArray
import org.json.JSONObject

/** An own sound the user added (006 data model OwnSound); the file is LibreWake's copy. */
data class OwnSound(val id: String, val name: String, val file: String) {
  fun toJson(): JSONObject = JSONObject().put("id", id).put("name", name).put("file", file)

  fun toMap(): Map<String, Any?> = mapOf("id" to id, "name" to name)

  companion object {
    fun fromJson(o: JSONObject) = OwnSound(o.getString("id"), o.getString("name"), o.getString("file"))
  }
}

/** Where a sound plays from: a bundled raw resource, or an own sound's file. */
sealed class SoundSource {
  data class Bundled(val id: String) : SoundSource()

  data class File(val path: String) : SoundSource()
}

/** Pure rules for alarm sounds (006 FR-001, FR-005..007). */
object Sounds {
  const val CLASSIC = "classic"
  val BUNDLED = listOf(CLASSIC, "rising", "chime", "pulse", "bright", "calm")
  const val OWN_PREFIX = "own:"
  const val MAX_OWN = 10
  const val MAX_BYTES = 20L * 1024 * 1024
  const val MAX_NAME = 60
  private val OWN_ID = Regex("^[A-Za-z0-9-]{1,64}$")

  fun isValid(sound: String): Boolean =
    sound in BUNDLED || (sound.startsWith(OWN_PREFIX) && OWN_ID.matches(sound.removePrefix(OWN_PREFIX)))

  fun ownId(sound: String): String? = sound.takeIf { it.startsWith(OWN_PREFIX) }?.removePrefix(OWN_PREFIX)

  /** The source to try first; [Sounds.CLASSIC] when an own sound no longer exists. */
  fun resolve(sound: String, library: List<OwnSound>): SoundSource {
    if (sound in BUNDLED) return SoundSource.Bundled(sound)
    val own = ownId(sound)?.let { id -> library.firstOrNull { it.id == id } }
    return if (own != null) SoundSource.File(own.file) else SoundSource.Bundled(CLASSIC)
  }

  /** A display name from a file name: without the extension, trimmed to 60 characters. */
  fun displayName(fileName: String): String {
    val base = fileName.substringAfterLast('/').substringBeforeLast('.').trim()
    return base.ifEmpty { "Sound" }.take(MAX_NAME)
  }

  /** Checks the import limits before copying; throws the matching error (FR-005). */
  fun checkImport(library: List<OwnSound>, sizeBytes: Long) {
    if (library.size >= MAX_OWN) throw AlarmCoreException(ErrorCode.SOUND_LIMIT, "at most $MAX_OWN own sounds")
    if (sizeBytes > MAX_BYTES) throw AlarmCoreException(ErrorCode.SOUND_TOO_BIG, "larger than 20 MB")
    if (sizeBytes <= 0) throw AlarmCoreException(ErrorCode.SOUND_INVALID, "empty file")
  }

  /** FR-006: alarms that used a removed own sound switch to Classic. */
  fun afterRemove(alarms: List<Alarm>, id: String): List<Alarm> =
    alarms.map { if (ownId(it.sound) == id) it.copy(sound = CLASSIC) else it }

  fun libraryToJson(list: List<OwnSound>): String = JSONArray(list.map { it.toJson() }).toString()

  fun libraryFromJson(raw: String?): List<OwnSound> {
    if (raw == null) return emptyList()
    val a = JSONArray(raw)
    return (0 until a.length()).map { OwnSound.fromJson(a.getJSONObject(it)) }
  }
}
