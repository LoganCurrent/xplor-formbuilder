import { createMemoryHistory, createRouter } from 'vue-router';
import {
  ACCOUNT_PICKER_PATH,
  accountPickerRedirect,
  accountScopedRedirect,
  buildAccountScopedParent,
} from '@/router/accountScopedRoutes';

// The legacy flat-URL redirect (BTQ2-97 / plan §4.2.3) is layered on top of the
// account-aware navigation from BTQ2-96 (#2569/#2571). Under `multiAccountEnabled`
// the flat account-scoped routes are SWAPPED OUT for their `/:account_id` nested
// forms, so a bookmarked flat URL like `/dashboard` resolves to NotFound. The
// guard then:
//   1. accountScopedRedirect(...) → `/{accountId}/dashboard` when an account is
//      known (validated so a real swapped-out route resolves, a typo does not);
//   2. accountPickerRedirect(...) → the picker shell when the user is
//      authenticated but has no last-used account to prefix with.
//
// This router reproduces the flag-on swap: agnostic routes + picker + catch-all
// stay flat, the account-scoped routes live only under the nested parent.
const stub = { template: '<div />' };

const agnosticRoutes = [
  { path: '/', name: 'root', redirect: '/login' },
  { path: '/login', name: 'login', component: stub },
  { path: '/health', name: 'health', component: stub },
  { path: '/reset-password/:token', name: 'reset password', component: stub },
  { path: ACCOUNT_PICKER_PATH, name: 'account picker', component: stub },
];
const scopedRoutes = [
  { path: '/dashboard', name: 'dashboard', component: stub },
  { path: '/campaigns', name: 'campaigns', component: stub },
];
const catchAll = {
  path: '/:pathMatch(.*)*',
  name: 'NotFound',
  component: stub,
};

function makeSwappedRouter() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [...agnosticRoutes, catchAll],
  });
  // Nested children mirror the flat account-scoped routes; the flat forms are
  // intentionally absent (removed by the swap when the flag is on).
  router.addRoute(
    buildAccountScopedParent([...agnosticRoutes, ...scopedRoutes, catchAll])
  );
  return router;
}

const router = makeSwappedRouter();
const resolvesToRealRoute = (path) => router.resolve(path).name !== 'NotFound';
const accountScopedProbe = (path) => resolvesToRealRoute(`/1${path}`);

// Mirrors the two-step account-aware navigation guard in router/index.js.
function guardRedirect(to, { isLoggedIn, accountId }) {
  const prefix = accountScopedRedirect(to, accountId, resolvesToRealRoute);
  if (prefix) {
    return prefix;
  }
  return accountPickerRedirect(
    to,
    { isLoggedIn, accountId },
    accountScopedProbe
  );
}

describe('legacy flat-URL redirect (BTQ2-97)', () => {
  describe('guard behaviour: last-used account present', () => {
    it('prefixes a flat account-scoped path with the account id', () => {
      const result = guardRedirect(router.resolve('/dashboard'), {
        isLoggedIn: true,
        accountId: 123,
      });
      expect(result).toEqual({ path: '/123/dashboard', query: {}, hash: '' });
    });

    it('prefixes /campaigns → /123/campaigns, preserving query and hash', () => {
      const result = guardRedirect(router.resolve('/campaigns?tab=active#x'), {
        isLoggedIn: true,
        accountId: '123',
      });
      expect(result.path).toBe('/123/campaigns');
      expect(result.query).toEqual({ tab: 'active' });
      expect(result.hash).toBe('#x');
    });

    it('does not redirect an already account-prefixed path', () => {
      expect(
        guardRedirect(router.resolve('/123/dashboard'), {
          isLoggedIn: true,
          accountId: 123,
        })
      ).toBeNull();
    });

    it('does not redirect account-agnostic routes (/login)', () => {
      expect(
        guardRedirect(router.resolve('/login'), {
          isLoggedIn: true,
          accountId: 123,
        })
      ).toBeNull();
    });
  });

  describe('guard behaviour: no last-used account → picker', () => {
    it('routes a flat account-scoped path to the picker entry point', () => {
      const result = guardRedirect(router.resolve('/dashboard'), {
        isLoggedIn: true,
        accountId: undefined,
      });
      expect(result).toEqual({ path: ACCOUNT_PICKER_PATH });
    });

    it('routes /campaigns to the picker too', () => {
      expect(
        guardRedirect(router.resolve('/campaigns'), {
          isLoggedIn: true,
          accountId: null,
        })
      ).toEqual({ path: ACCOUNT_PICKER_PATH });
    });

    it('does not send agnostic routes to the picker', () => {
      expect(
        guardRedirect(router.resolve('/login'), {
          isLoggedIn: true,
          accountId: null,
        })
      ).toBeNull();
    });

    it('does not send the picker route to itself (no loop)', () => {
      expect(
        guardRedirect(router.resolve(ACCOUNT_PICKER_PATH), {
          isLoggedIn: true,
          accountId: null,
        })
      ).toBeNull();
    });

    it('does not send a genuine 404 typo to the picker', () => {
      expect(
        guardRedirect(router.resolve('/not-a-real-page'), {
          isLoggedIn: true,
          accountId: null,
        })
      ).toBeNull();
    });
  });

  describe('accountPickerRedirect edge cases', () => {
    it('returns null when unauthenticated (checkAuth sends to /login instead)', () => {
      expect(
        accountPickerRedirect(
          router.resolve('/dashboard'),
          { isLoggedIn: false, accountId: null },
          accountScopedProbe
        )
      ).toBeNull();
    });

    it('returns null when an account IS known (accountScopedRedirect owns it)', () => {
      expect(
        accountPickerRedirect(
          router.resolve('/dashboard'),
          { isLoggedIn: true, accountId: 123 },
          accountScopedProbe
        )
      ).toBeNull();
    });

    it('does not route an already account-prefixed path to the picker', () => {
      expect(
        accountPickerRedirect(
          router.resolve('/123/dashboard'),
          { isLoggedIn: true, accountId: null },
          accountScopedProbe
        )
      ).toBeNull();
    });

    it('ignores param-bearing agnostic routes (/reset-password/:token)', () => {
      expect(
        accountPickerRedirect(
          router.resolve('/reset-password/abc'),
          { isLoggedIn: true, accountId: null },
          accountScopedProbe
        )
      ).toBeNull();
    });

    it('routes to the picker even without a probe (classification only)', () => {
      expect(
        accountPickerRedirect(router.resolve('/dashboard'), {
          isLoggedIn: true,
          accountId: null,
        })
      ).toEqual({ path: ACCOUNT_PICKER_PATH });
    });
  });
});
