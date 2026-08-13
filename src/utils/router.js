import store from '@/store';
import { accountScopedPath } from '@/router/accountScopedRoutes';

/**
 * Prefix a flat absolute path with the active `/{account_id}` when the
 * `multiAccountEnabled` flag is on, so hardcoded navigation targets — SPA
 * `router.push` targets, but especially hard navigations (`window.location.href`
 * / `window.location.assign`) that bypass the router's account-aware guard —
 * emit account-prefixed URLs (plan §4.2.4 / §8, Linear BTQ2-100).
 *
 * With the flag off the path is returned unchanged (flat flow, zero behavioral
 * change). Account-agnostic paths (`/login`, `/signup`, …), already-prefixed
 * paths, and relative targets are also returned unchanged.
 *
 * The account id defaults to `accountContextId` (the per-tab URL account when
 * available, otherwise the session's current account). Callers that navigate as
 * part of switching into a *different* account (HQ sync, franchisee switch,
 * account switcher) must pass that account's id explicitly, because the current
 * route still reflects the previous account until the hard navigation lands.
 *
 * @param {string} path - flat absolute target path (may include query/hash)
 * @param {{ accountId?: string|number|null }} [options]
 * @returns {string}
 */
export function buildAccountScopedHref(path, { accountId } = {}) {
  if (!store.getters?.featureFlags?.multiAccountEnabled) {
    return path;
  }
  const resolvedAccountId =
    accountId === undefined || accountId === null || accountId === ''
      ? store.getters.accountContextId
      : accountId;
  return accountScopedPath(path, resolvedAccountId);
}

/**
 * Re-evaluate ConfigCat for the account being switched *into*, then build an
 * account-scoped href from that account's `multiAccountEnabled` value.
 *
 * Account-switch hard redirects must not use the previous account's flag: with
 * the flag still `true` from the account being left, a non-pilot target would
 * emit `/{id}/…`, cold-load as NotFound (parent never registered), and stay
 * stranded because `unregisterAccountScopedParent` is a no-op when the parent
 * was never added. Mirrors the target-aware `getConfigCat` step in
 * `App.vue` `changeUser` (BTQ2-100).
 *
 * When the prior account already had the flag on, pass an explicit `accountId`
 * override so ConfigCat does not target the still-prefixed URL of the account
 * being left. When the prior flag is off, default targeting falls through to
 * the refreshed session `current_account`.
 *
 * Membership switch has already succeeded by the time callers await this, so a
 * ConfigCat failure must not reject: fire-and-forget `.then()` call sites would
 * otherwise skip the hard redirect (stuck loading, session on the new account
 * while the URL still shows the old one). On failure, return the flat path —
 * cold load re-fetches ConfigCat for the new session and can re-prefix — rather
 * than risk a stale prior-account flag emitting a `/{id}/…` URL that NotFounds
 * on a non-pilot target.
 *
 * @param {string} path - flat absolute target path (may include query/hash)
 * @param {{ accountId: string|number }} options
 * @returns {Promise<string>}
 */
export async function buildAccountScopedHrefAfterSwitch(path, { accountId }) {
  try {
    const multiAccountEnabledBefore =
      store.getters?.featureFlags?.multiAccountEnabled;
    await store.dispatch(
      'getConfigCat',
      multiAccountEnabledBefore && accountId ? { accountId } : undefined
    );
  } catch {
    return path;
  }
  return buildAccountScopedHref(path, { accountId });
}

/**
 * Whether the membership-failure recovery flow (Linear T52) may run.
 *
 * Prefer the already-loaded URL-targeted `multiAccountEnabled` flag. When that
 * is false — typical for an inaccessible / unknown URL account that is not in
 * the ConfigCat rollout — peek `multiAccountEnabled` for the session
 * `current_account` without committing flags, so recovery eligibility does not
 * expand the pilot onto a non-pilot URL account or retarget other flags.
 *
 * @param {{ getters?: object, state?: object, dispatch?: Function }} vuexStore
 * @returns {Promise<boolean>}
 */
export async function ensureMultiAccountRecoveryEnabled(vuexStore) {
  if (vuexStore?.getters?.featureFlags?.multiAccountEnabled) {
    return true;
  }
  const sessionId = vuexStore?.state?.user?.current_account?.id;
  if (sessionId === undefined || sessionId === null || sessionId === '') {
    return false;
  }
  if (typeof vuexStore.dispatch !== 'function') {
    return false;
  }
  try {
    return Boolean(
      await vuexStore.dispatch('peekMultiAccountEnabled', {
        accountId: sessionId,
      })
    );
  } catch {
    return false;
  }
}

/**
 * Navigates to the given path only if different from the current route.
 * Prevents "Navigation duplicated" when clicking the current tab and
 * "Navigation cancelled" when double-clicking (second navigation cancels the
 * first).
 *
 * When `multiAccountEnabled` is on the target is first rewritten to carry the
 * active `/{account_id}` so the comparison is made against the prefixed URL the
 * router actually lands on. Without this the flat target (e.g.
 * `/account/templates`) never equals the current prefixed path (e.g.
 * `/123/account/templates`), so clicking the active tab would push a redundant
 * navigation that the account-aware guard has to re-prefix.
 *
 * @param {Object} router - Vue Router instance (e.g. this.$router)
 * @param {Object} route - Current route object (e.g. this.$route)
 * @param {string} path - Target path to navigate to
 */
export function navigateIfDifferent(router, route, path) {
  const target = buildAccountScopedHref(path);
  if (route.path !== target) {
    const promise = router.push(target);
    // push() may return undefined in tests (mocked router); wrap to safely call catch
    (promise && promise.catch ? promise : Promise.resolve()).catch(() => {
      // Swallow NavigationDuplicated and NavigationCancelled - expected when
      // clicking the same tab or double-clicking rapidly
    });
  }
}
