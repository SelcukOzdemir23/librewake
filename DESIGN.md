---
version: 1.0.0
name: LibreWake
direction: "Sentence" — the interface talks to you
description: >
  A conversational alarm. Screens open with a plain sentence, editable words are
  underlined, each mission owns one color, and progress is shown as one big number.
colors:
  light:
    bg: "#F4F0E8"
    surface: "#FFFCF6"
    ink: "#2B2622"
    ink-dim: "#6A6158"
    line: "#E3DBCE"
    slot: "#EAE1D2"
    on-mission: "#1F1A15"
    on-mission-dim: "#4D4434"
    mission-light: "#FFCF3F"
    mission-math: "#9DC0FF"
    mission-step: "#79D6A8"
    danger: "#B03A2E"
    ready: "#2E7A4F"
    scrim: "#2B262299"
  dark:
    bg: "#191612"
    surface: "#231F1A"
    ink: "#F2ECE3"
    ink-dim: "#ABA194"
    line: "#3A332C"
    slot: "#3B332A"
    on-mission: "#1F1A15"
    on-mission-dim: "#433B2D"
    mission-light: "#E7BB3A"
    mission-math: "#86ABEA"
    mission-step: "#62C496"
    danger: "#FF8A7A"
    ready: "#6CCB94"
    scrim: "#000000B3"
typography:
  family: Archivo (SIL OFL 1.1)
  files:
    - Archivo-Regular            # wdth 100, wght 400
    - Archivo-SemiBold           # wdth 100, wght 600
    - Archivo-SemiCondensed-SemiBold  # wdth 87.5, wght 600
    - Archivo-Condensed-ExtraBold     # wdth 75, wght 800
    - Archivo-ExtraCondensed-ExtraBold # wdth 62.5, wght 800
  scale:
    number-xl:  { file: ExtraCondensed-ExtraBold, size: 96, lineHeight: 0.85, tabular: true }
    time-xl:    { file: Condensed-ExtraBold, size: 64, lineHeight: 0.9, tabular: true }
    time-l:     { file: Condensed-ExtraBold, size: 32, lineHeight: 1.0, tabular: true }
    sentence-l: { file: SemiCondensed-SemiBold, size: 28, lineHeight: 1.12, letterSpacing: -0.01 }
    sentence-m: { file: SemiCondensed-SemiBold, size: 22, lineHeight: 1.2 }
    title:      { file: SemiBold, size: 18, lineHeight: 1.3 }
    body:       { file: Regular, size: 16, lineHeight: 1.45 }
    label:      { file: SemiBold, size: 13, lineHeight: 1.3 }
    caption:    { file: Regular, size: 12, lineHeight: 1.35 }
spacing: [0, 4, 8, 12, 16, 20, 24, 32, 40, 56]
radius:
  none: 0
  input: 10
  button: 12
  block: 14
  sheet: 20   # top corners of bottom sheets only
touchTarget: 48
motion:
  quick: 150ms
  standard: 220ms
  easing: ease-out
---

# DESIGN.md — LibreWake

This file defines how LibreWake looks and speaks. It sits under the constitution
(`.specify/memory/constitution.md`, Principle V and VII). The front matter holds the
tokens; `src/shared/theme/` is their TypeScript mirror and must not drift from it.

## 1. The idea

LibreWake talks to you. Instead of a dashboard of toggles, each screen opens with one
plain sentence about what will happen:

> **TR** Sonraki alarm yarın <u>07:00</u>'de. 7 saat 20 dakika sonra çalacak.
> **EN** You're up at <u>7:00</u> tomorrow. That's 7 h 20 min of sleep.

Three ideas carry the whole system:

1. **Sentences over settings.** State is described in words, and the words you can change
   are underlined. Tapping one edits it.
2. **One color per mission.** Light is yellow, Math is blue, Step is green. Color means
   "which mission", and nothing else.
3. **One big number.** During a mission, progress is a single huge number (12/20 steps,
   2/3 questions, 18/80 lux). Sleepy eyes read one number, not a layout.

Everything else stays quiet: neutral grounds, ink text, no shadows, no decoration.

## 2. Color

- **Warm neutrals carry the UI** (2026-12-06 design pass): paper-like off-white by day,
  warm near-black by night, so the three mission colors stand out.
- **Neutrals carry the UI.** `bg`, `surface`, `ink`, `ink-dim`, `line`. Primary buttons
  are filled with `ink` and labelled in `bg`.
