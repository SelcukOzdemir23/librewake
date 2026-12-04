# Contract: sentence templates (TR / EN)

Sentences follow DESIGN.md §1 and §5.
- Each locale writes the whole sentence.
- Slots are named, not positional.
- Code never concatenates fragments.
- Placeholders in braces are plain values; placeholders in `[[ ]]` are tappable slots.
- Both catalogs MUST define every key with the same placeholder names. A Jest test
  enforces this.

| Key | TR | EN |
|---|---|---|
| `home.next.today` | Sonraki alarm bugün [[time]]'de. {duration} sonra çalacak. | Next alarm today at [[time]]. Rings in {duration}. |
| `home.next.tomorrow` | Sonraki alarm yarın [[time]]'de. {duration} sonra çalacak. | Next alarm tomorrow at [[time]]. Rings in {duration}. |
| `home.next.weekday` | Sonraki alarm {weekday} [[time]]'de. {duration} sonra çalacak. | Next alarm on {weekday} at [[time]]. Rings in {duration}. |
| `home.none` | Kurulu alarm yok. [[add]] | No alarm is set. [[add]] |
| `home.empty` | Henüz alarm yok. İlkini kuralım mı? | No alarms yet. Shall we set the first one? |
| `editor.sentence` | [[days]] [[time]]'de çal, [[snooze]]. [[label]] | Ring at [[time]] [[days]], [[snooze]]. [[label]] |
| `editor.snooze.off` | ertelenemez | no snooze |
| `editor.snooze.on` | {minutes} dk ertelenebilir | snooze {minutes} min |
| `editor.days.once` | Bir kere | once |
| `editor.days.weekdays` | Hafta içi | on weekdays |
| `editor.days.weekend` | Hafta sonu | on weekends |
| `editor.days.everyday` | Her gün | every day |
| `editor.saved` | Tamam, {duration} sonra çalacak. | Done. It rings in {duration}. |
| `ring.stop.hint` | Durdurmak için basılı tut | Hold to stop |
| `ring.snooze` | {minutes} dk ertele | Snooze {minutes} min |
| `permission.notifications` | Bildirim izni kapalı. Alarm çalarken ekranda görünemem. [[fix]] | Notifications are off. I can't show the alarm when it rings. [[fix]] |
| `permission.overlay` | Telefonu kullanırken alarm tam ekran açılamıyor, sadece üstte görünür. [[fix]] | While you use the phone, the alarm can only appear as a banner. [[fix]] |

Notes:
- The Turkish locative suffix after `[[time]]` ('de/'da/'te/'ta) follows the last number
  spoken aloud. That is the minute, or the hour when the minute is 00:
  - 07:00 "yedide" → 'de
  - 09:00 "dokuzda" → 'da
  - 06:00 "altıda" → 'da
  - 07:30 "yedi otuzda" → 'da
  - 08:40 "sekiz kırkta" → 'ta

  The suffix comes from that word's last vowel (vowel harmony) and final consonant
  (consonant softening). A Jest table covers every hour (0–23) and every minute (1–59),
  in both the 24 h and 12 h forms.
- Durations use `Intl.PluralRules` and appear in these forms:
  - TR: "7 saat 20 dakika", "45 dakika", "1 dakika"
  - EN: "7 h 20 min"
- Every `[[slot]]` renders as a Slot button whose screen-reader label comes from a
  sibling key, for example `editor.slot.time.a11y` = "Alarm saatini değiştir, şu an {value}".
- These rows are the contract seed. Final copy may be polished during implementation as
  long as keys and placeholders stay intact.
