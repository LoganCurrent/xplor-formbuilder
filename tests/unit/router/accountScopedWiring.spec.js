import { createRouter, createMemoryHistory } from 'vue-router';
import {
  accountIdFromPath,
  accountScopedRedirect,
  buildAccountScopedParent,
  installAccountIdNamedNavigation,
  resolveGuardAccountId,
  selectAccountScopedRoutes,
} from '@/router/accountScopedRoutes';

// Representative slice of the real table: agnostic routes, account-scoped
// routes, and the catch-all.
const flatRoutes = [
  { path: '/', name: 'root', redirect: '/login' },
  { path: '/login', name: 'login', component: { template: '<div />' } },
  { path: '/health', name: 'health', component: { template: '<div />' } },
  { path: '/dashboard', name: 'dashboard', component: { template: '<div />' } },
  {
    path: '/contacts',
    name: 'contacts',
    component: { template: '<div />' },
  },
  {
    path: '/contacts/add',
    name: 'AddContacts',
    component: { template: '<div />' },
  },
  {
    path: '/contacts/unsubscribe',
    name: 'UnsubscribeContacts',
    component: { template: '<div />' },
  },
  {
    path: '/calendar/list',
    name: 'calendar list',
    component: { template: '<div />' },
  },
  {
    path: '/account/team',
    name: 'account team',
    component: { template: '<div />' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: { template: '<div />' },
  },
];

// Mirrors the live wiring: the full flat table is registered in createRouter,
// then turning the flag on removes flat account-scoped routes by name and
// adds the nested `/:account_id` parent (so nested children can keep their
// names). Turning it off reverses the swap.
function installRouter(routes = flatRoutes, { sessionAccountId } = {}) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes,
  });
  const scoped = selectAccountScopedRoutes(routes);
  let removeParent = null;
  let multiAccountEnabled = false;

  const removeNamedTree = (route) => {
    (route.children || []).forEach(removeNamedTree);
    if (route.name != null && router.hasRoute(route.name)) {
      router.removeRoute(route.name);
    }
  };
  const removeFlat = () => scoped.forEach(removeNamedTree);
  const addFlat = () => {
    for (const route of scoped) {
      if (route.name != null && !router.hasRoute(route.name)) {
        router.addRoute(route);
      }
    }
  };
  const enable = () => {
    removeFlat();
    removeParent = router.addRoute(buildAccountScopedParent(routes));
    multiAccountEnabled = true;
  };
  const disable = () => {
    if (removeParent) {
      removeParent();
      removeParent = null;
    }
    addFlat();
    multiAccountEnabled = false;
  };

  installAccountIdNamedNavigation(router, {
    isEnabled: () => multiAccountEnabled,
    getAccountId: (currentLocation) =>
      currentLocation?.params?.account_id ??
      router.currentRoute.value.params.account_id ??
      sessionAccountId,
  });

  return { router, enable, disable };
}

/**
 * Mirrors production: account-aware re-prefix guard, then routeAccountId sync.
 * routeAccountId is preferred over from.params so SPA account-switch redirects
 * do not keep the previous account prefix.
 */
function withGuard(router, sessionAccountId) {
  let routeAccountId = null;

  router.beforeEach((to, from) => {
    const accountId = resolveGuardAccountId({
      routeAccountId,
      fromAccountId: from.params.account_id,
      sessionAccountId,
    });
    const redirect = accountScopedRedirect(
      to,
      accountId,
      (target) => router.resolve(target).name !== 'NotFound'
    );
    if (redirect) {
      return redirect;
    }
  });

  router.beforeEach((to) => {
    routeAccountId = to.params.account_id ?? accountIdFromPath(to.path) ?? null;
  });
}

