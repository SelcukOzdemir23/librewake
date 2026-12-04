package app.librewake.alarmcore

import java.io.File
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.ZonedDateTime
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Runs the shared fixtures in specs/001-alarm-core/contracts (also used by Jest). */
class NextOccurrenceTest {
  private val fixtures: JSONObject by lazy {
    val dir = System.getProperty("fixturesDir") ?: error("fixturesDir system property missing")
    JSONObject(File(dir, "next-occurrence.fixtures.json").readText())
  }

  @Test
  fun sharedFixtures() {
    val cases = fixtures.getJSONArray("cases")
    assertTrue("fixtures must not be empty", cases.length() > 0)
    for (i in 0 until cases.length()) {
      val c = cases.getJSONObject(i)
      val zone = ZoneId.of(c.getString("zone"))
      val now = ZonedDateTime.of(LocalDateTime.parse(c.getString("now")), zone)
      val alarm = c.getJSONObject("alarm")
      val days = alarm.getJSONArray("repeatDays")
      val result =
        NextOccurrence.next(
          alarm.getInt("hour"),
          alarm.getInt("minute"),
          (0 until days.length()).map { days.getInt(it) },
          now,
        )
      val name = c.getString("name")
      assertEquals(name, LocalDateTime.parse(c.getString("expected")), result.toLocalDateTime())
      if (c.has("expectedOffset")) {
        assertEquals(name, c.getString("expectedOffset"), result.offset.id)
      }
    }
  }
}
