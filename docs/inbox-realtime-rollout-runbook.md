# Inbox Realtime — Rollout & Observability Runbook (M4)

**Ticket:** BTQ1-455 (T8) — _Rollout runbook: staged ConfigCat enablement, server flag
checklist, smoke tests, Sentry queries, rollback, support escalation_
**Project:** Realtime Inbox — Brandbot Frontend Integration
**Scope:** `brandbot-frontend` only. This runbook governs the staged enablement of the
`/inbox` WebSocket realtime experience (live updates that retire the 5-minute idle poll
in `Conversations.vue`), everything gated behind the **`inboxRealtimeEnabled`** ConfigCat
flag.

> **Reference — plan doc (external):**
> `tasks/plan-rollout-observability-hardening-2026-07-29-TASKS.md` — T8; project plan
> §2 (accounts / constants), §5.2 (telemetry names), §8 (deployment order, feature flags /
> rollout gates, rollback), §9 Phase 6 Task 6.1.

> **No new flag keys in M4.** The only client-side rollout switch is the existing
> `inboxRealtimeEnabled` ConfigCat flag (`src/store/index.js` →
> `featureFlags.inboxRealtimeEnabled`, evaluated with strict `=== true`). Server flags are
> owned by `xcs-inbox-api` (see §3).

---

## 1. Golden rule — server flags **before** client flag

Realtime fanout only works when the **server** side is enabled for an account. Enabling
the client flag first produces a socket that connects (or fails auth) with **no fanout**,
which looks like a broken inbox to the user.

**Order per account, every stage:**

1. Enable the three **server** flags in `xcs-inbox-api` (§3) for the account.
2. Confirm server enablement (WS connect + `subscribed` frame observed for a test user).
3. **Only then** enable `inboxRealtimeEnabled` (client) for the same account in ConfigCat.

Rollback is the reverse order (client off first — see §7).

---

## 2. Stage table (deployment order + exit criteria — plan §8)

Promote left → right. Do **not** advance to the next stage until the current stage's exit
criteria are met. Each stage requires the server-flag-first gate (§1).

| Stage | Environment | Audience | Server flags | Client flag `inboxRealtimeEnabled` | Exit criteria (gate to next stage) |
|-------|-------------|----------|--------------|------------------------------------|-------------------------------------|
| 1. Dev | `dev` | Engineering | On for dev test account | On for dev test account | Smoke script §5 passes; unit suite green; WS connect + fanout observed. |
| 2. Test | `tst` | Engineering / QA | On for tst test account | On for tst test account | Full smoke §5 passes on `tst`; reconnect + reconcile verified; no error spike in Sentry (§6). |
| 3. Integration | `int` | QA / stakeholders | On for int test account | On for int test account | Smoke §5 passes on `int`; connect success rate ≥ target; p95 latency within budget (§6); no reconcile-failure spike. |
| 4. Prod pilot | `prd` | 5–10 low-risk pilot accounts (§4) | On per pilot account | On per pilot account (targeted) | 48h+ soak with pilot accounts: connect success rate healthy, p95 `inbox.realtime.update_latency` within budget, reconcile failures near zero, no support escalations attributable to realtime. |
| 5. Prod GA | `prd` | All accounts | On broadly | On broadly (or default rule) | Pilot exit criteria sustained; PO sign-off; rollback rehearsed (§7). |

> **Blocking note (plan §2/§8):** A delayed PO pilot list blocks **only** the `prd` pilot
> stage. Engineering can complete code + `tst`/`int` validation independently while the
> pilot account list is finalized.

---

## 3. Server flags checklist (per account — `xcs-inbox-api`)

Owned by the backend team. Enable **all three** for an account **before** its client flag
(§1). These are the same cross-team dependency referenced by M1/M4.

