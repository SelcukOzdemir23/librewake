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
 * 003 (research R6): sensor missions show their progress as text. Math has no native
 * number pad, so before the first unlock it asks to unlock the phone.
 * 005: mission alarms have no hold; a quiet "Emergency stop" opens a native 4-digit PIN pad.
 */
class LockedRingActivity : Activity() {
  private val handler = Handler(Looper.getMainLooper())
  private lateinit var engine: AlarmEngine
  private lateinit var fill: View
  private var holdStart = 0L
  private var missionText: TextView? = null
  private var pinPanel: View? = null
  private var pinDots: TextView? = null
  private var pinMessage: TextView? = null
  private var pin = ""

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
    val fallback = state.mission?.get("fallback") == true
    missionText?.text =
      when {
        fallback -> getString(R.string.locked_math)
        mission.usesSensor && !sensorOk -> getString(R.string.locked_sensor_missing)
        mission is Mission.Step -> getString(R.string.locked_step, mission.steps, progress)
        mission == Mission.Light && progress > 0 -> getString(R.string.locked_light_bright)
        mission == Mission.Light -> getString(R.string.locked_light)
        else -> getString(R.string.locked_math)
      }
  }

  override fun onResume() {
    super.onResume()
    Notifications.quietRing(this)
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

    if (state.alarm.mission.isNone) {
      root.addView(buildHoldButton(), LinearLayout.LayoutParams(-1, dp(64f).toInt()))
    } else {
      pinPanel = buildPinPanel().also { it.visibility = View.GONE }
      root.addView(pinPanel, LinearLayout.LayoutParams(-1, -2))
      root.addView(
        TextView(this).apply {
          text = getString(R.string.locked_emergency)
          typeface = font("Archivo-SemiBold")
          setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
          setTextColor(color(R.color.lw_ink_dim))
          gravity = Gravity.CENTER
          minHeight = dp(48f).toInt()
          setOnClickListener { openPin() }
        },
        LinearLayout.LayoutParams(-1, -2),
      )
    }
    return root
  }

  // --- 005: emergency PIN pad (FR-007) ---

  private fun openPin() {
    val emergency = engine.ringState()?.emergency
    pinPanel?.visibility = View.VISIBLE
    pin = ""
    renderPin()
    // Used up, or no PIN: before unlock the mission (or its Math fallback) must be finished.
    if (emergency == "usedToday" || emergency == "noPin") {
      pinMessage?.text = getString(R.string.locked_emergency_unlock)
    }
  }

  private fun renderPin() {
    pinDots?.text = "●".repeat(pin.length) + "○".repeat(4 - pin.length)
    pinDots?.contentDescription = getString(R.string.locked_pin_entered, pin.length)
  }

  private fun onPinKey(key: String) {
    if (key == "⌫") {
      pin = pin.dropLast(1)
    } else if (pin.length < 4) {
      pin += key
    }
    renderPin()
    if (pin.length == 4) submitPin()
  }

  private fun submitPin() {
    val (result, _) = engine.emergencyStop(pin)
    pin = ""
    renderPin()
    when (result) {
      "stopped" -> {
        RingService.stop(this)
        finish()
      }
      "wrong" -> pinMessage?.text = getString(R.string.locked_pin_wrong)
      "paused" -> pinMessage?.text = getString(R.string.locked_pin_paused)
      else -> pinMessage?.text = getString(R.string.locked_emergency_unlock)
    }
  }

  private fun buildPinPanel(): View {
    val panel = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
    pinDots =
      TextView(this).apply {
        typeface = font("Archivo-SemiBold")
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 28f)
        setTextColor(color(R.color.lw_ink))
        gravity = Gravity.CENTER
        letterSpacing = 0.3f
      }
    panel.addView(pinDots)
    pinMessage =
      TextView(this).apply {
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
        setTextColor(color(R.color.lw_ink))
        gravity = Gravity.CENTER
        accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
        text = getString(R.string.locked_pin_prompt)
      }
    panel.addView(pinMessage)
    val rows = listOf(listOf("1", "2", "3"), listOf("4", "5", "6"), listOf("7", "8", "9"), listOf("", "0", "⌫"))
    for (row in rows) {
      val line = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
      for (key in row) {
        val cell =
          TextView(this).apply {
            text = key
            typeface = font("Archivo-SemiBold")
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 24f)
            setTextColor(color(R.color.lw_ink))
            gravity = Gravity.CENTER
            minHeight = dp(56f).toInt()
            if (key.isNotEmpty()) {
              contentDescription = if (key == "⌫") getString(R.string.locked_pin_delete) else key
              setOnClickListener { onPinKey(key) }
            } else {
              importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
            }
          }
        line.addView(cell, LinearLayout.LayoutParams(0, dp(56f).toInt(), 1f))
      }
      panel.addView(line)
    }
    return panel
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
