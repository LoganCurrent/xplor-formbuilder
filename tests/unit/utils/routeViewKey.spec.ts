import {
  buildRouteViewKey,
  LEGACY_ROUTE_VIEW_KEY,
} from '@/utils/routeViewKey';

describe('buildRouteViewKey', () => {
  it('uses a stable key when the route has no account id so query/path changes do not remount', () => {
    const withQuery = buildRouteViewKey({
      fullPath: '/campaigns?tab=all',
      path: '/campaigns',
      params: {},
    });
    const otherQuery = buildRouteViewKey({
      fullPath: '/campaigns?tab=draft',
      path: '/campaigns',
      params: {},
    });
    const otherPath = buildRouteViewKey({
      fullPath: '/dashboard',
      path: '/dashboard',
      params: {},
    });
    const loginWithQuery = buildRouteViewKey({
      fullPath: '/login?next=/dashboard',
      path: '/login',
      params: {},
    });

    expect(withQuery).toBe(LEGACY_ROUTE_VIEW_KEY);
    expect(otherQuery).toBe(withQuery);
    expect(otherPath).toBe(withQuery);
    expect(loginWithQuery).toBe(LEGACY_ROUTE_VIEW_KEY);
  });

  it('does not change key when multiAccountEnabled would flip after ConfigCat loads', () => {
    // Boot often paints before getConfigCat; the key must not depend on the
    // flag so the top-level router-view is not remounted on every flag-on boot.
    const flatBeforeFlags = buildRouteViewKey({
      path: '/dashboard',
      fullPath: '/dashboard',
      params: {},
    });
    const flatAfterFlags = buildRouteViewKey({
      path: '/dashboard',
      fullPath: '/dashboard',
      params: {},
    });
    const accountBeforeFlags = buildRouteViewKey({
      path: '/7/dashboard',
      fullPath: '/7/dashboard',
      params: { account_id: '7' },
    });
    const accountAfterFlags = buildRouteViewKey({
      path: '/7/dashboard',
      fullPath: '/7/dashboard',
      params: { account_id: '7' },
    });

    expect(flatBeforeFlags).toBe(flatAfterFlags);
    expect(flatBeforeFlags).toBe(LEGACY_ROUTE_VIEW_KEY);
    expect(accountBeforeFlags).toBe(accountAfterFlags);
    expect(accountBeforeFlags).toBe('account:7');
  });

  it('keys only by account id when the route is account-scoped', () => {
    expect(
      buildRouteViewKey({
        name: 'campaigns',
        path: '/7/campaigns',
        fullPath: '/7/campaigns',
        params: { account_id: '7' },
      })
    ).toBe('account:7');
  });

  it('keeps the same key across in-account navigations and query changes', () => {
    const campaigns = buildRouteViewKey({
      name: 'campaigns',
      path: '/7/campaigns',
      fullPath: '/7/campaigns?tab=all',
      params: { account_id: '7' },
    });
    const dashboard = buildRouteViewKey({
      name: 'dashboard',
      path: '/7/dashboard',
      fullPath: '/7/dashboard',
      params: { account_id: '7' },
    });
    const campaignsOtherQuery = buildRouteViewKey({
      name: 'campaigns',
      path: '/7/campaigns',
      fullPath: '/7/campaigns?tab=draft',
      params: { account_id: '7' },
    });

    expect(campaigns).toBe('account:7');
    expect(dashboard).toBe(campaigns);
    expect(campaignsOtherQuery).toBe(campaigns);
  });

  it('returns a different key when only account id changes', () => {
    const first = buildRouteViewKey({
      name: 'campaigns',
      path: '/7/campaigns',
      fullPath: '/7/campaigns',
      params: { account_id: '7' },
    });
    const second = buildRouteViewKey({
      name: 'campaigns',
      path: '/42/campaigns',
      fullPath: '/42/campaigns',
      params: { account_id: '42' },
    });

    expect(first).toBe('account:7');
    expect(second).toBe('account:42');
    expect(first).not.toBe(second);
  });
});
