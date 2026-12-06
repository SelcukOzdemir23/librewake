# Data Model: 004-awake-check

## AwakeCheck (native store, at most one)

| Field | Type | Rules |
|---|---|---|
| `alarmId` | string | The alarm whose mission was completed. |
| `scheduledAt` | epoch ms | The original occurrence time; a re-ring keeps it. |
| `state` | `PENDING` \| `SHOWING` \| `RERINGING` | See transitions. |
| `dueAt` | epoch ms | Mission completed + 5 min (FR-002). |
| `deadline` | epoch ms \| null | Set when shown: shown + 60 s (FR-005). |
| `timeouts` | int 0–3 | Unconfirmed checks for this occurrence (FR-010). |

## Transitions

```text
mission completed (mission ≠ none, not test) ─┬─ timeouts < 3 → PENDING (dueAt = now + 5 min)
                                              └─ timeouts = 3 → (cleared) + "unanswered" notice
PENDING   ── dueAt reached ─────────────→ SHOWING (deadline = now + 60 s, chime)
SHOWING   ── confirmed ─────────────────→ (cleared)
SHOWING   ── deadline reached ──────────→ RERINGING (timeouts + 1), alarm rings, no snooze
RERINGING ── mission completed ─────────→ the "mission completed" rule above
any       ── emergency stop / edit / disable / delete its alarm / other alarm rings → (cleared)
restart   ── due or deadline passed ≤ 10 min → PENDING (dueAt = start + 5 s); > 10 min → (cleared)
```

Nothing about the check reaches JS. It lives only in the native store.
