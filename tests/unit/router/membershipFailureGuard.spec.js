/**
 * Membership-failure blank shell + account picker guard (Linear T52).
 *
 * When `multiAccountEnabled` is on and an authenticated user navigates to
 * `/{account_id}/…` for an account absent from `GET users/memberships`, a global
 * `beforeEach` guard redirects them to the account picker (preserving the
 * attempted deep path as a `redirect` query). An in-membership account — even
 * one with `good_standing === false` — is NOT bounced here (that standing is the
 * separate /upgrade flow, T53).
 *
 * vue-router is mocked so importing the router registers its hooks on a fake
 * router whose `beforeEach` is a jest.fn() we can read back, avoiding the real
 * ~120-route router. `@/store` is mocked with a spyable `dispatch`/getters.
 */

jest.mock('vue-router', () => ({
  createRouter: jest.fn(() => ({
    beforeEach: jest.fn(),
    afterEach: jest.fn(),
    onError: jest.fn(),
    addRoute: jest.fn(),
    removeRoute: jest.fn(),
    hasRoute: jest.fn(() => false),
    getRoutes: jest.fn(() => []),
    resolve: jest.fn(() => ({ name: 'dashboard' })),
    push: jest.fn(),
    replace: jest.fn(),
    currentRoute: { value: { params: {} } },
    options: { routes: [] },
  })),
  createWebHistory: jest.fn(() => ({})),
  RouterView: {},
}));

jest.mock('@/utils/chunkReload', () => ({
  clearChunkReloadFlag: jest.fn(),
}));

jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    state: { anonymous: false, user: { current_account: { id: 7 } } },
    getters: {
      featureFlags: { multiAccountEnabled: true },
      isLoggedIn: true,
    },
    commit: jest.fn(),
    dispatch: jest.fn(),
    watch: jest.fn(),
  },
}));
jest.mock('@/store/mutation-types', () => ({
  SET_ROUTE_ACCOUNT_ID: 'SET_ROUTE_ACCOUNT_ID',
}));
jest.mock('@/auth/session', () => ({
  clearAuthSession: jest.fn(),
  isUnauthenticatedError: jest.fn(),
}));
jest.mock('@/utils/settingsTabSlugs', () => ({ slugToTab: jest.fn() }));

import router from '@/router';
import store from '@/store';
import { ACCOUNT_PICKER_PATH } from '@/router/accountScopedRoutes';

// Invoke every registered beforeEach hook (async-aware) and return the first
// truthy redirect any of them produces — order-agnostic.
async function firstRedirect(to, from = { path: '/', params: {} }) {
  const results = await Promise.all(
    router.beforeEach.mock.calls.map(([cb]) => Promise.resolve(cb(to, from)))
  );
  return results.find((result) => result);
}

const scopedTo = (path, account_id) => ({
  path,
  params: account_id ? { account_id } : {},
  query: {},
});

