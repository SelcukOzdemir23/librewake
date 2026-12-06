# Implementation Plan: Wake-up Missions

**Branch**: `003-wake-missions` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)

## Summary

Each alarm gets a mission: none, light, math, or step.
- **Sensor missions** (step and light) run natively in `RingService` as a
  `MissionSession`, so steps count with the screen off. The session completes the ring
  through the normal stop path.
- **Math** runs in the React ring screen with an in-app number pad and ends the ring
  through `completeMission()`.
- **Sound:** while the user makes progress it drops to 20%, and it returns to full after
  10 s idle.
- **Emergency path:** if a sensor is missing, denied, or stalled for 60 s, the hold
  button appears as "Emergency stop" (interim, until 005).
- **Editor and home:** the editor sentence gains a mission slot and picker, and home
  blocks use the mission colors and glyphs.

Research: [research.md](./research.md).

## Technical Context

**Stack**: As in 001 and 002. No new dependencies. The sensors are Android `SensorManager`
in Kotlin; `expo-sensors` is not needed.

**Storage**: `Alarm.mission` lives in the native store, and old records default to `none`.

**Testing**:
- **JUnit:** mission validation, the MissionSession logic (step baseline, light bright
  ms with dip reset, stall, completion), and the ducking timing (pure).
- **Jest:** the math generator property test (10k per level), the mission picker and
  editor slot, the Math ring UI, and the emergency button gating.

**Constraints**:
- Activity recognition is requested only when Step is chosen.
- Progress events are throttled to ≤ 4/s.
- No sensor data is stored.

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I | No network; sensor readings are only used in memory. | Pass |
| II | Missions never prevent ringing. Completion goes through the normal stop path. A failed sensor never leaves a silent alarm. | Pass |
| III | Missions, a sound that persists until progress, and snooze unchanged. The emergency dismiss is the interim hold-to-stop allowed by the 1.1.0 transition clause; see Note. | Pass |
| IV | Three missions, each complete with its failure path. | Pass |
| V | Mission colors and glyphs per DESIGN.md §2/§5, with the name always in words. | Pass |
| VI | Activity recognition is asked only when Step is chosen, with a sentence explaining why. | Pass |
| VII | TR/EN. The number pad keys are labelled 48dp buttons, and progress is announced. | Pass |
| VIII | Pure logic is tested on both sides, plus device checks. | Pass |

**Note (Principle III):** Until feature 005, the emergency path is the 001 hold-to-stop,
labelled "Emergency stop". It is not limited to once per day. The owner approved this on
2026-12-05, and constitution 1.1.0 records it as a transition clause: allowed in
development builds, never in a release. 005 must replace it before the v1 release.

**Note (stack):** Constitution 1.1.0 names the native `SensorManager` instead of
expo-sensors, matching research R1.

## Project Structure

```text
modules/alarm-core/android/src/main/java/app/librewake/alarmcore/
├── Mission.kt            # mission model, JSON, validation (JUnit)
├── MissionSession.kt     # pure progress/stall/completion logic (JUnit)
├── MissionSensors.kt     # SensorManager wiring: step counter, light
├── RingService.kt        # + session lifecycle, ducking, auto-complete
├── AlarmEngine.kt        # + completeMission, stop guard, ringState mission fields
├── Readiness.kt          # + activity fact
└── LockedRingActivity.kt # + mission progress text / emergency-only for math
src/features/missions/
├── math/questions.ts     # rewritten per FR-010 (+ property tests)
├── missions.ts           # mission defaults, labels, colors, glyph names
└── components/           # MissionPicker sheet, MathPad, MissionProgress
src/features/ring/RingScreen.tsx   # mission UI, emergency gating
src/features/alarm/components/{EditorSentence,AlarmBlock}.tsx  # mission slot, colors
```

## Complexity Tracking

| Item | Why | Simpler alternative rejected |
|---|---|---|
| Sensor missions in the native service | Steps must count with the screen off (clarification) | JS sensors stop with the screen |