- **Mission colors are semantic, never decorative.** They appear only on:
  - alarm blocks
  - the mission block on the ringing screen
  - the mission picker
  - mission glyphs

  They are never used for buttons, headers, backgrounds of whole screens, or emphasis.
- **Text on a mission color is always `on-mission`**, a dark ink. Never white.
- An enabled alarm with no mission sits on `surface` with a 1px solid `line` border and
  `ink` text.
- A disabled alarm, with or without a mission, is drawn with a dashed `line` border and
  `ink-dim` text, with no fill. This keeps disabled alarms distinct (spec FR-019).
- `danger` is only for destructive actions and real problems. `ready` is only for the
  readiness indicator.
- **Dark theme:** mission colors are slightly deeper so they don't glare at night.
  `on-mission` stays dark in both themes.
- **The theme follows the system setting.** The ringing screen uses the current theme;
  its mission block keeps it legible either way.

### Verified contrast (WCAG 2.1)

| Pair | Light | Dark |
|---|---|---|
| ink / bg | 13.2 | 15.4 |
| ink-dim / bg | 5.3 | 7.1 |
| ink / slot | 11.5 | 10.6 |
| on-mission / light | 11.7 | 9.5 |
| on-mission / math | 9.4 | 7.4 |
| on-mission / step | 9.9 | 8.1 |
| on-mission-dim / math | 5.2 | 4.7 |
| danger / bg | 5.3 | 7.9 |
| ready / bg | 4.6 | 9.1 |

Every text pair in this file must stay at or above 4.5:1. Re-check whenever a color
changes.

## 3. Typography

**Archivo is the only family.** Its width axis does the expressive work:
- narrow and heavy for numbers
- semi-condensed for sentences
- normal width for body text

React Native on Android cannot set variable-font axes, so the static instances listed in
the front matter are generated from the variable font (fontTools `varLib.instancer`) and
bundled in `assets/fonts`.

- Numbers (times, counters) always use tabular figures.
- Text scales with the system font size. Display styles (`number-xl`, `time-xl`) cap the
  scale at 1.3× so they never break the layout; body text is never capped.
- Sentence styles carry the voice. Use at most one `sentence-l` per screen.
- No all-caps body text. `label` may be uppercase with +0.06em tracking, used sparingly.

## 4. Space, shape, depth

- **Spacing:** 4-point scale from the front matter. Screen side padding is 16 or 20.
  Gaps between sibling groups use `gap`, not margins.
- **Radius:**

  | Element | Radius |
  |---|---|
  | alarm and mission blocks | 14 |
  | buttons | 12 |
  | inputs | 10 |
  | bottom sheets (top corners only) | 20 |

  Nothing else is rounded. No pill-shaped containers except the toggle track.
- **Depth:** no shadows and no elevation. Layers are separated by tone (`bg` → `surface`)
  or a 1px `line`, and sheets by the `scrim`.
- **No nesting:** a block never contains another block.

## 5. Components

**Sentence + Slot.** A sentence is an i18n template with named slots; slots are
highlighted and tappable.
- **Visual:** `slot` tint, 6px radius, 6px horizontal padding, plus a 2px `ink`
  underline. Tint and underline together make it obvious which words can be tapped.
- **No overlapping touch areas:** wrapped lines are spaced 8px apart, and a slot's
  touch area never extends past half of that gap. Neighbouring lines cannot steal a tap.
