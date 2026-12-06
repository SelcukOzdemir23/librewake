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
 *
 * 003 (research R6): sensor missions show their progress as text and offer the hold only as
 * the emergency stop once it is available. Math has no native number pad, so before the
 * first unlock it offers only the emergency stop.
 */
class LockedRingActivity : Activity() {
  private val handler = Handler(Looper.getMainLooper())
  private lateinit var engine: AlarmEngine
  private lateinit var fill: View
  private var holdStart = 0L
  private var missionText: TextView? = null
  private var holdButton: View? = null

  private val missionRefresh =
    object : Runnable {
      override fun run() {
        val state = engine.ringState() ?: return finish()
        updateMission(state)
        handler.postDelayed(this, REFRESH_MS)
      }
    }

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
    if (!state.alarm.mission.isNone) {
      updateMission(state)
      handler.postDelayed(missionRefresh, REFRESH_MS)
    }
  }

  private fun updateMission(state: RingState) {
    val mission = state.alarm.mission
    val progress = (state.mission?.get("progress") as? Int) ?: 0
    val sensorOk = state.mission?.get("sensorAvailable") as? Boolean ?: true
    missionText?.text =
      when {
        mission.usesSensor && !sensorOk -> getString(R.string.locked_sensor_missing)
        mission is Mission.Step -> getString(R.string.locked_step, mission.steps, progress)
        mission == Mission.Light && progress > 0 -> getString(R.string.locked_light_bright)
        mission == Mission.Light -> getString(R.string.locked_light)
        else -> getString(R.string.locked_math)
      }
    val holdAllowed = mission.isNone || mission is Mission.Math || state.emergencyAvailable
    holdButton?.visibility = if (holdAllowed) View.VISIBLE else View.GONE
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
    if (!state.alarm.mission.isNone) {
      missionText =
        TextView(this).apply {
          typeface = font("Archivo-SemiCondensed-SemiBold")
          setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
          setTextColor(color(R.color.lw_ink))
          accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
          setPadding(0, dp(24f).toInt(), 0, 0)
        }
      root.addView(missionText)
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

    val emergency = !state.alarm.mission.isNone
    holdButton = buildHoldButton(emergency)
    root.addView(holdButton, LinearLayout.LayoutParams(-1, dp(64f).toInt()))
    return root
  }

  @SuppressLint("ClickableViewAccessibility")
  private fun buildHoldButton(emergency: Boolean): View {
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
    button.contentDescription =
      getString(if (emergency) R.string.locked_emergency_a11y else R.string.locked_hold_a11y)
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
        text = getString(if (emergency) R.string.locked_emergency else R.string.locked_hold)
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
    engine.stopFromUser()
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
    private const val REFRESH_MS = 500L
  }
}
