import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
} from 'axios';
import { getAuthHeader } from '@/auth/authHeader';
import { getAccountScopeStore } from '@/api/accountScopeStoreRef';
import {
  ACCOUNT_PICKER_PATH,
  accountIdFromPath,
  isAccessibleAccount,
  membershipFailureRedirect,
} from '@/router/accountScopedRoutes';

/** Request config extended for 401 retry (not part of axios types). */
type AuthAxiosRequestConfig = AxiosRequestConfig & { retry?: boolean };

const API_URL = process.env.VUE_APP_API_URL;
const DEBUG = process.env.VUE_APP_DEBUG === 'true';

/** Prefix applied to account-scoped requests (plan §4.2.6 / §5.1). */
export const ACCOUNT_SCOPE_PREFIX = 'v2/accounts/';

/**
 * Paths that must stay on legacy v1 even when the account-scope rewrite is
 * active (plan §4.1 exclusion list). These are user/session endpoints that are
 * not account-scoped; rewriting them onto `v2/accounts/{id}/…` would break
 * login/session, so we fail closed to v1 for them.
 */
export const ACCOUNT_SCOPE_EXCLUDED_PATHS: ReadonlySet<string> = new Set([
  'user',
  'users/memberships',
  'users/switch-membership',
]);

/**
 * v2 sync routes with no stateless backend equivalent (plan §7.2). When
 * `multiAccountEnabled` is on, these pass through unchanged instead of being
 * rewritten onto `v2/accounts/{id}/…`. Exact path match after query/hash strip.
 */
export const V2_SYNC_EXCLUDED_PATHS: ReadonlySet<string> = new Set([]);

/** Map v2 sync relative paths (after stripping `v2/`) to stateless equivalents. */
function applyV2SyncPathMapping(relativePath: string): string {
  if (relativePath === 'contacts/lists/list-for-emails') {
    return 'contacts/lists/list-for-emails-v2';
  }
  if (relativePath === 'contacts/lists') {
    return 'contacts/lists/minimal';
  }
  return relativePath;
}

/**
 * Account context that drives the rewrite, read from the Vuex store at request
 * time. `enabled` is the `multiAccountEnabled` flag; `accountId` is the per-tab
 * account synced from `route.params.account_id` (BTQ2-98 / T46).
 */
export interface AccountScopeContext {
  enabled: boolean;
  accountId: string | number | null;
}

/**
 * True when `path` must remain on legacy v1 and must not be rewritten onto
 * `v2/accounts/{id}/…`. Covers the explicit user/session exclusions plus all
 * auth/token endpoints (`auth/…`, `oauth/…`), which are never account-scoped.
 */
export function isAccountScopeExcludedPath(path: string): boolean {
  return (
    ACCOUNT_SCOPE_EXCLUDED_PATHS.has(path) ||
    path.startsWith('auth/') ||
    path.startsWith('oauth/') ||
    path.startsWith('maintenance/')
  );
}

/**
 * Rewrite an account-scoped request URL to `v2/accounts/{accountId}/{path}` when
 * the flag is on and a route account id is present (plan §4.2.6 / §5.1). Pure so
 * the rewrite rules can be unit tested without the store.
 *
 * Rules:
 * - Flag off or missing account id → unchanged (Bearer-only legacy v1).
 * - Absolute URLs and empty urls → unchanged (they bypass `baseURL`).
 * - v2 sync paths (`v2/contacts/…`, `v2/campaigns/…`, etc.) are stripped,
 *   optionally mapped for known mismatches, and re-prefixed as
 *   `v2/accounts/{id}/…`. {@link V2_SYNC_EXCLUDED_PATHS} is empty; paths already
 *   under `v2/accounts/{numericId}/…` pass through unchanged.
 * - Excluded user/session/auth paths stay on v1.
 * - Query string / hash and any leading slash are preserved; feature-specific
 *   body/query `account_id` / `child_account_ids` are untouched (we only edit
 *   `config.url`).
 */
