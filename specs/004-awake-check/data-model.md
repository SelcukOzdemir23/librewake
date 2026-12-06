# Data Model: 004-awake-check

## Alarm.awakeCheckMinutes (extends 001 Alarm)

`null` (off, default) or 1–10 minutes. Invalid values are rejected with `INVALID_ALARM`.
Old records load as `null`.

## AwakeCheck (native store, at most one)

| Field | Type | Rules |
|---|---|---|
| `alarmId` | string | The alarm whose ring ended. |
| `scheduledAt` | epoch ms | The original occurrence time; a re-ring keeps it. |
| `state` | `PENDING` \| `SHOWING` \| `RERINGING` | See transitions. |
| `dueAt` | epoch ms | Ring ended + `Alarm.awakeCheckMinutes` (FR-002). |
| `deadline` | epoch ms \| null | Set when shown: shown + 60 s (FR-005). |
| `timeouts` | int 0–3 | Unconfirmed checks for this occurrence (FR-010). |

## Transitions

```text
ring ended normally (check on, not test)     ─┬─ timeouts < 3 → PENDING (dueAt = now + awakeCheckMinutes)
                                              └─ timeouts = 3 → (cleared) + "unanswered" notice
PENDING   ── dueAt reached ─────────────→ SHOWING (deadline = now + 60 s, chime)
SHOWING   ── confirmed ─────────────────→ (cleared)
SHOWING   ── deadline reached ──────────→ RERINGING (timeouts + 1), alarm rings, no snooze
RERINGING ── ring ended normally ───────→ the "ring ended normally" rule above
any       ── emergency stop / edit / disable / delete its alarm / other alarm rings → (cleared)
restart   ── due or deadline passed ≤ 10 min → PENDING (dueAt = start + 5 s); > 10 min → (cleared)
```

Only `Alarm.awakeCheckMinutes` reaches JS; the AwakeCheck record lives only in the native store.