| Server flag | Service | Purpose |
|-------------|---------|---------|
| `inbox_websocket_access_enabled` | `xcs-inbox-api` | Allows the account's users to open the inbox WebSocket at all. |
| `inbox_websocket_token_verification_enabled` | `xcs-inbox-api` | Enables WS auth-token verification for the account (connection is authorized). |
| `inbox_realtime_enabled` | `xcs-inbox-api` | Enables server-side realtime fanout of inbox events for the account. |

**Per-account enablement checklist:**

- [ ] `inbox_websocket_access_enabled` ON for the account (`xcs-inbox-api`).
- [ ] `inbox_websocket_token_verification_enabled` ON for the account (`xcs-inbox-api`).
- [ ] `inbox_realtime_enabled` ON for the account (`xcs-inbox-api`).
- [ ] Verified: a test user on the account can open the WS
      (`wss://websocket.{ENV}.comm.xplorcs.com/inbox`, `VUE_APP_INBOX_WEBSOCKET_BASE_URL`)
      and receives a `subscribed` frame.
- [ ] **Then** enable client `inboxRealtimeEnabled` for the account (§1).

---

## 4. PO pilot account table (`prd` pilot — placeholder)

The Product Owner fills these rows with 5–10 **low-risk** production accounts (plan §2).
Keep the row count small and reversible. One row per account.

| # | Account name | Account ID (UUID) | Server flags on | Client flag on | Owner / contact | Enabled date | Notes |
|---|--------------|-------------------|-----------------|----------------|-----------------|--------------|-------|
| 1 | _TBD (PO)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |
| 2 | _TBD (PO)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |
| 3 | _TBD (PO)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |
| 4 | _TBD (PO)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |
| 5 | _TBD (PO)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |
| 6 | _TBD (PO, optional)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |
| 7 | _TBD (PO, optional)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |
| 8 | _TBD (PO, optional)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |
| 9 | _TBD (PO, optional)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |
| 10 | _TBD (PO, optional)_ | _TBD_ | ☐ | ☐ | _TBD_ | _TBD_ | Low-risk pilot |

**Pilot selection criteria:** low daily message volume, tolerant/engaged account owner,
not a marquee/enterprise account, reachable for feedback, and easy to roll back without
business impact.

---

## 5. Smoke test script (per stage / per account)

Sign in as a user on the account under test with the flag ON. Keep DevTools open
(**Network → WS** and **Network → XHR/Fetch**, plus **Console**) throughout. Confirm the
open WebSocket points at `VUE_APP_INBOX_WEBSOCKET_BASE_URL`
(`wss://websocket.{ENV}.comm.xplorcs.com/inbox`) and shows a `subscribed` frame.

### 5.1 Live inbound message → latency telemetry

- [ ] From another device/number, send an inbound SMS to a conversation open in `/inbox`.
- [ ] Confirm the message appears **live** (no manual refresh, no 5-minute poll wait).
- [ ] Confirm an `inbox.realtime.update_latency` message is captured in Sentry with a
      sane `latency_ms` (§6). No PII in the payload (only allowlisted keys — §6.4).

### 5.2 Offline → online reconnect + reconcile

- [ ] DevTools → Network → **Offline** for ~20s (WS drops).
- [ ] Confirm the disconnect grace window (~15s, `REALTIME_DISCONNECT_GRACE_MS`) before any
      user-facing disconnect surface.
- [ ] Set back to **Online**.
- [ ] Confirm the socket reconnects (`reconnect_attempt` → `connect_success` breadcrumbs)
      and a reconcile runs (`reconcile_started` → `reconcile_completed`), so any messages
      missed while offline are backfilled via the REST reconcile.

### 5.3 Background tab 10+ min → focus reconcile

- [ ] Leave the `/inbox` tab backgrounded/hidden for 10+ minutes.
- [ ] Refocus the tab.
- [ ] Confirm that, when the tab has been stale beyond the focus threshold
      (~60s, `REALTIME_FOCUS_STALE_THRESHOLD_MS`), a focus-triggered reconcile runs on
      return (`reconcile_started` → `reconcile_completed`) and the inbox is up to date.

