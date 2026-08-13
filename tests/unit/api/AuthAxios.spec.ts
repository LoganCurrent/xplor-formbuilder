import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import {
  ACCOUNT_SCOPE_EXCLUDED_PATHS,
  applyAccountScope,
  authAxios,
  handleAuthAxiosResponseError,
  handleAuthAxiosResponseSuccess,
  isAccountScopeExcludedPath,
  syncAuthAxiosAuthHeader,
  V2_SYNC_EXCLUDED_PATHS,
} from '@/api/AuthAxios';
import { getAuthHeader } from '@/auth/authHeader';

function setAccessToken(token: string) {
  jest.mocked(window.localStorage.getItem).mockReturnValue(token);
}

function axiosError(
  status: number,
  config?: Record<string, unknown>
): import('axios').AxiosError {
  return {
    isAxiosError: true as const,
    name: 'AxiosError',
    message: String(status),
    ...(config !== undefined ? { config } : {}),
    response: {
      status,
      statusText: status === 401 ? 'Unauthorized' : 'Error',
      data: {},
      headers: {},
    },
    toJSON: () => ({}),
  } as unknown as import('axios').AxiosError;
}

describe('handleAuthAxiosResponseError', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    const requestSpy = jest.spyOn(authAxios, 'request');
    requestSpy.mockReset();
    requestSpy.mockResolvedValue({
      data: 'success',
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {},
    } as never);
    setAccessToken('access-token-42');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('retries once on 401 when the access token changed and merges auth headers', async () => {
    setAccessToken('new-token');

    const config: { headers: Record<string, string>; retry?: boolean } = {
      headers: { Authorization: 'Bearer stale-token' },
    };
    const result = await handleAuthAxiosResponseError(axiosError(401, config));

    expect(config.retry).toBe(true);
    expect(config.headers).toEqual(expect.objectContaining(getAuthHeader()));
    expect(authAxios.request).toHaveBeenCalledTimes(1);
    expect(authAxios.request).toHaveBeenCalledWith(config);
    expect(result).toEqual(
      expect.objectContaining({ data: 'success', status: 200 })
    );
  });

  it('retries on 401 when config has no prior Authorization header', async () => {
    const config: { url: string; method: string; retry?: boolean } = {
      url: '/no-headers',
      method: 'get',
    };

    const result = await handleAuthAxiosResponseError(axiosError(401, config));

    expect(config.retry).toBe(true);
    expect('headers' in config).toBe(false);
    expect(authAxios.request).toHaveBeenCalledTimes(1);
    expect(authAxios.request).toHaveBeenCalledWith(config);
    expect(result).toEqual(
      expect.objectContaining({ data: 'success', status: 200 })
    );
  });

  it('does not retry on 401 when the same invalid token would be resent', async () => {
    setAccessToken('invalid-token');

    const config: { headers: Record<string, string>; retry?: boolean } = {
      headers: { Authorization: 'Bearer invalid-token' },
    };
    const error = axiosError(401, config);

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(config.retry).toBeUndefined();
    expect(authAxios.request).not.toHaveBeenCalled();
  });

  it('does not retry on 401 when there is no access token in storage', async () => {
    jest.mocked(window.localStorage.getItem).mockReturnValue(null);

    const config: { headers: Record<string, string>; retry?: boolean } = {
      headers: {},
    };
    const error = axiosError(401, config);

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(config.retry).toBeUndefined();
    expect(authAxios.request).not.toHaveBeenCalled();
  });

  it('does not retry if already retried', async () => {
    const error = axiosError(401, { retry: true, headers: {} });

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(authAxios.request).not.toHaveBeenCalled();
  });

  it('does not retry for non-401 errors', async () => {
    const error = axiosError(500, { headers: {} });

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(authAxios.request).not.toHaveBeenCalled();
  });

  it('handles missing config safely', async () => {
    const error = axiosError(401);

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(authAxios.request).not.toHaveBeenCalled();
  });
});

