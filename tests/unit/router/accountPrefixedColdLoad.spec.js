/**
 * Cold-load / duplicate-tab race for account-prefixed URLs (e.g. `/1200/calendar`).
 *
 * Before `multiAccountEnabled` resolves, `/{account_id}/…` matches NotFound.
 * If the flag watcher re-resolves before `router.isReady()`, it sees the start
 * location (`/`) and skips recovery — leaving the duplicated tab on
 * "We were unable to find this page...".
 */
const { createMemoryHistory, createRouter } = require('vue-router');
const { h } = require('vue');
const {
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

  async function resolvePendingAccountScopedRoute() {
    const current = router.currentRoute.value;
    if (current.name === 'NotFound' && /^\/\d+(\/|$)/.test(current.path)) {
      await router.replace({
        path: current.path,
        query: current.query,
        hash: current.hash,
        force: true,
      });
    }
  }

  /** Mirrors router/index.js flag watcher (with optional isReady await). */
  async function onFlagEnabled({ awaitReady = true } = {}) {
    if (awaitReady) {
      await router.isReady();
    }
    if (registerAccountScopedParent()) {
      await resolvePendingAccountScopedRoute();
    }
  }

  return { router, onFlagEnabled };
}

describe('cold-load / duplicate-tab recovery for /{account_id}/calendar', () => {
  const baseRoutes = [
    { path: '/login', name: 'login', component: stub },
    { path: '/calendar', name: 'calendar', component: stub },
    { path: '/dashboard', name: 'dashboard', component: stub },
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: stub },
  ];

  it('re-resolves /1200/calendar after the parent is registered (settled nav)', async () => {
    const { router, onFlagEnabled } = makeRouter(baseRoutes);

    await router.push('/1200/calendar');
    expect(router.currentRoute.value.name).toBe('NotFound');

    await onFlagEnabled();

    expect(router.currentRoute.value.name).toBe('calendar');
    expect(router.currentRoute.value.params.account_id).toBe('1200');
    expect(router.currentRoute.value.fullPath).toBe('/1200/calendar');
  });

  it('stays on NotFound when re-resolve runs before the initial nav settles', async () => {
    let releaseEnter;
    const enterGate = new Promise((resolve) => {
      releaseEnter = resolve;
    });

    const routes = [
      { path: '/login', name: 'login', component: stub },
      { path: '/calendar', name: 'calendar', component: stub },
      {
        path: '/:pathMatch(.*)*',
        name: 'NotFound',
        component: stub,
        // Hold catch-all confirmation so ConfigCat can flip mid-flight
        // (duplicate tab: App getConfigCat while initial nav is still open).
        beforeEnter: () => enterGate.then(() => true),
      },
    ];
    const { router, onFlagEnabled } = makeRouter(routes);

    const navPromise = router.push('/1200/calendar');

    // Bug: flag watcher runs without awaiting isReady — current is still `/`,
    // so resolvePending is a no-op. Parent is registered once; no second chance.
    await onFlagEnabled({ awaitReady: false });
    expect(router.currentRoute.value.fullPath).toBe('/');

    releaseEnter();
    await navPromise;

    expect(router.currentRoute.value.name).toBe('NotFound');
    expect(router.currentRoute.value.fullPath).toBe('/1200/calendar');
  });

  it('recovers when the flag watcher awaits router.isReady() during in-flight nav', async () => {
    let releaseEnter;
    const enterGate = new Promise((resolve) => {
      releaseEnter = resolve;
    });

    const routes = [
      { path: '/login', name: 'login', component: stub },
      { path: '/calendar', name: 'calendar', component: stub },
      {
        path: '/:pathMatch(.*)*',
        name: 'NotFound',
        component: stub,
        beforeEnter: () => enterGate.then(() => true),
      },
    ];
    const { router, onFlagEnabled } = makeRouter(routes);

    const navPromise = router.push('/1200/calendar');

    // Production fix: start the watcher work (awaits isReady) while nav is open.
    const flagPromise = onFlagEnabled({ awaitReady: true });

    releaseEnter();
    await navPromise;
    await flagPromise;

    expect(router.currentRoute.value.name).toBe('calendar');
    expect(router.currentRoute.value.params.account_id).toBe('1200');
    expect(router.currentRoute.value.fullPath).toBe('/1200/calendar');
  });
});
