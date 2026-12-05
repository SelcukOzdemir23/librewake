package app.librewake.alarmcore

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Settings

/** One settings screen to try: a component plus optional string extras. */
data class Screen(val pkg: String, val cls: String, val extras: Map<String, String> = emptyMap())

/** A manufacturer family that restricts background starts (002 research R3). */
data class ManufacturerProfile(
  val family: String,
  val matches: List<String>,
  val autostart: List<Screen>,
  val battery: List<Screen>,
  /** MIUI "Other permissions": show on lock screen, background pop-ups (002 T033). */
  val otherPermissions: List<Screen> = emptyList(),
  /** Manufacturer app-op codes that must be allowed for the ring screen to show. */
  val ringScreenOps: List<Int> = emptyList(),
)

object Manufacturers {
  const val MIUI_OP_SHOW_WHEN_LOCKED = 10020
  const val MIUI_OP_BACKGROUND_START = 10021

  private const val PKG = "\$PKG"
  private const val LABEL = "\$LABEL"

  val PROFILES =
    listOf(
      ManufacturerProfile(
        family = "xiaomi",
        matches = listOf("xiaomi", "redmi", "poco"),
        // Verified on POCO C40 / MIUI 13.
        autostart =
          listOf(
            Screen(
              "com.miui.securitycenter",
              "com.miui.permcenter.autostart.AutoStartManagementActivity",
            )
          ),
        battery =
          listOf(
            Screen(
              "com.miui.powerkeeper",
              "com.miui.powerkeeper.ui.HiddenAppsConfigActivity",
              mapOf("package_name" to PKG, "package_label" to LABEL),
            )
          ),
        otherPermissions =
          listOf(
            Screen(
              "com.miui.securitycenter",
              "com.miui.permcenter.permissions.PermissionsEditorActivity",
              mapOf("extra_pkgname" to PKG),
            )
          ),
        // 10020 show on lock screen, 10021 start activities from background (verified on MIUI 13).
        ringScreenOps = listOf(MIUI_OP_SHOW_WHEN_LOCKED, MIUI_OP_BACKGROUND_START),
      ),
      ManufacturerProfile(
        family = "huawei",
        matches = listOf("huawei", "honor"),
        autostart =
          listOf(
            Screen(
              "com.huawei.systemmanager",
              "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity",
            ),
            Screen("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity"),
          ),
        battery = emptyList(),
      ),
      ManufacturerProfile(
        family = "oppo",
        matches = listOf("oppo", "realme", "oneplus"),
        autostart =
          listOf(
            Screen(
              "com.coloros.safecenter",
              "com.coloros.safecenter.permission.startup.StartupAppListActivity",
            ),
            Screen(
              "com.oplus.safecenter",
              "com.oplus.safecenter.permission.startup.StartupAppListActivity",
            ),
          ),
        battery = emptyList(),
      ),
      ManufacturerProfile(
        family = "vivo",
        matches = listOf("vivo"),
        autostart =
          listOf(
            Screen(
              "com.vivo.permissionmanager",
              "com.vivo.permissionmanager.activity.BgStartUpManagerActivity",
            )
          ),
        battery = emptyList(),
      ),
    )

  /** The profile for this phone, matched on manufacturer and brand; null if unknown. */
  fun match(manufacturer: String?, brand: String?): ManufacturerProfile? {
    val keys = listOfNotNull(manufacturer, brand).map { it.lowercase() }
    return PROFILES.firstOrNull { profile -> keys.any { key -> profile.matches.any { key.contains(it) } } }
  }

  fun intentFor(screen: Screen, packageName: String, label: String): Intent =
    Intent()
      .setComponent(ComponentName(screen.pkg, screen.cls))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      .apply {
        screen.extras.forEach { (k, v) ->
          putExtra(k, v.replace(PKG, packageName).replace(LABEL, label))
        }
      }

  /** First screen that resolves on this phone, or null (caller falls back to app details). */
  fun firstResolvable(context: Context, screens: List<Screen>): Intent? {
    val label = context.applicationInfo.loadLabel(context.packageManager).toString()
    return screens
      .map { intentFor(it, context.packageName, label) }
      .firstOrNull { it.resolveActivity(context.packageManager) != null }
  }

  fun appDetails(context: Context): Intent =
    Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
}