describe('handleAuthAxiosResponseError (account-context 403 recovery)', () => {
  let setAccountScopeStore: typeof import('@/api/accountScopeStoreRef').setAccountScopeStore;
  let assignSpy: jest.SpiedFunction<typeof window.location.assign>;

  beforeEach(() => {
    jest.restoreAllMocks();
    ({ setAccountScopeStore } = require('@/api/accountScopeStoreRef'));
    assignSpy = jest
      .spyOn(window.location, 'assign')
      .mockImplementation(() => {});
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...window.location,
        pathname: '/321/dashboard',
        search: '',
        hash: '',
        assign: assignSpy,
      },
    });
  });

  afterEach(() => {
    setAccountScopeStore(null);
    assignSpy.mockRestore();
  });

  it('refreshes memberships and sends revoked route accounts to the picker', async () => {
    const dispatch = jest.fn(async () => [{ id: 999, name: 'Other' }]);
    setAccountScopeStore({
      getters: {
        featureFlags: { multiAccountEnabled: true },
        routeAccountId: '321',
      },
      dispatch,
    });

    const error = axiosError(403, {
      url: 'v2/accounts/321/contacts',
      headers: {},
    });

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(dispatch).toHaveBeenCalledWith('fetchMemberships', {
      refresh: true,
    });
    expect(assignSpy).toHaveBeenCalledWith(
      '/select-account?redirect=%2Fdashboard'
    );
  });

  it('does not redirect when the refreshed memberships still include the route account', async () => {
    const dispatch = jest.fn(async () => [{ id: 321, name: 'Acme' }]);
    setAccountScopeStore({
      getters: {
        featureFlags: { multiAccountEnabled: true },
        routeAccountId: '321',
      },
      dispatch,
    });

    const error = axiosError(403, {
      url: 'v2/accounts/321/contacts',
      headers: {},
    });

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(dispatch).toHaveBeenCalledWith('fetchMemberships', {
      refresh: true,
    });
    expect(assignSpy).not.toHaveBeenCalled();
  });

  it('ignores 403s for a different account id than the route account', async () => {
    const dispatch = jest.fn(async () => undefined);
    setAccountScopeStore({
      getters: {
        featureFlags: { multiAccountEnabled: true },
        routeAccountId: '321',
      },
      dispatch,
    });

    const error = axiosError(403, {
      url: 'v2/accounts/999/contacts',
      headers: {},
    });

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(dispatch).not.toHaveBeenCalled();
    expect(assignSpy).not.toHaveBeenCalled();
  });

  it('does not redirect when the route account changes during membership refresh', async () => {
    const getters = {
      featureFlags: { multiAccountEnabled: true },
      routeAccountId: '321' as string,
    };
    const dispatch = jest.fn(async () => {
      getters.routeAccountId = '999';
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: {
          ...window.location,
          pathname: '/999/dashboard',
          search: '',
          hash: '',
          assign: assignSpy,
        },
      });
      return [{ id: 999, name: 'Other' }];
    });
    setAccountScopeStore({ getters, dispatch });

    const error = axiosError(403, {
      url: 'v2/accounts/321/contacts',
      headers: {},
    });

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(dispatch).toHaveBeenCalledWith('fetchMemberships', {
      refresh: true,
    });
    expect(assignSpy).not.toHaveBeenCalled();
  });

  it('drops entity deep links from the picker redirect query', async () => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: {
        ...window.location,
        pathname: '/321/campaigns/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
        search: '',
        hash: '',
        assign: assignSpy,
      },
    });
    const dispatch = jest.fn(async () => [{ id: 999, name: 'Other' }]);
    setAccountScopeStore({
      getters: {
        featureFlags: { multiAccountEnabled: true },
        routeAccountId: '321',
      },
      dispatch,
    });

    const error = axiosError(403, {
      url: 'v2/accounts/321/contacts',
      headers: {},
    });

    await expect(handleAuthAxiosResponseError(error)).rejects.toBe(error);

    expect(assignSpy).toHaveBeenCalledWith('/select-account');
  });
});

describe('handleAuthAxiosResponseError (VUE_APP_DEBUG logging)', () => {
  const originalDebug = process.env.VUE_APP_DEBUG;

  afterEach(() => {
    process.env.VUE_APP_DEBUG = originalDebug;
    jest.resetModules();
    jest.restoreAllMocks();
  });

  it('calls console.error with the AxiosError when VUE_APP_DEBUG is true', async () => {
    jest.resetModules();
    process.env.VUE_APP_DEBUG = 'true';
    const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { handleAuthAxiosResponseError: handleError } =
      await import('@/api/AuthAxios');
    const error = axiosError(502, { headers: {} });

    await expect(handleError(error)).rejects.toBe(error);

    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy).toHaveBeenCalledWith(error);
    logSpy.mockRestore();
  });

  it('does not call console.error when VUE_APP_DEBUG is false', async () => {
    jest.resetModules();
    process.env.VUE_APP_DEBUG = 'false';
    const logSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { handleAuthAxiosResponseError: handleError } =
      await import('@/api/AuthAxios');
    const error = axiosError(502, { headers: {} });

    await expect(handleError(error)).rejects.toBe(error);

    expect(logSpy).not.toHaveBeenCalled();
    logSpy.mockRestore();
  });
});

