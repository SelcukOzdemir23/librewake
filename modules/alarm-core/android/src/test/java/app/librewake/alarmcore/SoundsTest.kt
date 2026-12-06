package app.librewake.alarmcore

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

/** 006 data model: Alarm.sound, OwnSound limits, never-silent fallback. */
class SoundsTest {
  private val own = OwnSound("abc-123", "Morning song", "/data/sounds/abc-123")

  private fun expectCode(code: ErrorCode, block: () -> Unit) {
    try {
      block()
      fail("expected $code")
    } catch (e: AlarmCoreException) {
      assertEquals(code, e.code)
    }
  }

  @Test
  fun sixBundledSoundsAndOwnIdsAreValid() {
    assertEquals(6, Sounds.BUNDLED.size)
    Sounds.BUNDLED.forEach { assertTrue(Sounds.isValid(it)) }
    assertTrue(Sounds.isValid("own:abc-123"))
    assertFalse(Sounds.isValid("own:"))
    assertFalse(Sounds.isValid("own:../x"))
    assertFalse(Sounds.isValid("siren"))
  }

  @Test
  fun aMissingOwnSoundResolvesToClassic() {
    assertEquals(SoundSource.Bundled("chime"), Sounds.resolve("chime", emptyList()))
    assertEquals(SoundSource.File(own.file), Sounds.resolve("own:abc-123", listOf(own)))
    assertEquals(SoundSource.Bundled(Sounds.CLASSIC), Sounds.resolve("own:gone", listOf(own)))
  }

  @Test
  fun importLimits() {
    Sounds.checkImport(emptyList(), 5_000_000)
    expectCode(ErrorCode.SOUND_TOO_BIG) { Sounds.checkImport(emptyList(), Sounds.MAX_BYTES + 1) }
    expectCode(ErrorCode.SOUND_INVALID) { Sounds.checkImport(emptyList(), 0) }
    val full = (1..10).map { own.copy(id = "id$it") }
    expectCode(ErrorCode.SOUND_LIMIT) { Sounds.checkImport(full, 1_000) }
  }

  @Test
  fun displayNameDropsTheExtensionAndIsCapped() {
    assertEquals("Morning song", Sounds.displayName("Morning song.mp3"))
    assertEquals(60, Sounds.displayName("x".repeat(80) + ".ogg").length)
    assertEquals("Sound", Sounds.displayName(".mp3"))
  }

  @Test
  fun removingAnOwnSoundSwitchesItsAlarmsToClassic() {
    val a = Alarm("a", 7, 0, "", emptyList(), 5, true, 1L, sound = "own:abc-123")
    val b = Alarm("b", 8, 0, "", emptyList(), 5, true, 2L, sound = "chime")
    val after = Sounds.afterRemove(listOf(a, b), "abc-123")
    assertEquals(Sounds.CLASSIC, after[0].sound)
    assertEquals("chime", after[1].sound)
  }

  @Test
  fun libraryRoundTrip() {
    assertEquals(listOf(own), Sounds.libraryFromJson(Sounds.libraryToJson(listOf(own))))
  }
}
