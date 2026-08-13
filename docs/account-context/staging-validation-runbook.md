# Account-Context Cutover — Staging Validation Runbook (flag on)

**Ticket:** BTQ2-106 (T54) — _Staging validation of end-to-end account-context cutover (flag on)_
**Project:** Xplor Growth Integration into Bridge — Stateless Multi-Account Sessions
**Scope:** `brandbot-frontend` only. This runbook validates that the account-context
model — account-prefixed routing, Axios v1→v2 rewrite, account switch + last-visited,
Bridge account-select, multitab isolation, membership picker, and the upgrade gate —
behaves correctly in **staging** when the `multiAccountEnabled` ConfigCat flag is
enabled for a test account, and that disabling the flag cleanly restores legacy
behavior with **no API redeploy**.

> **Assumption (per ticket):** the completed v2 API surface (`v2/accounts/{id}/…`) is
> already live in staging. If a required v2 endpoint is missing, **block the pilot and
> escalate as API prerequisite drift** (§6) — that is outside this task's assumed-complete
> API scope.
>
> **Reference — plan doc (external):** `tasks/plan-account-context-brandbot-2026-07-20-TASKS.md`
> — T12 (Linear T54), §4.3 and §8 deployment order.

---

## 1. What the cutover does (so you know what to look for)

The entire cutover is gated by **one** ConfigCat flag: **`multiAccountEnabled`**.
It is stored on the Vuex feature-flags state (`src/store/index.js`) and loaded per
account in `getConfigCat` (`src/store/actions.js`, ConfigCat `custom.account_id`
targeting). When it flips on, the following behaviors activate:

| Behavior | Where | Effect when flag ON |
|----------|-------|---------------------|
| Route table swap | `src/router/index.js` (`registerAccountScopedParent`, store watcher) | Flat account-scoped routes are removed and re-registered under a digits-only `/:account_id(\d+)` parent. |
| Prefix guard | `src/router/index.js` `router.beforeEach`; `accountScopedRedirect` in `src/router/accountScopedRoutes.js` | Flat URLs (e.g. `/dashboard`) redirect to `/{accountId}/dashboard`. |
| Per-tab account | `src/store/getters.js` `accountContextId`; `SET_ROUTE_ACCOUNT_ID` in `src/router/index.js` | `routeAccountId` is synced from the URL on every navigation and takes precedence over the session account. |
| Axios v2 rewrite | `src/api/AuthAxios.ts` (`applyAccountScope`, request interceptor) | Relative API URLs are rewritten to `v2/accounts/{accountId}/{path}`. |
| Account switch | `src/components/AccountSwitch.vue`, `src/App.vue` (`changeUser`), `src/utils/accountSwitchNavigation.ts` | Switch re-fetches ConfigCat for the target account and navigates to the prefixed path (preserving location where possible). |
| Bridge account-select | `src/App.vue`, `src/utils/bridgeAccountChange.ts` | When iframed as a Bridge Hub, `account-select` events map to a BrandBot account and drive the same switch flow. |
| Multitab isolation | `src/utils/multitabSync.js` | Legacy `context::refresh` broadcasts are **not sent** and incoming ones are **ignored** — tabs stay isolated per account. |
| Membership picker | `src/components/Account/AccountPicker.vue`, `/select-account` route, `membershipFailureRedirect` | No last account, or an inaccessible URL account, routes to `/select-account`. |
| Upgrade gate | `src/router/index.js` `checkAuth` / `resolveGuardGoodStanding`, `/upgrade` route | A suspended (not `good_standing`) URL account routes to `/upgrade`. |

Key constants (verify against code, do not hardcode elsewhere):

- Flag key: `multiAccountEnabled`
- Account scope prefix: `v2/accounts/` (`ACCOUNT_SCOPE_PREFIX`, `src/api/AuthAxios.ts`)
- Account picker path: `/select-account` (`ACCOUNT_PICKER_PATH`, `src/router/accountScopedRoutes.js`)
- Upgrade path: `/upgrade`
- Bridge event: `account-select` (`BRIDGE_ACCOUNT_SELECT_EVENT`, `src/utils/bridgeAccountChange.ts`)

**Paths that must stay on v1 even when the flag is on** (`isAccountScopeExcludedPath`,
`src/api/AuthAxios.ts`): `user`, `users/memberships`, `users/switch-membership`, and
anything under `auth/` or `oauth/`. These must **not** be rewritten — rewriting them
would break login/session.

---

## 2. Prerequisites

### 2.1 v2 API surface (cross-team dependency — assumed complete)