describe('handleAuthAxiosResponseSuccess', () => {
  it('returns the response unchanged', () => {
    const response = {
      data: { x: 1 },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {},
    } as import('axios').AxiosResponse<{ x: number }>;

    expect(handleAuthAxiosResponseSuccess(response)).toBe(response);
  });
});

describe('authAxios instance', () => {
  it('exports an axios instance with interceptors', () => {
    expect(authAxios).toBeDefined();
    expect(typeof authAxios.request).toBe('function');
    expect(authAxios.interceptors.response).toBeDefined();
    expect(authAxios.interceptors.request).toBeDefined();
  });
});

describe('isAccountScopeExcludedPath', () => {
  it('excludes the explicit user/session paths', () => {
    expect(isAccountScopeExcludedPath('user')).toBe(true);
    expect(isAccountScopeExcludedPath('users/memberships')).toBe(true);
    expect(isAccountScopeExcludedPath('users/switch-membership')).toBe(true);
    // The exported set is the single source of truth for these.
    ACCOUNT_SCOPE_EXCLUDED_PATHS.forEach((path) => {
      expect(isAccountScopeExcludedPath(path)).toBe(true);
    });
  });

  it('excludes all auth/token endpoints (auth/… and oauth/…)', () => {
    expect(isAccountScopeExcludedPath('auth/logout')).toBe(true);
    expect(isAccountScopeExcludedPath('auth/tokens/cognito')).toBe(true);
    expect(isAccountScopeExcludedPath('oauth/token')).toBe(true);
  });

  it('excludes global maintenance endpoints', () => {
    expect(
      isAccountScopeExcludedPath('maintenance/restore-merge-tags-from-csv')
    ).toBe(true);
  });

  it('does not exclude account-scoped product paths', () => {
    expect(isAccountScopeExcludedPath('campaigns')).toBe(false);
    expect(isAccountScopeExcludedPath('users/42')).toBe(false);
    expect(isAccountScopeExcludedPath('contacts')).toBe(false);
  });
});

describe('applyAccountScope', () => {
  const enabled = { enabled: true, accountId: 321 };

  it('rewrites an account-scoped product path to v2/accounts/{id}/…', () => {
    const config = applyAccountScope({ url: 'campaigns' }, enabled);
    expect(config.url).toBe('v2/accounts/321/campaigns');
  });

  it('rewrites nested product paths and preserves the query string', () => {
    const config = applyAccountScope(
      { url: 'campaigns/items?page=1&limit=10' },
      enabled
    );
    expect(config.url).toBe('v2/accounts/321/campaigns/items?page=1&limit=10');
  });

  it('preserves a leading slash when present', () => {
    const config = applyAccountScope({ url: '/campaigns' }, enabled);
    expect(config.url).toBe('/v2/accounts/321/campaigns');
  });

  it('accepts a string account id', () => {
    const config = applyAccountScope(
      { url: 'contacts' },
      { enabled: true, accountId: '654' }
    );
    expect(config.url).toBe('v2/accounts/654/contacts');
  });

  it('does not rewrite when the flag is off', () => {
    const config = applyAccountScope(
      { url: 'campaigns' },
      { enabled: false, accountId: 321 }
    );
    expect(config.url).toBe('campaigns');
  });

  it('does not rewrite when the account id is missing', () => {
    expect(
      applyAccountScope(
        { url: 'campaigns' },
        { enabled: true, accountId: null }
      ).url
    ).toBe('campaigns');
    expect(
      applyAccountScope({ url: 'campaigns' }, { enabled: true, accountId: '' })
        .url
    ).toBe('campaigns');
  });

  it('leaves excluded user/session paths on v1', () => {
    expect(applyAccountScope({ url: 'user' }, enabled).url).toBe('user');
    expect(applyAccountScope({ url: 'users/memberships' }, enabled).url).toBe(
      'users/memberships'
    );
    expect(
      applyAccountScope({ url: 'users/switch-membership' }, enabled).url
    ).toBe('users/switch-membership');
    expect(applyAccountScope({ url: 'auth/logout' }, enabled).url).toBe(
      'auth/logout'
    );
    expect(
      applyAccountScope(
        { url: 'maintenance/restore-merge-tags-from-csv' },
        enabled
      ).url
    ).toBe('maintenance/restore-merge-tags-from-csv');
  });

  it('is idempotent for already account-prefixed paths (no double prefix)', () => {
    expect(
      applyAccountScope({ url: 'v2/accounts/321/user' }, enabled).url
    ).toBe('v2/accounts/321/user');
    expect(
      applyAccountScope({ url: 'v2/accounts/321/campaigns' }, enabled).url
    ).toBe('v2/accounts/321/campaigns');
  });

  it('does not rewrite absolute URLs', () => {
    const config = applyAccountScope(
      { url: 'https://example.com/oauth/token' },
      enabled
    );
    expect(config.url).toBe('https://example.com/oauth/token');
  });

  it('leaves configs without a url untouched', () => {
    expect(applyAccountScope({}, enabled)).toEqual({});
    expect(applyAccountScope({ url: '' }, enabled).url).toBe('');
  });

  it('does not touch feature-specific body/query account targeting', () => {
    const config = applyAccountScope(
      {
        url: 'campaigns',
        data: { account_id: 999, child_account_ids: [1, 2] },
      },
      enabled
    );
    expect(config.url).toBe('v2/accounts/321/campaigns');
    expect(config.data).toEqual({ account_id: 999, child_account_ids: [1, 2] });
  });
});

