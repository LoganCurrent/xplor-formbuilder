/**
 * Cold-load race (BTQ2-97): ConfigCat can flip `multiAccountEnabled` on while
 * the initial navigation to a flat account-scoped path is still in flight
 * (`checkAuth` awaits `refreshUser`). redirectPendingFlatRoute must wait until
 * the router has settled, otherwise it observes the start location (`/`) — an
 * agnostic no-op — and the in-flight nav confirms flat `/dashboard`.
 */
const { createMemoryHistory, createRouter } = require('vue-router');
const { h } = require('vue');
const {
  accountScopedRedirect,
  accountPickerRedirect,
  buildAccountScopedParent,
  selectAccountScopedRoutes,
} = require('@/router/accountScopedRoutes');

const stub = { render: () => h('div') };

function makeRouter(routes) {
  const router = createRouter({ history: createMemoryHistory(), routes });
  const scoped = selectAccountScopedRoutes(routes);
  let removeParent = null;

  const removeNamedTree = (route) => {
    (route.children || []).forEach(removeNamedTree);
    if (route.name != null && router.hasRoute(route.name)) {
      router.removeRoute(route.name);
    }
  };

  function registerAccountScopedParent() {
    if (removeParent) return false;
    scoped.forEach(removeNamedTree);
    removeParent = router.addRoute(buildAccountScopedParent(routes));
    return true;
  }

  async function onFlagEnabled(accountId, { awaitReady = true } = {}) {
    // Mirrors router/index.js: wait for the settled location, then swap + redirect.
    if (awaitReady) {
      await router.isReady();
    }
    registerAccountScopedParent();
    const current = router.currentRoute.value;
    const id = current.params?.account_id ?? accountId;
    const target =
      accountScopedRedirect(
        current,
        id,
        (path) => router.resolve(path).name !== 'NotFound'
      ) ??
      accountPickerRedirect(
        current,
        { isLoggedIn: true, accountId: id },
        (path) => router.resolve(`/1${path}`).name !== 'NotFound'
      );
    if (target) {
      await router.replace(target);
    }
  }

  return { router, onFlagEnabled };
}

describe('cold-load flat /dashboard redirect when flag turns on', () => {
  const baseRoutes = [
    { path: '/login', name: 'login', component: stub },
    { path: '/dashboard', name: 'dashboard', component: stub },
    { path: '/contacts', name: 'contacts', component: stub },
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: stub },
  ];

  it('redirects /dashboard → /42/dashboard after swap (settled nav)', async () => {
    const { router, onFlagEnabled } = makeRouter(baseRoutes);

    await router.push('/dashboard');
    expect(router.currentRoute.value.fullPath).toBe('/dashboard');

    await onFlagEnabled(42);

    expect(router.currentRoute.value.fullPath).toBe('/42/dashboard');
    expect(router.currentRoute.value.params.account_id).toBe('42');
  });

  it('still redirects when the flag flips while /dashboard navigation is in flight', async () => {
    let releaseEnter;
    const enterGate = new Promise((resolve) => {
      releaseEnter = resolve;
    });

    const routes = [
      { path: '/login', name: 'login', component: stub },
      {
        path: '/dashboard',
        name: 'dashboard',
        component: stub,
        // Simulates checkAuth's await refreshUser holding the initial nav open
        // while getConfigCat resolves and the flag watcher runs.
        beforeEnter: () => enterGate.then(() => true),
      },
      { path: '/:pathMatch(.*)*', name: 'NotFound', component: stub },
    ];
    const { router, onFlagEnabled } = makeRouter(routes);

    const navPromise = router.push('/dashboard');

    // Without awaiting isReady first: current is still `/` (agnostic), so the
    // pending-flat redirect is a no-op.
    await onFlagEnabled(42, { awaitReady: false });
    expect(router.currentRoute.value.fullPath).toBe('/');

    releaseEnter();
    await navPromise;
    // In-flight nav confirms the flat route after the too-early redirect.
    expect(router.currentRoute.value.fullPath).toBe('/dashboard');

    // With await router.isReady() (production fix), redirect the settled flat URL.
    await onFlagEnabled(42, { awaitReady: true });
    expect(router.currentRoute.value.fullPath).toBe('/42/dashboard');
    expect(router.currentRoute.value.params.account_id).toBe('42');
  });

  it('guard prefixes SPA push to /dashboard when flag already on', async () => {
    const routes = [
      { path: '/login', name: 'login', component: stub },
      { path: '/dashboard', name: 'dashboard', component: stub },
      { path: '/contacts', name: 'contacts', component: stub },
      { path: '/:pathMatch(.*)*', name: 'NotFound', component: stub },
    ];
    const router = createRouter({ history: createMemoryHistory(), routes });
    const scoped = selectAccountScopedRoutes(routes);
    scoped.forEach((route) => {
      if (route.name != null && router.hasRoute(route.name)) {
        router.removeRoute(route.name);
      }
    });
    router.addRoute(buildAccountScopedParent(routes));

    router.beforeEach((to, from) => {
      const accountId = from.params.account_id ?? 42;
      const redirect = accountScopedRedirect(
        to,
        accountId,
        (path) => router.resolve(path).name !== 'NotFound'
      );
      if (redirect) return redirect;
    });

    await router.push('/42/contacts');
    await router.push('/dashboard');
    expect(router.currentRoute.value.fullPath).toBe('/42/dashboard');
  });
});
