interface RouteLike {
  name?: unknown;
  path?: unknown;
  fullPath?: unknown;
  params?: Record<string, unknown> | null;
}

/** Stable key for routes without an account id — matches pre-key router-view reuse. */
export const LEGACY_ROUTE_VIEW_KEY = 'app-route-view';

/**
 * Build a top-level router-view key.
 *
 * Do not gate on `multiAccountEnabled`: flags load asynchronously in App
 * `mounted2` after first paint. Gating caused the key to flip from the legacy
 * value to a path/account key on every multi-account boot, remounting the
 * router-view (and firing the fade) before any account-scoped redirect.
 *
 * Account-scoped routes key only by `account_id` so in-account navigations
 * reuse AccountScopedLayout, while account switches remount. Routes without
 * an account id keep a stable key so query-only and same-component navigations
 * reuse the page instance (previous no-`:key` behavior).
 */
export function buildRouteViewKey(route: RouteLike | null | undefined): string {
  const accountId = route?.params?.account_id;
  if (accountId === undefined || accountId === null || accountId === '') {
    return LEGACY_ROUTE_VIEW_KEY;
  }

  // Top-level Component is always AccountScopedLayout for account-scoped
  // routes; key only by account so in-account navigations reuse the layout
  // and only account switches remount (and trigger the App fade transition).
  return `account:${accountId}`;
}
