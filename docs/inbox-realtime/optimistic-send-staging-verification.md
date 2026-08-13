# Optimistic Send — Staging Two-Tab Verification Script (T6)

**Ticket:** BTQ1-469 (T6) — _Integration coverage + two-tab staging verification for optimistic send_
**Project:** Realtime Inbox — Brandbot Frontend Integration
**Scope:** `brandbot-frontend` only. This script validates the optimistic-send
outbound lifecycle on **staging** when `inboxRealtimeEnabled` is on for the test
account, and that flag-off cleanly restores the legacy spinner + refetch path.

> **Coordinates with M4 (BTQ1-457):** reuse the same staging validation accounts
> and ConfigCat targeting documented in the M4 staging verification runbook
> ([BTQ1-457](https://linear.app/xplor-central/issue/BTQ1-457/t10-staging-verification-runbook-and-manual-validation)).
> No new rollout machinery is introduced here.
>
> **Reference — plan doc (external):**
> `tasks/plan-inbox-realtime-optimistic-send-2026-08-03-TASKS.md` — T6 / §8.

---

## 1. What to look for

When `inboxRealtimeEnabled === true`, sending an SMS from `/inbox`:

1. Inserts a local **pending** outbound bubble immediately (no ApolloButton spinner).
2. Re-keys the bubble to the real `message_id` when the POST resolves.
3. Settles via realtime fanout: `message.created` → `message.sent` (pending clears;
   lifecycle classes advance; Sent By stays populated for self-sends).
4. Never refetches the conversation **list** after a successful send.
5. Other tabs / other users on the same open conversation see the outbound bubble
   from `message.created`, then pick up Sent By via **one** conversation-scoped
   GET after `message.sent`.
6. If fanout is missed after re-key, a ~30s safety timer runs **one** targeted
   conversation-page fetch and clears `pending` (never a list refetch).

Flag off ⇒ exact legacy spinner + `fetchThreads` / `selectThread(force)` /
`refreshState` path.

---

## 2. Prerequisites

### 2.1 Accounts & ConfigCat (reuse M4 / BTQ1-457)

- [ ] **Test account** — `inboxRealtimeEnabled` **ON** (same targeting as BTQ1-457).
- [ ] **Control account** — `inboxRealtimeEnabled` **OFF** (flag-off regression).
- [ ] Two users with access to the **test account** (for the two-user check).
- [ ] Server-side inbox WebSocket access flags enabled for the test account
      (same cross-team dependency as M1/M4):
  - `inbox_websocket_access_enabled`
  - `inbox_websocket_token_verification_enabled`

### 2.2 Staging environment

- [ ] Staging deploy includes optimistic send (T4/T5) + this verification doc.
- [ ] `VUE_APP_INBOX_WEBSOCKET_BASE_URL` points at the staging inbox WS
      (`wss://websocket.{ENV}.comm.xplorcs.com/inbox`).
- [ ] Open DevTools throughout: **Network → WS** and **Network → XHR/Fetch**.

---

## 3. Automated verification (agent-runnable)

Run from the repo root:

```bash
npm run test:unit -- inboxRealtime.integration
npm run test:unit
```

- [ ] `inboxRealtime.integration` passes (includes T6 outbound lifecycle scenarios).
- [ ] Full unit suite passes.

---

## 4. Manual staging script

Sign in as the **test account** user unless a step says otherwise. Keep the same
conversation open for two-tab steps.

### Phase A — Two tabs, same user, same conversation

1. Open `/inbox` (or `/{account_id}/inbox`) in **Tab A** and **Tab B**.
2. Confirm both tabs show an open WebSocket to the inbox connect URL and a
   `subscribed` frame (Network → WS).
3. In **Tab A**, send a message.
4. **Tab A expectations:**
   - [ ] Pending bubble appears immediately; composer clears; no send spinner.
   - [ ] Bubble re-keys / advances to created, then sent (lifecycle affordances).
   - [ ] Sent By shows the current user.
   - [ ] Network: **no** conversation-list GET after send; WS shows
         `message.created` then `message.sent`.
5. **Tab B expectations:**
   - [ ] Bubble appears from `message.created` (full body, not pending).
   - [ ] After `message.sent`, Sent By populates (one conversation-scoped GET is OK;
         **no** full thread-list refetch).

### Phase B — Two users, same account, same conversation

1. User 1 keeps the conversation open in Tab A.
2. Sign in as User 2 (same test account) in a separate browser/profile; open the
   same conversation.
3. User 1 sends a message.
4. **User 2 expectations:**
   - [ ] Bubble inserts on `message.created` with full body.
   - [ ] After `message.sent`, Sent By shows User 1 (via the targeted conversation
         GET path — not a list refetch).
5. Reverse direction: User 2 sends; User 1 observes the same created → sent /
   attribution behavior.
   - [ ] Both directions pass.

### Phase C — Flag-off regression (control account)

1. Sign in as the **control account** (`inboxRealtimeEnabled` OFF) — or temporarily
   disable the flag for the test account and reload.
2. Open `/inbox` and send a message.
3. Expectations:
   - [ ] No WebSocket connect attempt for inbox realtime.
   - [ ] Legacy spinner + post-send list/conversation refetch behavior.
   - [ ] No optimistic pending placeholder.

### Phase D — Reconnect mid-send (WS kill between created and sent)

1. Back on the **test account** with the flag ON; open a conversation; open DevTools → WS.
2. Send a message and wait until the pending bubble has re-keyed / `message.created`
   has landed (created lifecycle), **before** `message.sent`.
3. Force-close the WebSocket (DevTools → WS → close frame / Offline / kill the
   socket) so `message.sent` is missed on this tab.
4. Expectations:
   - [ ] Within ~30s the missed-event safety runs **one** targeted conversation-page
         fetch (contact messages), **not** a thread-list refetch.
   - [ ] `pending` clears; bubble settles to a final sent (or server) state.
   - [ ] No duplicate bubble for the same `message_id`.

---

## 5. Rollback

Disable `inboxRealtimeEnabled` in ConfigCat for the test account. Reload `/inbox`.
Behavior returns to the legacy spinner + refetch path (Phase C). No deploy required.

---

## 6. Verification status

| Item                                             | Status                               |
| ------------------------------------------------ | ------------------------------------ |
| `npm run test:unit -- inboxRealtime.integration` | ✅ Covered by T6 automated scenarios |
| `npm run test:unit` full suite                   | ✅ Run before merge                  |
| Runbook documented (this doc)                    | ✅ Done                              |
| Phase A — two tabs same user                     | ⏳ Manual on staging                 |
| Phase B — two users same account                 | ⏳ Manual on staging                 |
| Phase C — flag-off regression                    | ⏳ Manual on staging                 |
| Phase D — WS disconnect mid-send                 | ⏳ Manual on staging                 |

**Note on manual phases:** They require an interactive browser session against
staging plus ConfigCat targeting owned with M4 (BTQ1-457). An automated agent
cannot complete Phases A–D; a human on the implementation team should walk the
checklist and check the boxes (link screenshots / WS traces in the PR or Linear
issue).