### 5.4 Visible tab 5+ min → periodic reconcile

- [ ] Keep the `/inbox` tab visible and connected for 5+ minutes.
- [ ] Confirm a periodic reconcile fires on the ~5-minute cadence
      (`REALTIME_RECONCILE_INTERVAL_MS = 300000`) — `reconcile_started` →
      `reconcile_completed` — with no duplicate rows (dedupe holding).

### 5.5 Disable client flag → poll resumes, no WebSocket, no telemetry

- [ ] Disable `inboxRealtimeEnabled` for the account in ConfigCat; reload `/inbox`.
- [ ] Confirm **no** inbox WebSocket connection is attempted (Network → WS empty).
- [ ] Confirm the legacy **5-minute idle poll** behavior returns.
- [ ] Confirm **no** `inbox.realtime.*` telemetry (breadcrumbs / messages) is emitted —
      all realtime telemetry no-ops when the flag is not strictly `true`.

---

## 6. Sentry query examples

All inbox realtime telemetry is flag-gated and uses the §5.2 naming
(`src/utils/inbox-realtime/inboxRealtimeTelemetry.js`):

- **Breadcrumb category:** `inbox.realtime`
- **Breadcrumb messages:** `connect_attempt`, `connect_success`, `connect_failure`,
  `subscribe_success`, `disconnect`, `reconnect_attempt`, `auth_expiring_handled`,
  `reconcile_started`, `reconcile_completed`, `dedupe_suppressed`
- **Captured messages:** `inbox.realtime.update_latency`, `inbox.realtime.reconcile`

> Breadcrumbs attach to enclosing events rather than being independently queryable, so the
> queries below key off the **captured messages** and their allowlisted `extra`/tag data.
> If `account_id`, `outcome`, `reason`, etc. are promoted to searchable tags in the Sentry
> project, substitute `tags[...]` for the `extra` fields. Adjust the environment/time range
> per stage.

### 6.1 Connect success rate

Compare `connect_success` vs `connect_failure` volume over the window. If the
connect/reconcile lifecycle is captured as messages/tags in your project:

```
# Successes
message:"inbox.realtime.reconcile" OR breadcrumb.message:"connect_success"

# Failures
breadcrumb.message:"connect_failure"
```

Success rate = successes / (successes + failures). Track per `environment` and, where
available, per `account_id`. A drop is the first sign of server-flag drift or auth issues.

### 6.2 p95 `inbox.realtime.update_latency`

```
message:"inbox.realtime.update_latency"
```

Aggregate the `latency_ms` value (extra data) and chart **p95** (and p50) over the window,
grouped by `environment`. This is the primary UX health metric — inbound message → render
latency. Compare against the latency budget defined in plan §8 gates.

### 6.3 Reconcile failures

```
message:"inbox.realtime.reconcile" outcome:"failure"
# or, if reason is populated on failures:
message:"inbox.realtime.reconcile" reason:*
```

Chart the count/rate of reconcile events with a failure `outcome` (or non-empty
`error_class` / `reason`). Reconcile is the correctness backstop; a rising failure rate
means missed messages may not be backfilled — investigate before promoting.

### 6.4 Dedupe rate

```
breadcrumb.message:"dedupe_suppressed"
```

Dedupe suppressions (`dedupe_suppressed`) are expected and healthy (they prevent duplicate
rows when fanout and reconcile overlap). Watch for **abnormally high** rates, which can
indicate redelivery storms or a reconcile/fanout overlap problem.

**Telemetry privacy note:** only the allowlisted keys are ever forwarded
(`account_id`, `event_id`, `event_type`, `latency_ms`, `duration_ms`, `reason`, `attempt`,
`outcome`, `code`, `threads_added`, `threads_updated`, `error_class` — see
`INBOX_REALTIME_ALLOWED_DATA_KEYS`). Message body, contact phone, and user name are never
sent.