describe('membership-failure picker guard (Linear T52)', () => {
  beforeEach(() => {
    // Only reset dispatch — NOT jest.clearAllMocks(), which would wipe the
    // `router.beforeEach.mock.calls` recorded when the guards were registered at
    // import time.
    store.dispatch.mockReset();
    store.getters.featureFlags = { multiAccountEnabled: true };
    store.getters.isLoggedIn = true;
    store.state.user = { current_account: { id: 7 } };
  });

  it('redirects an inaccessible URL account to the picker with the deep path', async () => {
    store.dispatch.mockResolvedValue([{ id: 321, name: 'Acme' }]);

    const redirect = await firstRedirect(scopedTo('/999/dashboard', '999'));

    expect(store.dispatch).toHaveBeenCalledWith('fetchMemberships');
    expect(redirect).toEqual({
      path: ACCOUNT_PICKER_PATH,
      query: { redirect: '/dashboard' },
    });
  });

  it('does not redirect an in-membership account, even with good_standing false (T53 /upgrade, not the picker)', async () => {
    store.dispatch.mockResolvedValue([
      { id: 999, name: 'Globex' },
      { id: 321, name: 'Acme', good_standing: false },
    ]);

    // Accessible id, and an in-membership id whose standing is false: neither
    // enters the picker flow.
    expect(
      await firstRedirect(scopedTo('/999/dashboard', '999'))
    ).toBeUndefined();
    expect(
      await firstRedirect(scopedTo('/321/dashboard', '321'))
    ).toBeUndefined();
  });

  it('is a no-op when the flag is off and the session account is also not enrolled', async () => {
    store.getters.featureFlags = { multiAccountEnabled: false };
    store.dispatch.mockImplementation(async (action) => {
      if (action === 'peekMultiAccountEnabled') {
        return false;
      }
      return [{ id: 321, name: 'Acme' }];
    });

    const redirect = await firstRedirect(scopedTo('/999/dashboard', '999'));

    expect(store.dispatch).toHaveBeenCalledWith('peekMultiAccountEnabled', {
      accountId: 7,
    });
    expect(store.dispatch).not.toHaveBeenCalledWith('getConfigCat', {
      accountId: 7,
    });
    expect(store.dispatch).not.toHaveBeenCalledWith('fetchMemberships');
    expect(redirect).toBeUndefined();
  });

  it('recovers via session peek when the URL account is not enrolled (no flag commit)', async () => {
    store.getters.featureFlags = { multiAccountEnabled: false };
    store.dispatch.mockImplementation(async (action) => {
      if (action === 'peekMultiAccountEnabled') {
        return true;
      }
      if (action === 'fetchMemberships') {
        return [{ id: 321, name: 'Acme' }];
      }
      return undefined;
    });

    const redirect = await firstRedirect(scopedTo('/999/dashboard', '999'));

    expect(store.dispatch).toHaveBeenCalledWith('peekMultiAccountEnabled', {
      accountId: 7,
    });
    expect(store.dispatch).not.toHaveBeenCalledWith(
      'getConfigCat',
      expect.anything()
    );
    expect(store.dispatch).toHaveBeenCalledWith('fetchMemberships');
    expect(redirect).toEqual({
      path: ACCOUNT_PICKER_PATH,
      query: { redirect: '/dashboard' },
    });
    // URL-targeted flags stay off — recovery must not expand the pilot.
    expect(store.getters.featureFlags.multiAccountEnabled).toBe(false);
  });

  it('does not mutate flags when the URL account is accessible but outside the pilot', async () => {
    store.getters.featureFlags = { multiAccountEnabled: false };
    store.dispatch.mockImplementation(async (action) => {
      if (action === 'peekMultiAccountEnabled') {
        return true;
      }
      if (action === 'fetchMemberships') {
        return [{ id: 321, name: 'Acme' }];
      }
      return undefined;
    });

    const redirect = await firstRedirect(scopedTo('/321/dashboard', '321'));

    expect(store.dispatch).toHaveBeenCalledWith('peekMultiAccountEnabled', {
      accountId: 7,
    });
    expect(store.dispatch).toHaveBeenCalledWith('fetchMemberships');
    expect(store.dispatch).not.toHaveBeenCalledWith(
      'getConfigCat',
      expect.anything()
    );
    expect(redirect).toBeUndefined();
    expect(store.getters.featureFlags.multiAccountEnabled).toBe(false);
  });

  it('is a no-op when the user is not logged in', async () => {
    store.getters.isLoggedIn = false;

    const redirect = await firstRedirect(scopedTo('/999/dashboard', '999'));

    expect(store.dispatch).not.toHaveBeenCalledWith('fetchMemberships');
    expect(redirect).toBeUndefined();
  });

  it('lets navigation proceed when the memberships fetch fails', async () => {
    store.dispatch.mockRejectedValue(new Error('network'));

    const redirect = await firstRedirect(scopedTo('/999/dashboard', '999'));

    expect(redirect).toBeUndefined();
  });
});
