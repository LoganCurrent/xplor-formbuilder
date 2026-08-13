/**
 * Route-synced per-tab account scope (BTQ2-98 / T46).
 *
 * The router keeps the store's `routeAccountId` in lock-step with
 * `route.params.account_id` via a `beforeEach` hook, so `accountContextId`
 * (and therefore ConfigCat targeting / account-scoped readers) follows the
 * tab's URL account without a `current_account` mutation.
 *
 * vue-router is mocked so importing the router registers its hooks on a fake
 * router whose beforeEach is a jest.fn() we can read back, avoiding the real
 * ~120-route router. `@/store` is mocked with a spyable `commit`.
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
    getters: { featureFlags: {} },
    commit: jest.fn(),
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
import * as types from '@/store/mutation-types';

// Invoke every registered beforeEach hook so the assertion is agnostic to the
// order in which hooks were registered.
function runBeforeEachHooks(to, from) {
  router.beforeEach.mock.calls.forEach(([cb]) => cb(to, from));
}

describe('router route-account sync wiring (BTQ2-98 / T46)', () => {
  beforeEach(() => {
    store.commit.mockClear();
  });

  it('syncs route.params.account_id into the store on navigation', () => {
    runBeforeEachHooks(
      { path: '/321/dashboard', params: { account_id: '321' }, query: {} },
      { path: '/', params: {} }
    );

    expect(store.commit).toHaveBeenCalledWith(
      types.SET_ROUTE_ACCOUNT_ID,
      '321'
    );
  });

  it('parses account id from the path on cold open before the parent is registered', () => {
    // Cold open of `/{account_id}/…`: account parent not registered yet, so the
    // URL matches NotFound with empty params — path still carries the account.
    runBeforeEachHooks(
      {
        path: '/321/dashboard',
        name: 'NotFound',
        params: {},
        query: {},
      },
      { path: '/', params: {} }
    );

    expect(store.commit).toHaveBeenCalledWith(
      types.SET_ROUTE_ACCOUNT_ID,
      '321'
    );
  });

  it('clears the route account when navigating to an agnostic route', () => {
    runBeforeEachHooks(
      { path: '/login', params: {}, query: {} },
      { path: '/321/dashboard', params: { account_id: '321' } }
    );

    expect(store.commit).toHaveBeenCalledWith(types.SET_ROUTE_ACCOUNT_ID, null);
  });
});