export function applyAccountScope<T extends AxiosRequestConfig>(
  config: T,
  { enabled, accountId }: AccountScopeContext
): T {
  if (!enabled || accountId === null || accountId === undefined) {
    return config;
  }

  const accountIdString = String(accountId);
  if (accountIdString === '') {
    return config;
  }

  const url = config.url;
  if (typeof url !== 'string' || url === '') {
    return config;
  }

  // Absolute URLs bypass baseURL and are not relative product paths.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) {
    return config;
  }

  const leadingSlash = url.startsWith('/') ? '/' : '';
  const relative = leadingSlash ? url.slice(1) : url;

  const queryIndex = relative.search(/[?#]/);
  const path = queryIndex === -1 ? relative : relative.slice(0, queryIndex);
  const suffix = queryIndex === -1 ? '' : relative.slice(queryIndex);

  if (path.startsWith('v2/')) {
    if (V2_SYNC_EXCLUDED_PATHS.has(path)) {
      return config;
    }

    // Idempotent: prebuilt account-scoped URLs (e.g. v2/accounts/321/user).
    if (/^v2\/accounts\/\d+\//.test(path)) {
      return config;
    }

    const relativePath = applyV2SyncPathMapping(path.slice('v2/'.length));
    config.url = `${leadingSlash}${ACCOUNT_SCOPE_PREFIX}${accountIdString}/${relativePath}${suffix}`;
    return config;
  }

  if (isAccountScopeExcludedPath(path)) {
    return config;
  }

  config.url = `${leadingSlash}${ACCOUNT_SCOPE_PREFIX}${accountIdString}/${path}${suffix}`;
  return config;
}

/**
 * Read the account-scope context from the store at request time. The live store
 * is bound via `setAccountScopeStore` from `store/index` (see
 * `accountScopeStoreRef`) so this stays sync and ESM-safe without a circular
 * static import. Defensive: any failure (store not yet bound, unexpected getter
 * error) falls back to the safe legacy-v1 behavior of not rewriting.
 */
export function getAccountScopeContext(): AccountScopeContext {
  try {
    const store = getAccountScopeStore();
    const enabled = Boolean(store?.getters?.featureFlags?.multiAccountEnabled);
    const accountId = store?.getters?.routeAccountId ?? null;
    return { enabled, accountId };
  } catch {
    return { enabled: false, accountId: null };
  }
}

function getRequestAuthorization(
  headers: AxiosRequestConfig['headers']
): string | undefined {
  if (!headers || typeof headers !== 'object') {
    return undefined;
  }

  const record = headers as Record<string, string | undefined>;
  return record.Authorization ?? record.authorization;
}

function hasUsableAccessToken(): boolean {
  const token = localStorage.getItem('access_token');
  return Boolean(token && token !== 'null' && token !== 'undefined');
}

/**
 * Extract the account id from a rewritten request URL
 * (`…/v2/accounts/{id}/…`). Returns null when the URL is not account-scoped.
 */
export function accountIdFromScopedRequestUrl(
  url: string | undefined
): string | null {
  if (typeof url !== 'string' || !url) {
    return null;
  }
  const match = url.match(/(?:^|\/)v2\/accounts\/(\d+)(?:\/|$|\?)/);
  return match ? match[1] : null;
}

/**
 * On a scoped `403` for the active route account, refresh memberships and
 * hard-navigate to the picker when the URL account is no longer accessible
 * (Linear T52 mid-session revocation). Only runs when `multiAccountEnabled` is
 * on — same surface as the router membership-failure guard. Permission 403s for
 * accounts the user still belongs to are left alone. Uses `window.location` to
 * avoid importing the router (circular with the store → api → AuthAxios chain).
 */
export async function recoverFromAccountContext403(
  error: AxiosError
): Promise<void> {
  if (error.response?.status !== 403) {
    return;
  }
  const store = getAccountScopeStore();
  // Sync flag read via the store ref (do not import utils/router —
  // ensureMultiAccountRecoveryEnabled pulls in @/store and would cycle).
  // Mid-session scoped URLs are only produced when this flag is on, so a live
  // peek of the session account is not required here (unlike cold-open nav).
  if (!store?.getters?.featureFlags?.multiAccountEnabled) {
    return;
  }
  const routeAccountId = store?.getters?.routeAccountId;
  if (
    routeAccountId === undefined ||
    routeAccountId === null ||
    routeAccountId === ''
  ) {
    return;
  }
  const requestAccountId = accountIdFromScopedRequestUrl(error.config?.url);
  if (
    requestAccountId == null ||
    String(requestAccountId) !== String(routeAccountId)
  ) {
    return;
  }
  if (typeof store?.dispatch !== 'function') {
    return;
  }

  const revokedAccountId = String(requestAccountId);

  let memberships: unknown;
  try {
    memberships = await store.dispatch('fetchMemberships', { refresh: true });
  } catch {
    return;
  }

  // Re-check after the await: if the tab switched accounts during the refresh,
  // do not hard-navigate away from a now-valid account context.
  if (String(store?.getters?.routeAccountId) !== revokedAccountId) {
    return;
  }

  if (typeof window === 'undefined') {
    return;
  }

  const livePathAccountId = accountIdFromPath(window.location.pathname);
  if (
    livePathAccountId != null &&
    String(livePathAccountId) !== revokedAccountId
  ) {
    return;
  }

  if (
    !Array.isArray(memberships) ||
    isAccessibleAccount(memberships, revokedAccountId)
  ) {
    return;
  }

  const to = {
    path: window.location.pathname,
    params: { account_id: revokedAccountId },
    query: Object.fromEntries(new URLSearchParams(window.location.search)),
    hash: window.location.hash,
  };
  const redirect = membershipFailureRedirect(to, {
    isLoggedIn: true,
    memberships,
  });
  if (!redirect) {
    return;
  }

  const search = redirect.query?.redirect
    ? `?redirect=${encodeURIComponent(redirect.query.redirect)}`
    : '';
  window.location.assign(`${ACCOUNT_PICKER_PATH}${search}`);
}

export const authAxios: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...getAuthHeader(),
  },
});

