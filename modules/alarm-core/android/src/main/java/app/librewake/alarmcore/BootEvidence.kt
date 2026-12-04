package app.librewake.alarmcore

/**
 * Whether the last phone restart woke the app (002 research R2, FR-011).
 *
 * Manufacturer autostart switches (MIUI) cannot be read, but their effect can be observed:
 * if the boot count moved past every boot our receiver saw, the boot broadcast was not
 * delivered. [firstSeenBootCount] avoids a false alarm right after install.
 */
data class BootEvidence(
  val firstSeenBootCount: Int,
  val receiverBootCount: Int,
  val lastCheckedBootCount: Int,
) {
  /** True when the current boot happened without our boot receiver running. */
  fun autostartFailed(currentBootCount: Int): Boolean =
    currentBootCount > maxOf(receiverBootCount, firstSeenBootCount)

  /** True once a boot broadcast has been received after install. */
  val receivedAnyBoot: Boolean
    get() = receiverBootCount > firstSeenBootCount

  companion object {
    val NONE = BootEvidence(firstSeenBootCount = -1, receiverBootCount = -1, lastCheckedBootCount = -1)

    /** Called on every app start. Initializes [firstSeenBootCount] once. */
    fun onAppStart(evidence: BootEvidence, currentBootCount: Int): BootEvidence =
      if (evidence.firstSeenBootCount < 0) {
        BootEvidence(currentBootCount, currentBootCount, currentBootCount)
      } else {
        evidence.copy(lastCheckedBootCount = currentBootCount)
      }

    /** Called by the boot receiver. */
    fun onBootReceived(evidence: BootEvidence, currentBootCount: Int): BootEvidence =
      if (evidence.firstSeenBootCount < 0) {
        BootEvidence(currentBootCount, currentBootCount, currentBootCount)
      } else {
        evidence.copy(receiverBootCount = currentBootCount)
      }
  }
}