- [ ] The staging backend serves the account-scoped v2 surface at
      `v2/accounts/{accountId}/…` for the paths exercised below.
- [ ] The v2 sync mappings in `applyV2SyncPathMapping` (`src/api/AuthAxios.ts`) have
      live equivalents in staging:
  - `v2/contacts/lists` → `v2/accounts/{id}/contacts/lists/minimal`
  - `v2/contacts/lists/list-for-emails` → `v2/accounts/{id}/contacts/lists/list-for-emails-v2`

> **Blocker note:** these endpoints are owned by the backend team. If any 404s (§6),
> block the pilot and escalate — do not work around it in the frontend.

### 2.2 Deploy (T1 / plan §8, steps 1–2)

- [ ] Deploy the release candidate to staging via the **existing** staging deploy
      process (no new deploy tooling).
- [ ] Confirm `multiAccountEnabled` is **OFF by default** on the fresh deploy, then
      smoke legacy behavior (§3, Phase A).
- [ ] Only after Phase A looks good, enable `multiAccountEnabled` for the **test
      account** in ConfigCat, keeping a separate **control account** with the flag OFF.

### 2.3 Accounts under test

- [ ] **Test account** — `multiAccountEnabled` ON (numeric account id known).
- [ ] **Control account** — `multiAccountEnabled` OFF (regression baseline).
- [ ] (Optional) **Super-user** account with access to multiple accounts/brands for
      the picker and switch checks.

---

## 3. Manual verification checklist

Perform in a browser against the deployed **staging** environment. Keep DevTools
open (Network → **XHR/Fetch** for API rewrite, plus Console) throughout.

### Phase A — Flag OFF (legacy smoke, before enabling)

- [ ] Sign in to the **control account**. Land on flat routes (e.g. `/dashboard`,
      no `/{id}` prefix).
- [ ] Confirm API calls go to **legacy v1** paths (no `v2/accounts/{id}/…` prefix).
- [ ] Confirm normal navigation, account switch, and inbox behave as pre-cutover.

### Phase B — Flag ON (test account)

**B1 — Legacy redirect (flat → prefixed)**
- [ ] Navigate to a flat URL such as `/dashboard` (or open a legacy bookmark).
- [ ] Confirm redirect to `/{accountId}/dashboard`.
- [ ] Confirm agnostic/auth paths are **not** prefixed (e.g. `/login`, `/logout`,
      the OAuth callback, `/select-account`).

**B2 — Prefixed navigation**
- [ ] Click through the app (contacts, forms, settings, inbox, etc.).
- [ ] Confirm every account-scoped route carries the `/{accountId}` prefix and the
      view remounts on account change but reuses within-account navigations
      (`src/utils/routeViewKey.ts`).

**B3 — Axios v2 rewrite**
- [ ] In DevTools → Network, confirm account-scoped requests are rewritten to
      `…/v2/accounts/{accountId}/{path}` and return **200**.
- [ ] Confirm excluded paths stay on v1: `GET user`, `users/memberships`,
      `users/switch-membership`, and anything under `auth/` / `oauth/` are **not**
      rewritten.
- [ ] Confirm v2 sync mappings resolve (e.g. contact-list fetch hits
      `…/contacts/lists/minimal`).

**B4 — Account switch + last-visited**
- [ ] Use the account switcher to change to another accessible account.
- [ ] Confirm `users/switch-membership` (v1) fires, ConfigCat re-evaluates for the
      target account, and the URL moves to the target account's prefixed path
      (location preserved where valid, else `/dashboard`).
- [ ] Confirm the target account becomes the session's last-visited account on the
      next cold load (`user.current_account`).

**B5 — GH / Bridge account-select (if available)**
- [ ] _Growth Hub:_ trigger an account selection; confirm the
      `XplGH::afterAccountSelected` flow navigates to `/{accountId}/dashboard`.
- [ ] _Bridge Hub (if staging can iframe it):_ emit a Bridge `account-select`;
      confirm it maps to a BrandBot account (via memberships) and drives the same
      switch + navigate. If Bridge iframing is unavailable in staging, mark this
      **deferred** (covered by `tests/unit/utils/bridgeAccountChange.spec.ts`).

**B6 — Multitab isolation**
- [ ] Open **two tabs** on **two different accounts** (`/{A}/…` and `/{B}/…`).
- [ ] Switch account or navigate in tab A.
- [ ] Confirm tab B is **unaffected** — no forced reload, no account bleed
      (no `context::refresh` broadcast; `src/utils/multitabSync.js`).