describe('applyAccountScope v2 sync path rewriting', () => {
  const accountId = 321;
  const enabled = { enabled: true, accountId };
  const disabled = { enabled: false, accountId };

  function expectRewrite(input: string, expected: string) {
    expect(applyAccountScope({ url: input }, enabled).url).toBe(expected);
  }

  /** Plan §7.3 — 18 mirror routes (1:1 relative path under v2/accounts/{id}/). */
  const mirrorRoutes: ReadonlyArray<[string, string]> = [
    [
      'v2/campaigns/42/subaccounts',
      `v2/accounts/${accountId}/campaigns/42/subaccounts`,
    ],
    [
      'v2/campaigns/42/sync-child',
      `v2/accounts/${accountId}/campaigns/42/sync-child`,
    ],
    [
      'v2/campaigns/42/content-items',
      `v2/accounts/${accountId}/campaigns/42/content-items`,
    ],
    [
      'v2/campaigns/42/franchisee-in-progress',
      `v2/accounts/${accountId}/campaigns/42/franchisee-in-progress`,
    ],
    [
      'v2/campaigns/synced-automations',
      `v2/accounts/${accountId}/campaigns/synced-automations`,
    ],
    [
      'v2/campaigns/synced-automations-count',
      `v2/accounts/${accountId}/campaigns/synced-automations-count`,
    ],
    [
      'v2/campaigns/child-accounts-conversions',
      `v2/accounts/${accountId}/campaigns/child-accounts-conversions`,
    ],
    [
      'v2/campaigns/child-accounts-conversions-total-sum',
      `v2/accounts/${accountId}/campaigns/child-accounts-conversions-total-sum`,
    ],
    [
      'v2/segments/abc/sync',
      `v2/accounts/${accountId}/segments/abc/sync`,
    ],
    [
      'v2/segments/abc/synced-accounts',
      `v2/accounts/${accountId}/segments/abc/synced-accounts`,
    ],
    [
      'v2/segments/abc/sync-target-accounts',
      `v2/accounts/${accountId}/segments/abc/sync-target-accounts`,
    ],
    [
      'v2/segments/abc/aggregate-metrics',
      `v2/accounts/${accountId}/segments/abc/aggregate-metrics`,
    ],
    [
      'v2/segments/abc/sync-segment-in-progress',
      `v2/accounts/${accountId}/segments/abc/sync-segment-in-progress`,
    ],
    [
      'v2/segments/abc/sync-segment-group-in-progress',
      `v2/accounts/${accountId}/segments/abc/sync-segment-group-in-progress`,
    ],
    [
      'v2/segments/check-usage',
      `v2/accounts/${accountId}/segments/check-usage`,
    ],
    [
      'v2/segments/hq-synced-and-hq-only',
      `v2/accounts/${accountId}/segments/hq-synced-and-hq-only`,
    ],
    [
      'v2/accounts/contacts',
      `v2/accounts/${accountId}/accounts/contacts`,
    ],
    [
      'v2/accounts/contacts/count',
      `v2/accounts/${accountId}/accounts/contacts/count`,
    ],
  ];

  /** Plan §7.3 — 2 mapped routes (contacts/lists collision). */
  const mappedRoutes: ReadonlyArray<[string, string]> = [
    [
      'v2/contacts/lists',
      `v2/accounts/${accountId}/contacts/lists/minimal`,
    ],
    [
      'v2/contacts/lists/list-for-emails',
      `v2/accounts/${accountId}/contacts/lists/list-for-emails-v2`,
    ],
  ];

  /** Plan §7.3 — 1 non-mapped contacts/lists route (mirror, no mapping). */
  const nonMappedContactsListsRoute = [
    'v2/contacts/lists/subscribed-counts',
    `v2/accounts/${accountId}/contacts/lists/subscribed-counts`,
  ] as const;

  /** Plan §7.3 — no excluded routes remain (all four migrated). */
  const excludedRoutes = [] as const;

  /** All 21 plan §7.3 verification-table entries. */
  const allV2SyncPaths = [
    ...mirrorRoutes.map(([input]) => input),
    ...mappedRoutes.map(([input]) => input),
    nonMappedContactsListsRoute[0],
    ...excludedRoutes,
  ];

  describe('18 mirror routes', () => {
    it.each(mirrorRoutes)('rewrites %s', (input, expected) => {
      expectRewrite(input, expected);
    });
  });

  describe('2 mapped routes (contacts/lists collision)', () => {
    it.each(mappedRoutes)('rewrites %s', (input, expected) => {
      expectRewrite(input, expected);
    });
  });

  describe('1 non-mapped contacts/lists route', () => {
    it('mirrors v2/contacts/lists/subscribed-counts without path mapping', () => {
      expectRewrite(nonMappedContactsListsRoute[0], nonMappedContactsListsRoute[1]);
    });
  });

  describe('excluded routes (none remaining)', () => {
    it('matches the exported V2_SYNC_EXCLUDED_PATHS set', () => {
      expect(V2_SYNC_EXCLUDED_PATHS.size).toBe(0);
      expect(excludedRoutes.length).toBe(0);
    });
  });

  describe('flag-off behavior', () => {
    it.each(allV2SyncPaths)(
      'passes through %s unchanged when multiAccountEnabled is off',
      (path) => {
        expect(applyAccountScope({ url: path }, disabled).url).toBe(path);
      }
    );
  });

  describe('edge cases', () => {
    it('preserves query parameters on mapped v2/contacts/lists', () => {
      expectRewrite(
        'v2/contacts/lists?paginate=1&limit=10',
        `v2/accounts/${accountId}/contacts/lists/minimal?paginate=1&limit=10`
      );
    });

    it('preserves query parameters on mapped v2/contacts/lists/list-for-emails', () => {
      expectRewrite(
        'v2/contacts/lists/list-for-emails?account_id=1',
        `v2/accounts/${accountId}/contacts/lists/list-for-emails-v2?account_id=1`
      );
    });

    it('preserves query parameters on rewritten segment check-usage', () => {
      expectRewrite(
        'v2/segments/check-usage?uuid=abc',
        `v2/accounts/${accountId}/segments/check-usage?uuid=abc`
      );
    });

    it('preserves query parameters on mirrored HQ cross-account contacts paths', () => {
      expectRewrite(
        'v2/accounts/contacts?page=1&limit=10',
        `v2/accounts/${accountId}/accounts/contacts?page=1&limit=10`
      );
      expectRewrite(
        'v2/accounts/contacts/count?foo=bar',
        `v2/accounts/${accountId}/accounts/contacts/count?foo=bar`
      );
    });

    it('does not collide with the regular contacts list rewrite', () => {
      expectRewrite('contacts', `v2/accounts/${accountId}/contacts`);
      expectRewrite(
        'v2/accounts/contacts',
        `v2/accounts/${accountId}/accounts/contacts`
      );
    });

    it('preserves trailing slashes on mirror routes', () => {
      expectRewrite(
        'v2/campaigns/synced-automations/',
        `v2/accounts/${accountId}/campaigns/synced-automations/`
      );
    });

    it('preserves trailing slashes on mapped routes without applying path mapping', () => {
      // Trailing slash changes the path segment; exact-match mapping is skipped.
      expectRewrite(
        'v2/contacts/lists/',
        `v2/accounts/${accountId}/contacts/lists/`
      );
    });

    it('preserves a leading slash on rewritten v2 sync paths', () => {
      expect(
        applyAccountScope({ url: '/v2/campaigns/synced-automations' }, enabled)
          .url
      ).toBe(`/v2/accounts/${accountId}/campaigns/synced-automations`);
    });
  });
});

