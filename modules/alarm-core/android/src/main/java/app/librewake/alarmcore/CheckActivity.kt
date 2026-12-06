package app.librewake.alarmcore

import android.app.Activity
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.ceil

/**
 * The "Are you awake?" check (004 FR-004..007, DESIGN.md §5): one question, a countdown
 * number, one primary button. Native so it shows with the app closed and before unlock.
 * At zero it only waits: the engine's own trigger rings again, and this screen closes as
 * soon as the check is no longer showing.
 */
class CheckActivity : Activity() {
  private val handler = Handler(Looper.getMainLooper())
  private lateinit var engine: AlarmEngine
  private lateinit var countdown: TextView
  private var deadline = 0L
  private var lastAnnounced = -1

  private val tick =
    object : Runnable {
      override fun run() {
        val left = secondsLeft()
        countdown.text = getString(R.string.check_seconds, left)
        countdown.contentDescription = getString(R.string.check_seconds_a11y, left)
        // FR-014: announce at sensible steps, not every second.
        if (left % ANNOUNCE_EVERY == 0 && left != lastAnnounced && left > 0) {
          lastAnnounced = left
          countdown.announceForAccessibility(countdown.contentDescription)
        }
        // Answered elsewhere, timed out into a re-ring, or replaced by another alarm.
        if (engine.awakeCheck()?.state != CheckState.SHOWING) {
          finish()
          return
        }
        handler.postDelayed(this, TICK_MS)
      }
    }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setShowWhenLocked(true)
    setTurnScreenOn(true)
    engine = AlarmEngine(this)
    val check = engine.awakeCheck()
    val end = check?.deadline
    if (check == null || check.state != CheckState.SHOWING || end == null) {
      finish()
      return
    }
    deadline = end
    RingUi.register(this)
    setContentView(buildView())
    handler.post(tick)
  }

  override fun onResume() {
    super.onResume()
    Notifications.quietCheck(this)
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    RingUi.unregister(this)
    super.onDestroy()
  }

  @Deprecated("Back would hide the question without answering it")
  override fun onBackPressed() = Unit

  private fun secondsLeft(): Int =
    ceil((deadline - System.currentTimeMillis()).coerceAtLeast(0) / 1000.0).toInt()

  private fun dp(value: Float) =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, resources.displayMetrics)

  private fun font(file: String): Typeface =
    try {
      Typeface.createFromAsset(assets, "fonts/$file.ttf")
    } catch (e: RuntimeException) {
      Typeface.DEFAULT_BOLD
    }

  private fun buildView(): View {
    val pad = dp(20f).toInt()
    val root =
      LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setBackgroundColor(getColor(R.color.lw_bg))
        setPadding(pad, dp(96f).toInt(), pad, dp(32f).toInt())
      }
    root.addView(
      TextView(this).apply {
        text = getString(R.string.check_question)
        typeface = font("Archivo-SemiCondensed-SemiBold")
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 28f)
        setTextColor(getColor(R.color.lw_ink))
        isAccessibilityHeading = true
      }
    )
    countdown =
      TextView(this).apply {
        typeface = font("Archivo-ExtraCondensed-ExtraBold")
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 96f)
        setTextColor(getColor(R.color.lw_ink))
        setPadding(0, dp(24f).toInt(), 0, 0)
      }
    root.addView(countdown)
    root.addView(
      TextView(this).apply {
        text = getString(R.string.check_hint, (AwakeCheckLogic.COUNTDOWN_MS / 1000).toInt())
        typeface = font("Archivo-Regular")
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
        setTextColor(getColor(R.color.lw_ink_dim))
      }
    )
    root.addView(View(this), LinearLayout.LayoutParams(0, 0, 1f))
    root.addView(
      TextView(this).apply {
        text = getString(R.string.check_confirm)
        typeface = font("Archivo-SemiBold")
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
        setTextColor(getColor(R.color.lw_bg))
        gravity = Gravity.CENTER
        isClickable = true
        isFocusable = true
        accessibilityDelegate =
          object : View.AccessibilityDelegate() {
            override fun onInitializeAccessibilityNodeInfo(
              host: View,
              info: android.view.accessibility.AccessibilityNodeInfo,
            ) {
              super.onInitializeAccessibilityNodeInfo(host, info)
              info.className = "android.widget.Button"
            }
          }
        background =
          GradientDrawable().apply {
            cornerRadius = dp(12f)
            setColor(getColor(R.color.lw_ink))
          }
        setOnClickListener { confirm() }
      },
      LinearLayout.LayoutParams(-1, dp(56f).toInt()),
    )
    return root
  }

  private fun confirm() {
    engine.confirmCheck()
    finish()
  }

  companion object {
    private const val TICK_MS = 500L
    private const val ANNOUNCE_EVERY = 15
  }
}