**B7 — Membership picker**
- [ ] Sign in with **no resolvable last account** (or clear it) → confirm redirect
      to `/select-account` and the picker lists only accessible memberships.
- [ ] Manually visit `/{inaccessibleId}/dashboard` → confirm redirect to
      `/select-account` with the deep path preserved as `?redirect=`.
- [ ] Simulate a **mid-session 403** on a `v2/accounts/{id}/…` call (e.g. membership
      revoked) → confirm recovery routes to the picker
      (`recoverFromAccountContext403`, `src/api/AuthAxios.ts`).

**B8 — Upgrade gate**
- [ ] Visit a **suspended** account's URL (`good_standing: false`) → confirm redirect
      to `/upgrade` (except `/upgrade` itself and `/settings*`).
- [ ] Confirm a good-standing account is **not** gated.
- [ ] Confirm the gate uses the **URL account's** standing, not the session
      account's (`resolveGuardGoodStanding`) — multitab-safe.

### Phase C — Control account (regression)

- [ ] Repeat B1–B3 quickly on the control account and confirm **legacy** behavior
      (flat routes, v1 APIs) — proving the flag is the only switch.

---

## 4. Rollback verification (plan §8)

- [ ] Disable `multiAccountEnabled` for the test account in ConfigCat.
- [ ] Reload the app.
- [ ] Confirm flat routes are restored: the `/:account_id` parent is unregistered and
      `/{id}/…` URLs fall back to flat routes (store watcher in `src/router/index.js`).
- [ ] Confirm API calls revert to **legacy v1** (no `v2/accounts/{id}/…` rewrite).
- [ ] Confirm multitab `context::refresh` behavior returns to legacy.
- [ ] **Confirm no API redeploy is required** — rollback is a pure ConfigCat flag
      flip on the frontend side.

---

## 5. Automated verification (agent-runnable)

Release-candidate CI was run from the repo root and is **green**:

```
npm run lint        → 0 errors (4 pre-existing vue/require-default-prop warnings)
npm run typecheck   → pass (vue-tsc --noEmit)
npm run test:unit   → Test Suites: 511 passed, 511 total
                      Tests:       3 skipped, 5734 passed, 5737 total
npm run build       → built successfully (vite)
```

The unit suites already encode the behavioral contract exercised above:

```
tests/unit/api/AuthAxios.spec.ts                    (v1→v2 rewrite, exclusions, 403 recovery)
tests/unit/api/accountScopeStoreRef.spec.ts
tests/unit/router/accountScopedRoutes.spec.js       (prefix/redirect helpers)
tests/unit/router/accountScopedWiring.spec.js       (route-table swap)
tests/unit/router/legacyFlatRedirect.spec.js        (flat → prefixed)
tests/unit/router/routeAccountSync.spec.js          (per-tab routeAccountId)
tests/unit/router/membershipFailureGuard.spec.js    (picker)
tests/unit/router/billingGateGuard.spec.js          (upgrade gate)
tests/unit/utils/multitabSync.spec.js               (tab isolation)
tests/unit/utils/accountSwitchNavigation.spec.ts    (switch target)
tests/unit/utils/bridgeAccountChange.spec.ts        (Bridge account-select)
tests/unit/components/Account/AccountPicker.spec.js
```

---

## 6. Escalation — API prerequisite drift

If any account-scoped call returns **404 / 501** against `v2/accounts/{id}/…` (or a
v2 sync mapping has no live equivalent) while `multiAccountEnabled` is on:

1. **Do not** patch around it in the frontend.
2. **Block the pilot** and roll back the flag for the test account (§4).
3. Escalate to the backend team as **API prerequisite drift** — the missing endpoint
   is outside this task's assumed-complete v2 API scope. Record the exact failing
   path (rewritten URL from DevTools) in the ticket.

---

## 7. Verification status

| Item | Status |
|------|--------|
| Release-candidate CI green (lint / typecheck / unit / build) | ✅ Done (see §5) |
| Runbook documented (this doc) | ✅ Done |
| Phase A/B/C staging checklist (§3) | ⏳ Manual — requires staging deploy + ConfigCat |
| Rollback verification (§4) | ⏳ Manual — requires staging + ConfigCat |

**Note on manual steps (§3–§4):** These require the release candidate deployed to
staging, ConfigCat flag control for a test/control account, and (for B5) a Bridge
Hub iframe context — none of which can be driven from an automated agent
environment. A human on the implementation team should walk through §3 and §4 once
the candidate is deployed and check the boxes above, linking the completed run (or
DevTools screenshots) in the T54 ticket / PR.