describe('accountScopeRequestInterceptor (store-driven)', () => {
  // The interceptor reads the store via `accountScopeStoreRef`, which
  // `store/index` binds on create. Reset modules and require the store +
  // interceptor together so both share one instance regardless of
  // `jest.resetModules()` calls in earlier describes.
  let store: typeof import('@/store').default;
  let types: typeof import('@/store/mutation-types');
  let accountScopeRequestInterceptor: typeof import('@/api/AuthAxios').accountScopeRequestInterceptor;
  let setAccountScopeStore: typeof import('@/api/accountScopeStoreRef').setAccountScopeStore;

  beforeAll(() => {
    jest.mocked(window.localStorage.getItem).mockReturnValue(null);
    jest.resetModules();
    store = require('@/store').default;
    types = require('@/store/mutation-types');
    ({ accountScopeRequestInterceptor } = require('@/api/AuthAxios'));
    ({ setAccountScopeStore } = require('@/api/accountScopeStoreRef'));
  });

  afterEach(() => {
    store.commit('initializeFeatureFlags', { multiAccountEnabled: false });
    store.commit(types.SET_ROUTE_ACCOUNT_ID, null);
    // Re-bind after each test in case a prior case cleared the ref.
    setAccountScopeStore(store);
  });

  it('rewrites product calls when the flag is on and a route account is set', () => {
    store.commit('initializeFeatureFlags', { multiAccountEnabled: true });
    store.commit(types.SET_ROUTE_ACCOUNT_ID, '321');

    expect(accountScopeRequestInterceptor({ url: 'campaigns' }).url).toBe(
      'v2/accounts/321/campaigns'
    );
  });

  it('leaves excluded paths on v1 even with the flag on', () => {
    store.commit('initializeFeatureFlags', { multiAccountEnabled: true });
    store.commit(types.SET_ROUTE_ACCOUNT_ID, '321');

    expect(
      accountScopeRequestInterceptor({ url: 'users/memberships' }).url
    ).toBe('users/memberships');
    expect(accountScopeRequestInterceptor({ url: 'user' }).url).toBe('user');
  });

  it('does not double-prefix a prebuilt path-scoped user url', () => {
    store.commit('initializeFeatureFlags', { multiAccountEnabled: true });
    store.commit(types.SET_ROUTE_ACCOUNT_ID, '321');

    expect(
      accountScopeRequestInterceptor({ url: 'v2/accounts/321/user' }).url
    ).toBe('v2/accounts/321/user');
  });

  it('does not rewrite when the flag is off', () => {
    store.commit('initializeFeatureFlags', { multiAccountEnabled: false });
    store.commit(types.SET_ROUTE_ACCOUNT_ID, '321');

    expect(accountScopeRequestInterceptor({ url: 'campaigns' }).url).toBe(
      'campaigns'
    );
  });

  it('does not rewrite when no route account is set', () => {
    store.commit('initializeFeatureFlags', { multiAccountEnabled: true });
    store.commit(types.SET_ROUTE_ACCOUNT_ID, null);

    expect(accountScopeRequestInterceptor({ url: 'campaigns' }).url).toBe(
      'campaigns'
    );
  });

  it('does not rewrite when the store has not been bound (ESM-safe fail-closed)', () => {
    setAccountScopeStore(null);

    expect(accountScopeRequestInterceptor({ url: 'campaigns' }).url).toBe(
      'campaigns'
    );
  });
});

describe('syncAuthAxiosAuthHeader', () => {
  it('overwrites the default Authorization header from the stored token', () => {
    // Bridge handshake path: the token lands in localStorage after the instance
    // default was baked, so syncing must refresh the flat default axios sends.
    setAccessToken('fresh-passport-token');

    syncAuthAxiosAuthHeader();

    expect(
      (authAxios.defaults.headers as unknown as Record<string, string>)
        .Authorization
    ).toBe('Bearer fresh-passport-token');
    expect(getAuthHeader().Authorization).toBe('Bearer fresh-passport-token');
  });
});
