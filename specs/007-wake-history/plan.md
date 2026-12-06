# Implementation Plan: Wake-up History and Streak

**Branch**: `007-wake-history` | **Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

## Summary

- **Recording:** the native engine writes one `WakeRecord` per ring at the moment it
  ends: mission done, hold, emergency, missed at boot, or replaced. Check results
  (confirmed, unanswered) are filled in later. Records live in the device-protected
  store, pruned to 90 days (FR-001..003).
- **Streak and day marks:** a pure TS module computes them from the records (FR-004,
  FR-005) and is Jest-tested with every rule.
- **Bottom tabs:** built with `expo-router/ui` headless tabs and in-project glyphs.
  - Alarms (the home, moved to `app/(tabs)/index.tsx`)
  - History
  - Settings (set up this phone, change emergency PIN, about)

## Constitution Check

| Principle | Compliance | Status |
|---|---|---|
| I | History stays on the phone; nothing on the lock screen. | Pass |
| II | Recording never blocks a stop: it is written after the ring ends. | Pass |
| IV | History, streak and delete. Settings is kept to the three existing actions. | Pass |
| V | One big number, day marks without mission colors, words for outcomes. | Pass |
| VII | TR/EN. Tabs announce their selection; the day marks have one summary label. | Pass |
| VIII | JUnit for recording and merging; Jest for the streak rules and the editor. | Pass |

## Structure

```text
modules/alarm-core/.../History.kt (+ HistoryTest), AlarmEngine/AlarmStore/Module hooks
src/features/history/history.ts (+ tests)
app/(tabs)/_layout.tsx, index.tsx (moved), history.tsx, settings.tsx
```