- **First-use hint:** editing screens show one plain line under the sentence ("Tap a
  highlighted part to change it.").
- **Accessibility:** the slot's own padding gives the touch area (no hitSlop into other lines). `accessibilityRole="button"`, with a
  label that names the action and current value: "Alarm saatini değiştir, şu an 07:00".
- **Templates:**
  - Templates live per locale, because word order differs between TR and EN. Never build
    a sentence by concatenating fragments in code.
  - A slot's position may differ by locale; slots are matched by name, not by index.
  - Every slot value also has a plain-text form for screen readers.

**Alarm block.**
- Full-width, `block` radius, mission color fill.
- Contents:
  - `time-l` time
  - one `label` line in sentence form ("Hafta içi · ışığı açınca susar")
  - mission glyph
  - the on/off toggle
- Disabled alarms use the dashed style; enabled alarms without a mission use the solid surface style.
- Swipe to delete is allowed but must also be reachable from the edit screen.

**Mission glyphs.** Three custom SVGs, drawn in-project at 2px stroke:
- Light: a rising arc over a line.
- Math: a plus over a minus.
- Step: two offset bars.

They appear wherever mission color appears, so color is never the only signal. No icon
library.

**Buttons.**
- Primary: `ink` fill, `bg` text, `button` radius, 52dp tall.
- Quiet: text only, `ink-dim`, 48dp hit area.
- At most one primary per screen.

**Toggle.**
- Custom component; 48dp hit area.
- Track: `ink` when on, `line` when off.
- Thumb: `bg`.

**Bottom sheet.** Used for every slot edit (time, days, mission, sound). `surface`
ground, `scrim` behind, opens in `standard` motion, closes on swipe down or back.

**Readiness line.** One sentence at the top of home, not a badge.
- "Hazır. Alarm çalacak." in `ready` with a small dot.
- When something is wrong it names the problem and offers one fix: "Pil tasarrufu
  alarmı geciktirebilir. Düzelt". The fix is a slot.

**Ringing screen.** From top to bottom:
1. the instruction sentence (`sentence-m`)
2. the mission block with the big number (`number-xl`) and one hint line
3. snooze (quiet, only while unused) and emergency (quiet, `ink-dim`) at the bottom,
   both 48dp

No other elements. No flashing or strobing.

**"Are you awake?" check.** A full screen with a single `sentence-l` question, one
primary button ("Uyanığım" / "I'm awake"), and a countdown shown as a number. No mission color: it
belongs to no mission.

## 6. Voice

Warm, a little playful, always short.
- **Neutral about purpose.** An alarm can be for waking up, a nap, medicine, or a meeting.
  Copy never assumes sleep ("Sonraki alarm…", not "kalkıyorsun" / "uykun var").
- At most two sentences per message, and at most one joke per screen.
- **Never joke about errors, permissions, or the emergency dismiss.** Those stay plain
  and kind.
- Speak to the user directly (sen / you). Use active verbs that say what happens:
  "Alarm kur", "Set alarm".
- No emoji, no exclamation spam (at most one per screen), no placeholder copy.
- TR and EN are written separately, not translated word by word. Each must sound
  native.

| Moment | TR | EN |
|---|---|---|
| Home | Sonraki alarm yarın 07:00'de. 7 saat 20 dakika sonra çalacak. | Next alarm tomorrow at 7:00. Rings in 7 h 20 min. |
| Light mission | Işığı aç. Odan aydınlanınca susarım. | Turn the light on. I'll stop when the room is bright. |
| Step mission | Günaydın. 20 adım at, mutfağa kadar yeter. | Morning. Take 20 steps, the kitchen will do. |
| Step hint | Telefonu sallamak sayılmaz, denedik. | Shaking the phone doesn't count. We checked. |
| Streak | 4 gündür ertelemeden kalkıyorsun. | 4 days without snoozing. |
| Permission | Alarmın kilit ekranında açılabilmesi için bu izne ihtiyacım var. | I need this so the alarm can open over your lock screen. |

## 7. Motion

Low intensity. Motion is used only for:
- sheet open and close
- the progress number changing
- the confirmation after a mission

Durations come from the tokens. The system reduce-motion setting
(`AccessibilityInfo.isReduceMotionEnabled`) turns all of it off. No parallax, no bouncing, no looping ambient
animation.

## 8. Guardrails against looking like a toy

1. Three mission colors, used only as defined in §2. No fourth accent.
2. No illustrations or mascots in v1. Big type and the sentence carry the personality.
3. Radius never exceeds the token values. No circles except toggle thumbs and the
   readiness dot.
4. Mission blocks never stack more than one per row, and screens never show more than
   one block style at a time.

## 9. Forbidden

- Purple or blue gradients, any gradient fill, glassmorphism, blur.
- Shadows or `elevation`.
- Cards inside cards.
- Stock icon libraries used as-is (Lucide, MaterialIcons, etc.). Glyphs are drawn here.
- Default React Native UI look: bordered `TextInput`, `TouchableOpacity` fade, platform
  `Switch`.
- Emoji as icons or decoration.
- Centered-everything layouts. Text is left-aligned. Only the big number may center
  within its block.
- Hard-coded colors, sizes, or font names outside `src/shared/theme/`.
- Lorem ipsum, "Click here", or any placeholder copy.
