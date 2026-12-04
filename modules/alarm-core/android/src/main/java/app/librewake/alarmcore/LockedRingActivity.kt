package app.librewake.alarmcore

import android.annotation.SuppressLint
import android.app.Activity
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Native ring screen used before the first unlock after a reboot (research R6, Direct
 * Boot), when the React runtime may not be able to start. Same behavior as the React
 * screen: time, label, 1.5 s hold-to-stop, snooze if available. Colors from token resources.
 */
class LockedRingActivity : Activity() {
  private val handler = Handler(Looper.getMainLooper())
  private lateinit var engine: AlarmEngine
  private lateinit var fill: View
  private var holdStart = 0L

  private val holdTick =
    object : Runnable {
      override fun run() {
        val progress = ((System.currentTimeMillis() - holdStart).toFloat() / HOLD_MS).coerceIn(0f, 1f)
        fill.scaleX = progress
        if (progress >= 1f) stopAlarm() else handler.postDelayed(this, FRAME_MS)
      }
    }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setShowWhenLocked(true)
    setTurnScreenOn(true)
    engine = AlarmEngine(this)
    val state = engine.ringState()
    if (state == null) {
      finish()
      return
    }
    RingUi.register(this)
    setContentView(buildView(state))
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    RingUi.unregister(this)
    super.onDestroy()
  }

  @Deprecated("Back is intentionally ignored while an alarm rings")
  override fun onBackPressed() = Unit

  private fun color(id: Int) = getColor(id)

  private fun dp(value: Float) =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, resources.displayMetrics)

  private fun font(file: String): Typeface =
    try {
      Typeface.createFromAsset(assets, "fonts/$file.ttf")
    } catch (e: RuntimeException) {
      Typeface.DEFAULT_BOLD
    }

  @SuppressLint("ClickableViewAccessibility")
  private fun buildView(state: RingState): View {
    val pad = dp(20f).toInt()
    val root =
      LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setBackgroundColor(color(R.color.lw_bg))
        setPadding(pad, dp(56f).toInt(), pad, pad)
      }

    root.addView(
      TextView(this).apply {
        text = Notifications.formatTime(context, state.alarm.hour, state.alarm.minute)
        typeface = font("Archivo-Condensed-ExtraBold")
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 64f)
        setTextColor(color(R.color.lw_ink))
      }
    )
    if (state.alarm.label.isNotBlank()) {
      root.addView(
        TextView(this).apply {
          text = state.alarm.label
          typeface = font("Archivo-SemiCondensed-SemiBold")
          setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
          setTextColor(color(R.color.lw_ink))
        }
      )
    }
    root.addView(View(this), LinearLayout.LayoutParams(0, 0, 1f))

    val minutes = state.alarm.snoozeMinutes
    if (state.snoozeAvailable && minutes != null) {
      root.addView(
        TextView(this).apply {
          text = getString(R.string.locked_snooze, minutes)
          typeface = font("Archivo-SemiBold")
          setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
          setTextColor(color(R.color.lw_ink))
          gravity = Gravity.CENTER
          minHeight = dp(52f).toInt()
          background =
            GradientDrawable().apply {
              cornerRadius = dp(12f)
              setStroke(dp(2f).toInt(), color(R.color.lw_ink))
            }
          setOnClickListener { snoozeAlarm() }
        },
        LinearLayout.LayoutParams(-1, -2).apply { bottomMargin = dp(32f).toInt() },
      )
    }

    root.addView(buildHoldButton(), LinearLayout.LayoutParams(-1, dp(64f).toInt()))
    return root
  }

  @SuppressLint("ClickableViewAccessibility")
  private fun buildHoldButton(): View {
    val radius = dp(12f)
    val button =
      object : FrameLayout(this) {
        // Screen readers activate with a click: that counts as a completed hold.
        override fun performClick(): Boolean {
          super.performClick()
          stopAlarm()
          return true
        }
      }
    button.background =
      GradientDrawable().apply {
        cornerRadius = radius
        setColor(color(R.color.lw_ink))
      }
    button.clipToOutline = true
    button.contentDescription = getString(R.string.locked_hold_a11y)
    button.accessibilityDelegate =
      object : View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
          super.onInitializeAccessibilityNodeInfo(host, info)
          info.className = "android.widget.Button"
          info.isClickable = true
        }
      }
    fill =
      View(this).apply {
        setBackgroundColor(color(R.color.lw_ink_dim))
        pivotX = 0f
        scaleX = 0f
      }
    button.addView(fill, FrameLayout.LayoutParams(-1, -1))
    button.addView(
      TextView(this).apply {
        text = getString(R.string.locked_hold)
        typeface = font("Archivo-SemiBold")
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
        setTextColor(color(R.color.lw_bg))
        gravity = Gravity.CENTER
        importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      },
      FrameLayout.LayoutParams(-1, -1),
    )
    button.setOnTouchListener { _, event ->
      when (event.actionMasked) {
        MotionEvent.ACTION_DOWN -> {
          holdStart = System.currentTimeMillis()
          handler.post(holdTick)
        }
        MotionEvent.ACTION_UP,
        MotionEvent.ACTION_CANCEL -> {
          handler.removeCallbacks(holdTick)
          fill.scaleX = 0f
        }
      }
      true
    }
    return button
  }

  private fun stopAlarm() {
    handler.removeCallbacks(holdTick)
    engine.stop()
    RingService.stop(this)
    finish()
  }

  private fun snoozeAlarm() {
    try {
      val until = engine.snooze()
      RingService.stop(this)
      Notifications.showSnoozed(this, until)
      finish()
    } catch (e: AlarmCoreException) {
      // Snooze became unavailable (already used); the button stays, the alarm keeps ringing.
    }
  }

  companion object {
    private const val HOLD_MS = 1_500L
    private const val FRAME_MS = 16L
  }
}