describe('account-scoped route wiring', () => {
  describe('flag off (flat table only)', () => {
    const { router } = installRouter();

    it('resolves flat routes as today', () => {
      expect(router.resolve('/dashboard').name).toBe('dashboard');
      expect(router.resolve('/login').name).toBe('login');
    });

    it('sends account-prefixed paths to NotFound', () => {
      expect(router.resolve('/123/dashboard').name).toBe('NotFound');
    });
  });

  describe('flag on (flat scoped routes swapped for the numeric parent)', () => {
    const { router, enable } = installRouter();
    enable();

    it('matches /123/dashboard and keeps the route name', () => {
      const resolved = router.resolve('/123/dashboard');
      expect(resolved.params.account_id).toBe('123');
      expect(resolved.name).toBe('dashboard');
      expect(resolved.matched[resolved.matched.length - 1].path).toBe(
        '/:account_id(\\d+)/dashboard'
      );
    });

    it('keeps route names on nested routes (regression: componentMap[route.name])', () => {
      expect(router.resolve('/123/account/team').name).toBe('account team');
    });

    it('keeps /login and /health account-agnostic', () => {
      expect(router.resolve('/login').name).toBe('login');
      expect(router.resolve('/login').params.account_id).toBeUndefined();
      expect(router.resolve('/health').name).toBe('health');
    });

    it('removes the flat account-scoped routes', () => {
      expect(router.resolve('/dashboard').name).toBe('NotFound');
    });

    it('does not let /account/team steal "account" as the account_id', () => {
      const resolved = router.resolve('/account/team');
      expect(resolved.name).toBe('NotFound');
      expect(resolved.params.account_id).toBeUndefined();
    });
  });

  describe('teardown when the flag turns off', () => {
    it('restores the flat routes and stops matching account-prefixed URLs', () => {
      const { router, enable, disable } = installRouter();

      enable();
      expect(router.resolve('/123/dashboard').name).toBe('dashboard');
      expect(router.resolve('/dashboard').name).toBe('NotFound');

      // Flag flips off (e.g. account switch to a flag-off account).
      disable();
      expect(router.resolve('/123/dashboard').name).toBe('NotFound');
      expect(router.resolve('/dashboard').name).toBe('dashboard');
      expect(router.resolve('/login').name).toBe('login');
    });
  });

  describe('account-aware navigation guard (preserves :account_id)', () => {
    it('prefixes a flat account-scoped push using the session account', async () => {
      const { router, enable } = installRouter();
      enable();
      withGuard(router, '3495');
      await router.push('/dashboard');
      expect(router.currentRoute.value.fullPath).toBe('/3495/dashboard');
      expect(router.currentRoute.value.params.account_id).toBe('3495');
      expect(router.currentRoute.value.name).toBe('dashboard');
    });

    it('preserves the current account when navigating between scoped routes', async () => {
      const { router, enable } = installRouter();
      enable();
      withGuard(router, '1');
      await router.push('/3495/dashboard');
      await router.push('/account/team');
      expect(router.currentRoute.value.fullPath).toBe('/3495/account/team');
    });

    it('does not redirect agnostic routes', async () => {
      const { router, enable } = installRouter();
      enable();
      withGuard(router, '3495');
      await router.push('/login');
      expect(router.currentRoute.value.fullPath).toBe('/login');
      expect(router.currentRoute.value.params.account_id).toBeUndefined();
    });

    it('does not loop on an already-prefixed target', async () => {
      const { router, enable } = installRouter();
      enable();
      withGuard(router, '3495');
      await router.push('/3495/dashboard');
      expect(router.currentRoute.value.fullPath).toBe('/3495/dashboard');
    });

    it('keeps intentional { name: NotFound } on the 404 page (not the dashboard)', async () => {
      // Mirrors checkUIASettings / checkCampaignSyncingHQ: a beforeEnter that
      // returns `{ name: 'NotFound' }`. That resolves to the catch-all at `/`;
      // without the agnostic-path short-circuit the guard would prefix it to
      // `/{accountId}/` and land on the account dashboard.
      const routes = [
        { path: '/login', name: 'login', component: { template: '<div />' } },
        {
          path: '/dashboard',
          name: 'dashboard',
          component: { template: '<div />' },
        },
        {
          path: '/settings/:tab',
          name: 'settings',
          component: { template: '<div />' },
          beforeEnter: () => ({ name: 'NotFound' }),
        },
        {
          path: '/:pathMatch(.*)*',
          name: 'NotFound',
          component: { template: '<div />' },
        },
      ];
      const { router, enable } = installRouter(routes);
      enable();
      withGuard(router, '3495');

      await router.push('/3495/dashboard');
      await router.push('/3495/settings/admin');
      expect(router.currentRoute.value.name).toBe('NotFound');
      expect(router.currentRoute.value.fullPath).not.toMatch(/dashboard/);
    });

    it('converges (no redirect loop) when a beforeEnter redirects to a flat scoped path', async () => {
      // Reproduces the checkAuth `/upgrade` interaction: a guard that redirects
      // to a flat scoped path, decided against the account-stripped path.
      const stripAccountId = (p) => p.replace(/^\/\d+(?=\/|$)/, '');
      const bounceToUpgrade = (to) =>
        stripAccountId(to.path) !== '/upgrade'
          ? { path: '/upgrade' }
          : undefined;
      const routes = [
        { path: '/login', name: 'login', component: { template: '<div />' } },
        {
          path: '/upgrade',
          name: 'upgrade',
          component: { template: '<div />' },
          beforeEnter: bounceToUpgrade,
        },
        {
          path: '/dashboard',
          name: 'dashboard',
          component: { template: '<div />' },
          beforeEnter: bounceToUpgrade,
        },
        {
          path: '/:pathMatch(.*)*',
          name: 'NotFound',
          component: { template: '<div />' },
        },
      ];
      const { router, enable } = installRouter(routes, {
        sessionAccountId: '3495',
      });
      enable();
      withGuard(router, '3495');

      await router.push('/3495/dashboard');
      expect(router.currentRoute.value.fullPath).toBe('/3495/upgrade');
      expect(router.currentRoute.value.params.account_id).toBe('3495');
    });

    it('re-prefixes a flat beforeEnter redirect with the new account after an SPA account switch', async () => {
      // SPA switch: session already on the new account, navigate to
      // `/{new}/dashboard`, beforeEnter redirects flat `/upgrade`. `from` still
      // has the old account_id — must not land under the old account.
      const stripAccountId = (p) => p.replace(/^\/\d+(?=\/|$)/, '');
      const bounceToUpgrade = (to) =>
        stripAccountId(to.path) !== '/upgrade'
          ? { path: '/upgrade' }
          : undefined;
      const routes = [
        { path: '/login', name: 'login', component: { template: '<div />' } },
        {
          path: '/upgrade',
          name: 'upgrade',
          component: { template: '<div />' },
          beforeEnter: bounceToUpgrade,
        },
        {
          path: '/dashboard',
          name: 'dashboard',
          component: { template: '<div />' },
          beforeEnter: bounceToUpgrade,
        },
        {
          path: '/:pathMatch(.*)*',
          name: 'NotFound',
          component: { template: '<div />' },
        },
      ];
      const { router, enable } = installRouter(routes, {
        sessionAccountId: '42',
      });
      enable();
      withGuard(router, '42');

      await router.push('/1234/dashboard');
      // Landed on upgrade under the first account (bounce from dashboard).
      expect(router.currentRoute.value.fullPath).toBe('/1234/upgrade');

      // Simulate SPA account switch: session is already 42; push the new
      // account dashboard. Flat /upgrade must re-prefix with 42, not 1234.
      await router.push('/42/dashboard');
      expect(router.currentRoute.value.fullPath).toBe('/42/upgrade');
      expect(router.currentRoute.value.params.account_id).toBe('42');
    });
  });

  describe('named navigation (injects account_id)', () => {
    it('pushes { name } from an agnostic page using the session account', async () => {
      // Without injection, Vue Router throws Missing required param "account_id"
      // before the path-prefixing guard can run.
      const { router, enable } = installRouter(undefined, {
        sessionAccountId: '3495',
      });
      enable();
      withGuard(router, '3495');

      await router.push('/login');
      await router.push({ name: 'contacts' });
      expect(router.currentRoute.value.fullPath).toBe('/3495/contacts');
      expect(router.currentRoute.value.name).toBe('contacts');
    });

    it('keeps account context for contacts / AddContacts / UnsubscribeContacts', async () => {
      const { router, enable } = installRouter(undefined, {
        sessionAccountId: '3495',
      });
      enable();
      withGuard(router, '3495');

      await router.push('/3495/contacts');
      await router.push({ name: 'AddContacts' });
      expect(router.currentRoute.value.fullPath).toBe('/3495/contacts/add');

      await router.push({ name: 'UnsubscribeContacts' });
      expect(router.currentRoute.value.fullPath).toBe(
        '/3495/contacts/unsubscribe'
      );

      await router.push({ name: 'contacts' });
      expect(router.currentRoute.value.fullPath).toBe('/3495/contacts');
    });

    it('preserves query on named calendar list navigation', async () => {
      const { router, enable } = installRouter(undefined, {
        sessionAccountId: '3495',
      });
      enable();
      withGuard(router, '3495');

      await router.push('/3495/dashboard');
      await router.push({ name: 'calendar list', query: { type: 'emails' } });
      expect(router.currentRoute.value.fullPath).toBe(
        '/3495/calendar/list?type=emails'
      );
      expect(router.currentRoute.value.name).toBe('calendar list');
    });

    it('resolves named account-scoped links from /login (RouterLink path)', async () => {
      const { router, enable } = installRouter(undefined, {
        sessionAccountId: '3495',
      });
      enable();

      await router.push('/login');
      const resolved = router.resolve({ name: 'contacts' });
      expect(resolved.name).toBe('contacts');
      expect(resolved.params.account_id).toBe('3495');
      expect(resolved.path).toBe('/3495/contacts');
    });

    it('does not inject account_id into agnostic named routes', async () => {
      const { router, enable } = installRouter(undefined, {
        sessionAccountId: '3495',
      });
      enable();

      await router.push('/3495/dashboard');
      await router.push({ name: 'login' });
      expect(router.currentRoute.value.fullPath).toBe('/login');
      expect(router.currentRoute.value.params.account_id).toBeUndefined();
    });
  });

  describe('cold-load re-resolution (flag resolves after initial navigation)', () => {
    it('re-resolves an account URL that first matched NotFound once the parent is added', async () => {
      const { router, enable } = installRouter();

      // Hard load before the flag resolved: only the flat table exists.
      await router.push('/3495/dashboard');
      expect(router.currentRoute.value.name).toBe('NotFound');

      // Flag flips on -> swap to nested, then re-resolve the pending URL.
      enable();
      const current = router.currentRoute.value;
      if (current.name === 'NotFound' && /^\/\d+(\/|$)/.test(current.path)) {
        await router.replace({
          path: current.path,
          query: current.query,
          hash: current.hash,
          force: true,
        });
      }

      expect(router.currentRoute.value.name).toBe('dashboard');
      expect(router.currentRoute.value.params.account_id).toBe('3495');
    });
  });
});