---

## 7. Rollback steps

Rollback is a **ConfigCat / feature-flag flip — no `brandbot-frontend` redeploy required.**

### 7.1 Client rollback (primary, per account)

1. Disable `inboxRealtimeEnabled` for the affected account in ConfigCat.
2. Have the user reload `/inbox` (or wait for the next ConfigCat poll).
3. Result (M3 flag-off behavior): the WebSocket client stops (no connect, no token fetch,
   no telemetry), and the legacy **5-minute idle poll** returns. This is the fastest,
   lowest-blast-radius rollback and should be the first action for any realtime incident.

### 7.2 Server rollback (optional, deeper)

If fanout must be stopped at the source (e.g. backend incident), have the backend team
turn the `xcs-inbox-api` server flags **off** for the account(s):

- `inbox_realtime_enabled` off → fanout blocked at source.
- (Optionally) `inbox_websocket_access_enabled` /
  `inbox_websocket_token_verification_enabled` off → WS access/auth blocked.

> Prefer client rollback (§7.1) first — it fully restores the user experience without
> backend coordination. Use server rollback when the problem is server-side fanout.

### 7.3 Rollback verification

- [ ] Client flag off → reload → **no** inbox WS connection (Network → WS empty).
- [ ] Legacy 5-minute idle poll behavior restored.
- [ ] No `inbox.realtime.*` telemetry emitted after rollback.
- [ ] Confirmed **no frontend redeploy** was needed.

---

## 8. Support escalation

When a user reports inbox issues (missing/late messages, "not updating live"):

1. **Check flags first.**
   - Client: is `inboxRealtimeEnabled` ON for the account in ConfigCat?
   - Server: are the three `xcs-inbox-api` flags (§3) ON for the account? Remember the
     server-first gate (§1) — client-on / server-off looks broken.
2. **Suggest a refresh / reconnect.** Ask the user to reload `/inbox`. Reconnect + reconcile
   (§5.2) usually backfills any gap. A quick offline→online toggle also forces a reconcile.
3. **Check Sentry (§6)** for the account/environment: connect failures, latency spikes, or
   reconcile failures around the report time.
4. **Mitigate if needed.** If realtime is misbehaving for the account, perform the client
   rollback (§7.1) to restore the reliable polling path immediately.
5. **Escalate to engineering.** If flags are correct and Sentry shows anomalies, escalate in
   the engineering channel **[#bb-only-dev](https://xplor-cats.slack.com/archives/C049DE1FH0R)**
   with: account ID (UUID), environment, timestamp, what the user saw, and any Sentry event
   links. For suspected backend/fanout issues, loop in the `xcs-inbox-api` backend team.

---

## 9. Verification status

| Item | Status |
|------|--------|
| Runbook documented at `docs/inbox-realtime-rollout-runbook.md` (this doc) | ✅ Done |
| Server-flag-first gate documented before client enablement (§1, §3) | ✅ Done |
| Stage table with per-stage exit criteria (§2) | ✅ Done |
| PO pilot table with placeholder rows + selection criteria (§4) | ✅ Done |
| Sentry queries reference §5.2 event names (§6) | ✅ Done |
| Rollback (client + optional server) + verification (§7) | ✅ Done |
| Staged ConfigCat enablement per stage/account (§2, §5) | ⏳ Manual — requires ConfigCat + per-account server flags |
| PO fills pilot account IDs/names (§4) | ⏳ Manual — owned by PO (plan §2) |

**Note:** This is documentation only (no code change). Staged enablement, smoke tests,
Sentry checks, and rollback rehearsal require deployed environments, ConfigCat access, and
the `xcs-inbox-api` server flags — none of which can be driven from an automated agent
environment. The implementation team + PO execute §2–§8 during rollout.
