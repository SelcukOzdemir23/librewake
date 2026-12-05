package app.librewake.alarmcore

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** 002 research R3 profile matching (T004). */
class ManufacturersTest {
  @Test
  fun pocoAndRedmiAreXiaomi() {
    // Reference phone: Build.MANUFACTURER="Xiaomi", Build.BRAND="POCO".
    assertEquals("xiaomi", Manufacturers.match("Xiaomi", "POCO")?.family)
    assertEquals("xiaomi", Manufacturers.match("Xiaomi", "Redmi")?.family)
    assertEquals("xiaomi", Manufacturers.match(null, "poco")?.family)
  }

  @Test
  fun otherFamilies() {
    assertEquals("huawei", Manufacturers.match("HUAWEI", "HONOR")?.family)
    assertEquals("oppo", Manufacturers.match("OnePlus", "OnePlus")?.family)
    assertEquals("oppo", Manufacturers.match("realme", "realme")?.family)
    assertEquals("vivo", Manufacturers.match("vivo", "vivo")?.family)
  }

  @Test
  fun unknownManufacturerHasNoProfile() {
    assertNull(Manufacturers.match("Google", "google"))
    assertNull(Manufacturers.match("samsung", "samsung"))
    assertNull(Manufacturers.match(null, null))
  }

  @Test
  fun xiaomiHasAutostartAndBatteryScreens() {
    val p = Manufacturers.match("Xiaomi", "POCO")!!
    assertTrue(p.autostart.isNotEmpty())
    assertTrue(p.battery.isNotEmpty())
  }

  @Test
  fun xiaomiChecksLockScreenAndBackgroundPopupOps() {
    val p = Manufacturers.match("Xiaomi", "POCO")!!
    assertTrue(p.otherPermissions.isNotEmpty())
    assertEquals(listOf(10020, 10021), p.ringScreenOps)
    // Other families declare no ops, so the lock-screen item does not apply to them.
    assertTrue(Manufacturers.match("vivo", "vivo")!!.ringScreenOps.isEmpty())
  }
}
