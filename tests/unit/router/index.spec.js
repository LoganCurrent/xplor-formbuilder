/**
 * Router-level wiring for stale lazy-route chunk recovery (XPL-1436).
 *
 * Recovery itself is triggered by the `vite:preloadError` listener in main.js
 * (see tests/unit/utils/chunkReload.spec.js for the reload utility). The router
 * only needs to reset the reload guard after a successful navigation. These
 * tests lock in that router.afterEach clears the guard ONLY when there is no
 * navigation failure — afterEach also fires for aborted/cancelled/duplicated
 * navigations, and clearing unconditionally could erase a guard mid-recovery.
 *
 * vue-router is mocked so importing the router module registers its hooks on a
 * fake router whose beforeEach/afterEach are jest.fn()s we can read back,
 * avoiding instantiating the real ~120-route router and its store.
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
    resolve: jest.fn(),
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

// Isolate the router module from heavy/irrelevant imports it pulls in at load.
jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    state: {},
    getters: { featureFlags: {} },
    watch: jest.fn(),
  },
}));
jest.mock('@/store/mutation-types', () => ({}));
jest.mock('@/auth/session', () => ({
  clearAuthSession: jest.fn(),
  isUnauthenticatedError: jest.fn(),
}));
jest.mock('@/utils/settingsTabSlugs', () => ({ slugToTab: jest.fn() }));

import router from '@/router';
import { clearChunkReloadFlag } from '@/utils/chunkReload';

// The router registers each hook exactly once at import; return that callback.
function getRegisteredHook(hookMock) {
  return hookMock.mock.calls[0][0];
}

describe('router chunk-load recovery wiring (XPL-1436)', () => {
  beforeEach(() => {
    clearChunkReloadFlag.mockClear();
  });

  it('clears the chunk-reload guard after a successful navigation', () => {
    const afterEach = getRegisteredHook(router.afterEach);

    // No failure argument means the navigation succeeded.
    afterEach({ path: '/to' }, { path: '/from' }, undefined);

    expect(clearChunkReloadFlag).toHaveBeenCalledTimes(1);
  });

  it('does NOT clear the guard when navigation fails (so the reload guard is not erased)', () => {
    const afterEach = getRegisteredHook(router.afterEach);

    // A Vue Router NavigationFailure (aborted/cancelled/duplicated).
    const failure = { type: 4, to: { path: '/to' }, from: { path: '/from' } };
    afterEach({ path: '/to' }, { path: '/from' }, failure);

    expect(clearChunkReloadFlag).not.toHaveBeenCalled();
  });
});
