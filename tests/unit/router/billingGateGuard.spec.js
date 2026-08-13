/**
 * Billing gate (`/upgrade`) auth guard (Linear T53 / plan §2.1, §4.2.9).
 *
 * A confirmed member whose `good_standing` is false is kept on today's `/upgrade`
 * billing redirect (account-prefixed to `/{account_id}/upgrade` when
 * `multiAccountEnabled` is on) with the same settings-path exceptions — this is
 * distinct from the membership picker (T52), which is never used for this case.
 *
 * When the flag is on, standing is evaluated for the account named in the URL via
 * the path-scoped `validateRouteAccount` action (T46 `GET
 * v2/accounts/{account_id}/user`), NOT the session `current_account`, so a
 * multitab user is not misrouted by another tab's last-visited account. With the
 * flag off, today's session-account standing check and flat `/upgrade` redirect
 * are preserved.
 *
 * vue-router is mocked so importing the router registers its hooks on a fake
 * router (avoiding the real ~120-route table); `checkAuth` is imported directly
 * and exercised as the per-route `beforeEnter` guard. `@/store` is mocked with a
 * spyable `dispatch`/getters/state. A desktop Chrome UA is stubbed before import
 * so the guard does not short-circuit to `/browser`.
 */

Object.defineProperty(window, 'navigator', {
  value: {
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
  },
  writable: true,
});
Object.defineProperty(window, 'chrome', { value: {}, writable: true });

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
    state: {
      anonymous: false,
      user: { current_account: { id: 7, good_standing: true } },
    },
    getters: {
      featureFlags: { multiAccountEnabled: true },
      isLoggedIn: true,
      isConfirmed: true,
      toCanonicalUrl: null,
    },
    commit: jest.fn(),
    dispatch: jest.fn(),
    watch: jest.fn(),
  },
}));
jest.mock('@/store/mutation-types', () => ({
  SET_ROUTE_ACCOUNT_ID: 'SET_ROUTE_ACCOUNT_ID',
  LOGOUT: 'LOGOUT',
}));
jest.mock('@/auth/session', () => ({
  clearAuthSession: jest.fn(),
  isUnauthenticatedError: jest.fn(() => false),
}));
jest.mock('@/utils/settingsTabSlugs', () => ({ slugToTab: jest.fn() }));

// `require` (not `import`) so these run AFTER the navigator/chrome stubs above —
// ES `import` is hoisted above them, which would make the router read a
// non-desktop UA at module-eval time and short-circuit to `/browser`.
const { checkAuth } = require('@/router');
const store = require('@/store').default;

const scopedTo = (path, account_id) => ({
  path,
  params: account_id ? { account_id } : {},
  query: {},
});

// Route `refreshUser` (always resolves) and `validateRouteAccount` (returns the
// path-scoped user for the URL account) through a single dispatch mock.
function mockDispatch({ routeGoodStanding, validateThrows = false } = {}) {
  store.dispatch.mockImplementation(async (action, payload) => {
    if (action === 'refreshUser') {
      return undefined;
    }
    if (action === 'validateRouteAccount') {
      if (validateThrows) {
        throw new Error('403');
      }
      return {
        current_account: {
          id: payload?.accountId,
          good_standing: routeGoodStanding,
        },
      };
    }
    return undefined;
  });
}

describe('billing gate auth guard (Linear T53)', () => {
  beforeEach(() => {
    store.dispatch.mockReset();
    store.getters.featureFlags = { multiAccountEnabled: true };
    store.getters.isLoggedIn = true;
    store.getters.isConfirmed = true;
    store.getters.toCanonicalUrl = null;
    store.state.user = { current_account: { id: 7, good_standing: true } };
  });

  describe('multiAccountEnabled on', () => {
    it('redirects a member with URL-account good_standing false to /{account_id}/upgrade', async () => {
      // Session account (7) is in good standing; the URL account (999) is NOT.
      // Standing must follow the URL account, so the guard still gates.
      mockDispatch({ routeGoodStanding: false });

      const redirect = await checkAuth(scopedTo('/999/dashboard', '999'));

      expect(store.dispatch).toHaveBeenCalledWith('validateRouteAccount', {
        accountId: '999',
      });
      expect(redirect).toEqual({ path: '/999/upgrade' });
    });

    it('does not gate when the URL account is in good standing (even if the session account is not)', async () => {
      store.state.user = { current_account: { id: 7, good_standing: false } };
      mockDispatch({ routeGoodStanding: true });

      const redirect = await checkAuth(scopedTo('/999/dashboard', '999'));

      expect(store.dispatch).toHaveBeenCalledWith('validateRouteAccount', {
        accountId: '999',
      });
      expect(redirect).toBeUndefined();
    });

    it('preserves the settings-path exception for a suspended URL account', async () => {
      mockDispatch({ routeGoodStanding: false });

      const redirect = await checkAuth(
        scopedTo('/999/settings/billing', '999')
      );

      expect(redirect).toBeUndefined();
    });

    it('does not loop when already on the account-scoped upgrade page', async () => {
      mockDispatch({ routeGoodStanding: false });

      const redirect = await checkAuth(scopedTo('/999/upgrade', '999'));

      expect(redirect).toBeUndefined();
    });

    it('reuses the session standing (no extra request) when the URL account matches the session account', async () => {
      store.state.user = { current_account: { id: 7, good_standing: false } };
      mockDispatch({ routeGoodStanding: true });

      const redirect = await checkAuth(scopedTo('/7/dashboard', '7'));

      expect(store.dispatch).not.toHaveBeenCalledWith(
        'validateRouteAccount',
        expect.anything()
      );
      expect(redirect).toEqual({ path: '/7/upgrade' });
    });

    it('falls back to the session standing when the URL-account lookup fails', async () => {
      // Session account is in good standing; a failed lookup must not trap the
      // user on /upgrade.
      store.state.user = { current_account: { id: 7, good_standing: true } };
      mockDispatch({ validateThrows: true });

      const redirect = await checkAuth(scopedTo('/999/dashboard', '999'));

      expect(store.dispatch).toHaveBeenCalledWith('validateRouteAccount', {
        accountId: '999',
      });
      expect(redirect).toBeUndefined();
    });
  });

  describe('multiAccountEnabled off', () => {
    beforeEach(() => {
      store.getters.featureFlags = { multiAccountEnabled: false };
    });

    it('keeps the flat /upgrade redirect using the session-account standing', async () => {
      store.state.user = { current_account: { id: 7, good_standing: false } };
      mockDispatch({ routeGoodStanding: true });

      const redirect = await checkAuth(scopedTo('/dashboard'));

      expect(store.dispatch).not.toHaveBeenCalledWith(
        'validateRouteAccount',
        expect.anything()
      );
      expect(redirect).toEqual({ path: '/upgrade' });
    });

    it('does not gate a session account in good standing', async () => {
      store.state.user = { current_account: { id: 7, good_standing: true } };
      mockDispatch({ routeGoodStanding: false });

      const redirect = await checkAuth(scopedTo('/dashboard'));

      expect(redirect).toBeUndefined();
    });
  });
});