/**
 * Request interceptor: rewrite account-scoped calls to
 * `v2/accounts/{account_id}/…` when `multiAccountEnabled` is on and a route
 * account id is present (plan §4.1 / §4.2.6 / §5.1). Reads the account context
 * from the store per request so it always reflects the active tab's account.
 */
export function accountScopeRequestInterceptor<T extends AxiosRequestConfig>(
  config: T
): T {
  return applyAccountScope(config, getAccountScopeContext());
}

authAxios.interceptors.request.use(accountScopeRequestInterceptor);

/**
 * Re-sync the instance's default `Authorization` header from the currently
 * stored access token. The default is baked in at module create time from
 * `localStorage`, which is empty on an embedded Bridge cold load, so after the
 * sign-in handshake (or a token rotation) stores a fresh Passport token this
 * must be called before the next request — otherwise SPA-navigated calls keep
 * sending the stale (null) bearer and only recover via a 401 retry.
 */
export function syncAuthAxiosAuthHeader(): void {
  // axios 0.27 stores create-time headers as flat keys on `defaults.headers`
  // (not under `.common`), and that flat value wins at request time — so the
  // flat `Authorization` key is what must be overwritten. Its type
  // (`HeadersDefaults`) does not index arbitrary keys, hence the cast.
  (
    authAxios.defaults.headers as unknown as Record<string, string>
  ).Authorization = getAuthHeader().Authorization;
}

export async function handleAuthAxiosResponseError(
  error: AxiosError
): Promise<unknown> {
  const originalRequest = error.config as AuthAxiosRequestConfig | undefined;
  if (
    error.response?.status === 401 &&
    originalRequest &&
    !originalRequest.retry &&
    hasUsableAccessToken()
  ) {
    const refreshedAuth = getAuthHeader().Authorization;
    const previousAuth = getRequestAuthorization(originalRequest.headers);

    // Only retry when localStorage now has a different token than this request used.
    // Re-sending the same invalid/expired token causes endless 401 → retry cycles.
    if (refreshedAuth && refreshedAuth !== previousAuth) {
      originalRequest.retry = true;

      if (originalRequest.headers) {
        originalRequest.headers = {
          ...originalRequest.headers,
          ...getAuthHeader(),
        };
      }

      return authAxios.request(originalRequest);
    }
  }

  if (error.response?.status === 403) {
    await recoverFromAccountContext403(error);
  }

  if (DEBUG) {
    console.error(error);
  }

  return Promise.reject(error);
}

export function handleAuthAxiosResponseSuccess<R = unknown>(
  response: AxiosResponse<R>
): AxiosResponse<R> {
  return response;
}

authAxios.interceptors.response.use(
  handleAuthAxiosResponseSuccess,
  handleAuthAxiosResponseError
);

export default authAxios;
