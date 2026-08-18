/**
 * Account-scoped routing helpers for the Bridge Hub multi-account work
 * (Linear BTQ2-96 / plan §4.2.1–4.2.2).
 *
 * This module is intentionally pure and side-effect free aside from
 * `installAccountIdNamedNavigation`, which only wraps router methods. Route
 * record builders do not touch the live table — the swap (remove flat, add
 * nested under `/:account_id`) behind `multiAccountEnabled` lives in the
 * router module. With the flag off, the flat table is unchanged.
 *
 * SPA path shape is `/{account_id}/…` (digits only), never
 * `/accounts/:accountId/…`. The digits-only constraint is what keeps the parent
 * from ever capturing `login`, `settings`, `account`, etc. (plan §8).
 */
import { h } from 'vue';
import { RouterView } from 'vue-router';

// Entry point for the account picker shell shown when an authenticated user has
// no last-used account to fall back to (plan §4.2.3). The full picker UI lands
// in T52; until then this path renders a lightweight placeholder. It is kept
// account-agnostic so navigating to it never re-triggers the legacy flat-URL
// redirect below (which would otherwise loop).
export const ACCOUNT_PICKER_PATH = '/select-account';

// Account-scoped paths that must not survive an account change (picker pick or
// AccountSwitch). `/upgrade` is standing-specific — restoring it under a
// good-standing account is wrong; checkAuth re-routes when standing requires it.
export const NON_PRESERVABLE_ACCOUNT_PATHS = new Set(['/upgrade']);

// Route params that identify a listing/settings shape rather than a specific
// entity. Any other param (id, uuid, …) means the deep link is resource-scoped
// and must not be restored under a different account (matches AccountSwitch).
// `pathMatch` is vue-router's catch-all (NotFound) param — present on cold
// `/{id}/…` loads before the account parent is registered; it is not an entity id.
export const NON_RESOURCE_ROUTE_PARAMS = new Set([
  'account_id',
  'tab',
  'type',
  'pathMatch',
]);

/**
 * True when route params include an entity id beyond account/listing keys.
 * Used by AccountSwitch and the membership-failure picker so
 * `/{account}/campaigns/:uuid` is not opened under another account.
 *
 * @param {Record<string, unknown>|null|undefined} params
 * @returns {boolean}
 */
export function routeHasResourceParams(params) {
  if (!params || typeof params !== 'object') {
    return false;
  }
  return Object.keys(params).some((key) => !NON_RESOURCE_ROUTE_PARAMS.has(key));
}

// Numeric ids and UUID-shaped segments in a deep path (e.g. `/campaigns/:uuid`).
// Used when callers only have `window.location` and cannot supply matched route
// params (AuthAxios 403 recovery), so entity deep links are still dropped.
const ENTITY_ID_PATH_SEGMENT =
  /^(?:\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * True when a flat (account-prefix-stripped) path contains an entity id segment.
 * Complements `routeHasResourceParams` for location objects built without a
 * matched vue-router `params` bag.
 *
 * @param {unknown} path
 * @returns {boolean}
 */
export function pathHasEntityIdSegment(path) {
  if (typeof path !== 'string' || !path) {
    return false;
  }
  const segments = path.split(/[?#]/)[0].split('/').filter(Boolean);
  if (segments.length < 2) {
    return false;
  }
  return segments.some((segment) => ENTITY_ID_PATH_SEGMENT.test(segment));
}

// Paths that stay account-agnostic (auth / onboarding / infra). Everything else
// in the router table is treated as an account-scoped product/settings route.
export const ACCOUNT_AGNOSTIC_PATHS = new Set([
  '/',
  '/legacy-login',
  '/login',
  '/callback',
  '/bridge-callback',
  '/logout',
  '/browser',
  '/signup/pike13',
  '/signup',
  '/forgot-password',
  '/reset-password/:token',
  '/confirm-needed',
  '/confirm/email/:uuid',
  '/confirm/invitation/:uuid',
  '/health',
  '/demo/landing-page',
  ACCOUNT_PICKER_PATH,
]);

// Digits-only parent param. Exported so callers/tests share one source of truth.
export const ACCOUNT_SCOPED_PARENT_PATH = '/:account_id(\\d+)';

// First path segments that stay account-agnostic, derived from
// ACCOUNT_AGNOSTIC_PATHS so there is one source of truth. Used by the string
// path helpers below (which only see a concrete `/foo/bar` string, not a
// matched route record) to decide whether a hardcoded absolute path should be
// prefixed with `/:account_id`.
const ACCOUNT_AGNOSTIC_FIRST_SEGMENTS = new Set(
  [...ACCOUNT_AGNOSTIC_PATHS].map((path) => path.split('/')[1]).filter(Boolean)
);

/**
 * True when a concrete absolute path string belongs to an account-agnostic
 * route (auth / onboarding / infra) and therefore must never be prefixed with
 * `/:account_id`. Query strings and hashes are ignored. Non-absolute strings
 * and the bare root (`/`) are treated as agnostic so they are left untouched.
 */
export function isAccountAgnosticPath(path) {
  if (typeof path !== 'string' || !path.startsWith('/')) {
    return true;
  }
  const firstSegment = path.split(/[?#]/)[0].split('/')[1] ?? '';
  if (firstSegment === '') {
    return true;
  }
  return ACCOUNT_AGNOSTIC_FIRST_SEGMENTS.has(firstSegment);
}

/**
 * Prefix a flat, account-scoped absolute path with `/{accountId}` so hardcoded
 * navigation targets (`router.push('/dashboard')`, `window.location.href =
 * '/dashboard'`, …) land inside the account context when `multiAccountEnabled`
 * is on. The complement to `stripAccountIdPrefix`.
 *
 * Left unchanged: relative/non-string paths, already-prefixed paths
 * (`/123/dashboard`), account-agnostic paths (`/login`, `/signup`, …), and any
 * call where `accountId` is missing. Query string and hash are preserved
 * because the account id is prepended to the front of the path.
 *
 * Pure and flag-unaware; the store-backed wrapper (`buildAccountScopedHref` in
 * `@/utils/router`) is what gates on the flag. Kept here so the flag-off
 * behavior (flat paths) and the agnostic-path list live in one module.
 */
export function accountScopedPath(path, accountId) {
  if (typeof path !== 'string' || !path.startsWith('/')) {
    return path;
  }
  if (accountId === undefined || accountId === null || accountId === '') {
    return path;
  }
  if (/^\/\d+(\/|$)/.test(path)) {
    return path;
  }
  if (isAccountAgnosticPath(path)) {
    return path;
  }
  return `/${accountId}${path}`;
}

// Lightweight layout for the numeric `/:account_id` parent: it owns no chrome,
// it just renders the matched account-scoped child.
export const AccountScopedLayout = {
  name: 'AccountScopedLayout',
  render: () => h(RouterView),
};

function isCatchAllPath(path) {
  return typeof path === 'string' && path.startsWith('/:pathMatch');
}

/**
 * Strip a leading digits-only `/:account_id` segment from a path so
 * account-agnostic path logic can treat `/{account_id}/campaigns` the same as
 * the flat `/campaigns`. Paths without a numeric first segment are returned
 * unchanged.
 */
export function stripAccountIdPrefix(path) {
  return typeof path === 'string' ? path.replace(/^\/\d+(?=\/|$)/, '') : path;
}

/**
 * Extract a leading digits-only account id from a path (`/{account_id}/…`).
 * Returns null when the first segment is missing or non-numeric.
 *
 * Used on cold opens of `/{account_id}/…` before the account-scoped parent is
 * registered: the URL still matches NotFound (no `params.account_id`), but the
 * path carries the tab's account for ConfigCat targeting / route sync.
 */
export function accountIdFromPath(path) {
  if (typeof path !== 'string') {
    return null;
  }
  const match = path.match(/^\/(\d+)(?:\/|$)/);
  return match ? match[1] : null;
}

/**
 * Decide whether an in-progress navigation to an account-scoped route should be
 * rewritten to carry the active `:account_id`, so navigation preserves the
 * account context (BTQ2-96 "prefer relative child navigation" — implemented
 * centrally instead of editing every call site).
 *
 * Returns a redirect location `{ path, query, hash }` when `to` is an
 * account-scoped path and an `accountId` is known, otherwise `null` (proceed
 * as-is). Already-prefixed paths and account-agnostic routes are left untouched.
 *
 * When the flag is on, the flat account-scoped routes are swapped out for the
 * `/:account_id` nested ones, so a bare `/dashboard` no longer matches a real
 * route (it falls to the catch-all). We therefore can't rely on `to` having
 * matched a real record; instead `isAccountScopedTarget` is consulted to
 * confirm the prefixed path resolves to a real route before redirecting (so a
 * genuine typo isn't pointlessly prefixed).
 *
 * @param {import('vue-router').RouteLocationNormalized} to - resolved target
 * @param {string|number|undefined|null} accountId - active account id
 * @param {(path: string) => boolean} [isAccountScopedTarget] - returns true when
 *   the given account-prefixed path resolves to a real route
 */
export function accountScopedRedirect(to, accountId, isAccountScopedTarget) {
  if (accountId === undefined || accountId === null || accountId === '') {
    return null;
  }
  // Already under the numeric parent (by param or by a digits-first path).
  if (to.params?.account_id || /^\/\d+(\/|$)/.test(to.path)) {
    return null;
  }
  // Agnostic routes always stay flat. Prefer the matched *pattern*
  // (e.g. `/reset-password/:token`) when a real record matched. Also check the
  // concrete `to.path`: intentional `{ name: 'NotFound' }` redirects resolve to
  // the catch-all at `/`, and prefixing that yields `/{accountId}/` — a real
  // account index that redirects to the dashboard. Swapped-out flat paths still
  // hit NotFound but keep their concrete path (e.g. `/dashboard`), so they
  // continue through to the isAccountScopedTarget check below.
  const pattern = to.matched?.[0]?.path ?? to.path;
  if (
    ACCOUNT_AGNOSTIC_PATHS.has(pattern) ||
    ACCOUNT_AGNOSTIC_PATHS.has(to.path)
  ) {
    return null;
  }
  const target = `/${accountId}${to.path}`;
  if (
    typeof isAccountScopedTarget === 'function' &&
    !isAccountScopedTarget(target)
  ) {
    return null;
  }
  return { path: target, query: to.query, hash: to.hash };
}

/**
 * Resolve the active account id for the account-aware navigation guard.
 *
 * Precedence (highest first):
 *   1. `routeAccountId` — the per-tab URL account committed on the last
 *      navigation (via `SET_ROUTE_ACCOUNT_ID`). This is the authoritative
 *      per-tab account under `multiAccountEnabled`, so it is preferred over
 *      `from`. It matters for an in-app account switch (T49): the SPA
 *      `router.push('/{newId}/…')` commits `routeAccountId = newId` in a
 *      `beforeEach` before any per-route `beforeEnter` runs, so if that target
 *      is then redirected to a flat account-scoped path (e.g. `/upgrade` when
 *      the new account is not in good standing), the redirect is re-prefixed
 *      with the NEW account instead of the stale `from` account.
 *   2. `fromAccountId` — the account id of the route being left. Fallback for
 *      the earliest navigation before `routeAccountId` has been set.
 *   3. `sessionAccountId` — the session's last-used account, for entry from
 *      account-agnostic pages (e.g. right after login).
 *
 * In ordinary in-account navigation `routeAccountId` and `fromAccountId` agree
 * (both reflect the last committed route), so this only changes behavior in the
 * account-switch redirect chain described above.
 *
 * @param {{ routeAccountId?: string|number|null,
 *   fromAccountId?: string|number|null,
 *   sessionAccountId?: string|number|null }} [sources]
 * @returns {string|number|null} the resolved account id, or `null` when none is
 *   known (the caller then defers to the account-picker fallback).
 */
export function resolveGuardAccountId({
  routeAccountId,
  fromAccountId,
  sessionAccountId,
} = {}) {
  const isPresent = (value) =>
    value !== undefined && value !== null && value !== '';
  if (isPresent(routeAccountId)) {
    return routeAccountId;
  }
  if (isPresent(fromAccountId)) {
    return fromAccountId;
  }
  if (isPresent(sessionAccountId)) {
    return sessionAccountId;
  }
  return null;
}

/**
 * Legacy flat-URL picker fallback (plan §4.2.3 / Linear T45).
 *
 * Companion to `accountScopedRedirect`: that function handles the case where a
 * last-used account IS known (redirect to `/{accountId}{path}`). This handles
 * the remaining case — an authenticated user with NO last-used account landing
 * on a flat account-scoped route (e.g. a bookmark to `/dashboard`). With the
 * flag on, the flat routes are swapped out for their `/:account_id` nested
 * forms, so such a URL resolves to NotFound and there is no account to prefix
 * with; route the user to the account picker entry point instead (placeholder
 * shell until T52 wires the full UI).
 *
 * Agnostic routes, already-prefixed paths, and genuine 404s are left alone.
 * Whether a flat path is a *real* account-scoped route (rather than a typo) is
 * decided by the injected `isAccountScopedTarget` probe — the same
 * dependency-injection pattern `accountScopedRedirect` uses — e.g.
 * `(path) => router.resolve(`/1${path}`).name !== 'NotFound'`.
 *
 * @param {import('vue-router').RouteLocationNormalized} to - resolved target
 * @param {{ isLoggedIn?: boolean, accountId?: string|number|null }} context
 * @param {(path: string) => boolean} [isAccountScopedTarget] - true when the
 *   given flat path resolves to a real account-scoped route under a prefix
 * @returns {{ path: string } | null}
 */
export function accountPickerRedirect(
  to,
  { isLoggedIn, accountId } = {},
  isAccountScopedTarget
) {
  // Only the "authenticated, no last-used account" case; accountScopedRedirect
  // owns everything where an account id is available.
  if (!isLoggedIn || accountId) {
    return null;
  }
  // Never send an already account-prefixed path to the picker.
  if (to.params?.account_id || /^\/\d+(\/|$)/.test(to.path)) {
    return null;
  }
  // Agnostic routes stay flat (matched pattern for params like
  // `/reset-password/:token`, and the concrete path for `{ name: 'NotFound' }`
  // redirects that resolve to `/`).
  const pattern = to.matched?.[0]?.path ?? to.path;
  if (
    ACCOUNT_AGNOSTIC_PATHS.has(pattern) ||
    ACCOUNT_AGNOSTIC_PATHS.has(to.path)
  ) {
    return null;
  }
  // Only real account-scoped routes go to the picker; a genuine typo does not.
  if (
    typeof isAccountScopedTarget === 'function' &&
    !isAccountScopedTarget(to.path)
  ) {
    return null;
  }
  return { path: ACCOUNT_PICKER_PATH };
}

/**
 * True when `accountId` is in the user's memberships (Linear T52). Membership
 * presence only — `good_standing` is ignored (suspended accounts go through
 * /upgrade, T53). Compared as strings (route ids are strings, membership ids
 * numbers).
 *
 * @param {Array<{ id?: number|string }>} memberships
 * @param {string|number|null|undefined} accountId
 */
export function isAccessibleAccount(memberships, accountId) {
  if (accountId === undefined || accountId === null || accountId === '') {
    return false;
  }
  if (!Array.isArray(memberships)) {
    return false;
  }
  const target = String(accountId);
  return memberships.some((m) => m != null && String(m.id) === target);
}

/**
 * Serialize a Vue Router `query` object to `?a=b&c=d` (empty when nothing to
 * serialize). Mirrors Vue Router: `null` → bare key, arrays repeat, keys/values
 * percent-encoded. Preserves deep-link query across the picker redirect.
 */
function serializeQuery(query) {
  if (!query || typeof query !== 'object') {
    return '';
  }
  const parts = [];
  Object.keys(query).forEach((key) => {
    const value = query[key];
    const encodedKey = encodeURIComponent(key);
    const push = (v) =>
      parts.push(
        v === null || v === undefined
          ? encodedKey
          : `${encodedKey}=${encodeURIComponent(String(v))}`
      );
    if (Array.isArray(value)) {
      value.forEach(push);
    } else {
      push(value);
    }
  });
  return parts.length ? `?${parts.join('&')}` : '';
}

/**
 * Picker redirect when the URL account is not in `memberships` (Linear T52) —
 * the membership-failure case, NOT `good_standing` (that's /upgrade, T53). Only
 * call once memberships are loaded (an empty list fails every account). The
 * attempted deep link (path + query + hash) is preserved as a `redirect` query.
 *
 * @param {{ path?: string, params?: Record<string, unknown>, query?: Record<string, unknown>, hash?: string }} to
 *   route-like location (only path/params.account_id/query/hash are read);
 *   accepts a vue-router `RouteLocationNormalized` or the AuthAxios 403 handler's
 *   `window.location`-derived object.
 * @param {{ isLoggedIn?: boolean, memberships?: Array }} context
 * @returns {{ path: string, query?: { redirect: string } } | null}
 */
export function membershipFailureRedirect(
  to,
  { isLoggedIn, memberships } = {}
) {
  if (!isLoggedIn) {
    return null;
  }
  const accountId = to?.params?.account_id ?? accountIdFromPath(to?.path ?? '');
  if (accountId === undefined || accountId === null || accountId === '') {
    return null;
  }
  // Never bounce the picker route itself (it is account-agnostic anyway).
  if (to?.path === ACCOUNT_PICKER_PATH) {
    return null;
  }
  if (isAccessibleAccount(memberships, accountId)) {
    return null;
  }
  const deepPath = stripAccountIdPrefix(to?.path ?? '');
  const hash = typeof to?.hash === 'string' ? to.hash : '';
  const queryStr = serializeQuery(to?.query);
  // Bare account root (`/999`) strips to empty; keep query/hash via a dashboard
  // redirect so that state is restored under the chosen account.
  const hasSuffix = Boolean(queryStr || hash);
  if ((deepPath && deepPath !== '/') || hasSuffix) {
    const pathForRedirect =
      deepPath && deepPath !== '/' ? deepPath : '/dashboard';
    // Auth / onboarding paths (`/logout`, `/login`, …) and standing-only paths
    // (`/upgrade`) are not restorable product deep links — restoring them after
    // pick can sign the user out or land a good-standing account on /upgrade.
    // Resource entity paths (`/campaigns/:uuid`, …) are also dropped so a pick
    // does not open another account's entity id (matches AccountSwitch). Path
    // segment detection covers callers that only set `params.account_id`
    // (AuthAxios mid-session recovery from `window.location`).
    if (
      isAccountAgnosticPath(pathForRedirect) ||
      NON_PRESERVABLE_ACCOUNT_PATHS.has(pathForRedirect) ||
      routeHasResourceParams(to?.params) ||
      pathHasEntityIdSegment(pathForRedirect)
    ) {
      return { path: ACCOUNT_PICKER_PATH };
    }
    const redirect = `${pathForRedirect}${queryStr}${hash}`;
    return { path: ACCOUNT_PICKER_PATH, query: { redirect } };
  }
  return { path: ACCOUNT_PICKER_PATH };
}

/**
 * True when `value` is a safe same-origin in-app path (Linear T52). Guards the
 * picker's `?redirect=` open-redirect: must be absolute (`/…`), not
 * protocol-relative (`//evil.com`), and backslash-free (`\` normalizes to `/`).
 * Bare `/` is rejected (no deep link to restore).
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isSafeInternalRedirect(value) {
  return (
    typeof value === 'string' &&
    value.length > 1 &&
    value[0] === '/' &&
    value[1] !== '/' &&
    value[1] !== '\\' &&
    !value.includes('\\')
  );
}

/**
 * Build the destination for a picked account (Linear T52). Selection lands the
 * user on the prior deep path under the chosen account when it is still a real
 * route, otherwise on that account's dashboard.
 *
 * Account-agnostic redirects (`/logout`, `/login`, …) and non-preservable
 * paths (`/upgrade`) always fall back to the dashboard — they are not
 * restorable product deep links after an account pick (especially on the
 * non-enrolled flat hard-nav path). Standing redirects are checkAuth's job.
 *
 * @param {string|number} accountId - chosen account id
 * @param {string|null|undefined} redirect - prior deep link (account-stripped
 *   path, optionally carrying its original `?query` and `#hash`)
 * @param {(path: string) => boolean} [isValidTarget] - true when the prefixed
 *   deep path resolves to a real route (a typo/removed route falls to dashboard)
 * @returns {string}
 */
export function accountPickerTarget(accountId, redirect, isValidTarget) {
  const base = `/${accountId}`;
  if (
    typeof redirect === 'string' &&
    redirect.startsWith('/') &&
    redirect !== '/'
  ) {
    const stripped = stripAccountIdPrefix(redirect);
    const pathOnly = stripped.split(/[?#]/)[0];
    if (
      isAccountAgnosticPath(stripped) ||
      NON_PRESERVABLE_ACCOUNT_PATHS.has(pathOnly)
    ) {
      return `${base}/dashboard`;
    }
    const target = `${base}${stripped}`;
    if (typeof isValidTarget !== 'function' || isValidTarget(target)) {
      return target;
    }
  }
  return `${base}/dashboard`;
}

/**
 * Re-prefix an absolute redirect target with the active account id so redirects
 * defined on account-scoped routes keep the user inside the account context.
 * Relative targets and non-path objects are returned unchanged.
 */
export function prefixRedirectTarget(target, accountId) {
  if (typeof target === 'string') {
    return target.startsWith('/') ? `/${accountId}${target}` : target;
  }
  if (
    target &&
    typeof target === 'object' &&
    typeof target.path === 'string' &&
    target.path.startsWith('/')
  ) {
    return { ...target, path: `/${accountId}${target.path}` };
  }
  return target;
}

/**
 * Turn a flat account-scoped route into a child of the numeric parent: make the
 * path relative and keep redirects pointing at the active account by
 * re-prefixing absolute targets with `/:account_id`. The route name is kept so
 * components that key off `route.name` behave identically whether the route is
 * flat or nested — this relies on the flat form being removed when the nested
 * form is registered (see the router wiring), avoiding duplicate names. The
 * input route object is never mutated.
 */
export function toAccountScopedChild(route) {
  const child = { ...route };

  if (typeof child.path === 'string' && child.path.startsWith('/')) {
    child.path = child.path.slice(1);
  }

  if (typeof route.redirect === 'string' && route.redirect.startsWith('/')) {
    const target = route.redirect;
    child.redirect = (to) => `/${to.params.account_id}${target}`;
  } else if (typeof route.redirect === 'function') {
    const originalRedirect = route.redirect;
    child.redirect = (to) =>
      prefixRedirectTarget(originalRedirect(to), to.params.account_id);
  }

  if (Array.isArray(route.children)) {
    child.children = route.children.map(toAccountScopedChild);
  }

  return child;
}

/**
 * Given the full flat route table, return the subset that is account-scoped
 * (everything that is not explicitly agnostic and is not the catch-all).
 */
export function selectAccountScopedRoutes(routes) {
  return routes.filter(
    (route) =>
      !ACCOUNT_AGNOSTIC_PATHS.has(route.path) && !isCatchAllPath(route.path)
  );
}

/**
 * Build the digits-only `/:account_id` parent route whose children mirror the
 * account-scoped routes from the flat table. Registering this parent is purely
 * additive; the flat routes it derives from are cloned, never mutated.
 */
export function buildAccountScopedParent(routes) {
  return {
    path: ACCOUNT_SCOPED_PARENT_PATH,
    component: AccountScopedLayout,
    children: [
      {
        path: '',
        redirect: (to) => `/${to.params.account_id}/dashboard`,
      },
      ...selectAccountScopedRoutes(routes).map(toAccountScopedChild),
    ],
  };
}

/**
 * True when the named route record lives under the digits-only account parent
 * (its resolved path includes `:account_id`).
 */
export function routeNeedsAccountId(router, name) {
  if (name == null) {
    return false;
  }
  const record = router.getRoutes().find((route) => route.name === name);
  return Boolean(record && /:account_id/.test(record.path));
}

/**
 * Ensure a named navigation to an account-scoped route carries `:account_id`.
 *
 * Keeping nested route names while removing the flat table means
 * `router.push({ name })` / `router.resolve({ name })` target children of
 * `/:account_id`, which require that param. Vue Router only fills missing
 * params from the *current* location, so named navigations from agnostic
 * pages (e.g. `/login`) — or any moment current params lack `account_id` —
 * throw before the path-prefixing guard can run. Path-based targets are left
 * alone; the beforeEach guard handles those.
 *
 * @param {import('vue-router').RouteLocationRaw} to
 * @param {string|number|undefined|null} accountId
 * @param {(name: string|symbol) => boolean} needsAccountId
 * @returns {import('vue-router').RouteLocationRaw}
 */
export function withAccountIdForNamedLocation(to, accountId, needsAccountId) {
  if (accountId === undefined || accountId === null || accountId === '') {
    return to;
  }
  if (to == null || typeof to !== 'object' || Array.isArray(to)) {
    return to;
  }
  if (to.name == null || typeof to.path === 'string') {
    // Path-based objects are handled by accountScopedRedirect.
    return to;
  }
  if (to.params?.account_id != null && to.params.account_id !== '') {
    return to;
  }
  if (typeof needsAccountId === 'function' && !needsAccountId(to.name)) {
    return to;
  }
  return {
    ...to,
    params: {
      ...to.params,
      account_id: String(accountId),
    },
  };
}

/**
 * Wrap `router.resolve` / `push` / `replace` so named navigations to
 * account-scoped routes get `:account_id` injected (call-site agnostic).
 * Patching `resolve` alone is not enough: `push`/`replace` close over the
 * internal resolve function, and RouterLink goes through `router.resolve`.
 *
 * @param {import('vue-router').Router} router
 * @param {{ getAccountId: (currentLocation?: import('vue-router').RouteLocationNormalizedLoaded) => string|number|undefined|null, isEnabled: () => boolean }} options
 */
export function installAccountIdNamedNavigation(
  router,
  { getAccountId, isEnabled }
) {
  if (
    typeof router?.resolve !== 'function' ||
    typeof router?.push !== 'function' ||
    typeof router?.replace !== 'function'
  ) {
    return;
  }

  const needsAccountId = (name) => routeNeedsAccountId(router, name);

  const inject = (to, currentLocation) => {
    if (!isEnabled()) {
      return to;
    }
    return withAccountIdForNamedLocation(
      to,
      getAccountId(currentLocation),
      needsAccountId
    );
  };

  const originalResolve = router.resolve.bind(router);
  router.resolve = (to, currentLocation) =>
    originalResolve(inject(to, currentLocation), currentLocation);

  const originalPush = router.push.bind(router);
  router.push = (to) => originalPush(inject(to));

  const originalReplace = router.replace.bind(router);
  router.replace = (to) => originalReplace(inject(to));
}
