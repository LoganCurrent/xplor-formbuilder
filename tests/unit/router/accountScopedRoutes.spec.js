import {
  ACCOUNT_AGNOSTIC_PATHS,
  ACCOUNT_PICKER_PATH,
  ACCOUNT_SCOPED_PARENT_PATH,
  accountIdFromPath,
  accountPickerTarget,
  accountScopedPath,
  accountScopedRedirect,
  buildAccountScopedParent,
  isAccessibleAccount,
  isAccountAgnosticPath,
  isSafeInternalRedirect,
  membershipFailureRedirect,
  pathHasEntityIdSegment,
  prefixRedirectTarget,
  resolveGuardAccountId,
  selectAccountScopedRoutes,
  stripAccountIdPrefix,
  toAccountScopedChild,
  withAccountIdForNamedLocation,
} from '@/router/accountScopedRoutes';

// Minimal RouteLocationNormalized-like object for accountScopedRedirect tests.
function loc({ path, name, pattern, params = {}, query = {}, hash = '' }) {
  return {
    path,
    name,
    params,
    query,
    hash,
    matched: [{ path: pattern ?? path }],
  };
}

// A small representative slice of the real route table.
const fakeRoutes = [
  { path: '/', name: 'root', redirect: '/login' },
  { path: '/login', name: 'login', component: {} },
  { path: '/health', name: 'health', component: {} },
  { path: '/dashboard', name: 'dashboard', component: {} },
  { path: '/account/team', name: 'account team', component: {} },
  { path: '/settings/profile', redirect: '/settings/company_profile' },
  {
    path: '/settings/franchise_mapping/:type',
    redirect: (to) => `/settings/product_mapping/${to.params.type}`,
  },
  {
    path: '/campaigns/:uuid',
    name: 'campaign',
    component: {},
    children: [
      { path: '', name: 'campaign overview', component: {} },
      { path: 'synced', name: 'campaign synced', component: {} },
    ],
  },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: {} },
];

describe('accountScopedRoutes', () => {
  describe('selectAccountScopedRoutes', () => {
    it('excludes agnostic routes and the catch-all', () => {
      const scoped = selectAccountScopedRoutes(fakeRoutes).map((r) => r.path);
      expect(scoped).toEqual([
        '/dashboard',
        '/account/team',
        '/settings/profile',
        '/settings/franchise_mapping/:type',
        '/campaigns/:uuid',
      ]);
    });

    it('treats every agnostic path as agnostic', () => {
      for (const path of ACCOUNT_AGNOSTIC_PATHS) {
        expect(selectAccountScopedRoutes([{ path }])).toEqual([]);
      }
    });
  });

  describe('toAccountScopedChild', () => {
    it('makes the path relative and keeps the route name', () => {
      const child = toAccountScopedChild({
        path: '/dashboard',
        name: 'dashboard',
        component: {},
      });
      expect(child.path).toBe('dashboard');
      expect(child.name).toBe('dashboard');
    });

    it('does not mutate the source route', () => {
      const source = { path: '/dashboard', name: 'dashboard', component: {} };
      toAccountScopedChild(source);
      expect(source.path).toBe('/dashboard');
      expect(source.name).toBe('dashboard');
    });

    it('re-prefixes string redirects with the active account id', () => {
      const child = toAccountScopedChild({
        path: '/settings/profile',
        redirect: '/settings/company_profile',
      });
      expect(typeof child.redirect).toBe('function');
      expect(child.redirect({ params: { account_id: '123' } })).toBe(
        '/123/settings/company_profile'
      );
    });

    it('re-prefixes function redirects while preserving their params', () => {
      const child = toAccountScopedChild({
        path: '/settings/franchise_mapping/:type',
        redirect: (to) => `/settings/product_mapping/${to.params.type}`,
      });
      expect(
        child.redirect({ params: { account_id: '123', type: 'memberships' } })
      ).toBe('/123/settings/product_mapping/memberships');
    });

    it('recursively transforms children and keeps their names', () => {
      const child = toAccountScopedChild(
        fakeRoutes.find((r) => r.path === '/campaigns/:uuid')
      );
      expect(child.path).toBe('campaigns/:uuid');
      expect(child.name).toBe('campaign');
      expect(child.children.map((c) => c.path)).toEqual(['', 'synced']);
      expect(child.children.map((c) => c.name)).toEqual([
        'campaign overview',
        'campaign synced',
      ]);
    });
  });

  describe('prefixRedirectTarget', () => {
    it('prefixes absolute string targets', () => {
      expect(prefixRedirectTarget('/foo', '123')).toBe('/123/foo');
    });

    it('leaves relative string targets untouched', () => {
      expect(prefixRedirectTarget('foo', '123')).toBe('foo');
    });

    it('prefixes the path of object targets', () => {
      expect(
        prefixRedirectTarget({ path: '/foo', query: { a: 1 } }, '123')
      ).toEqual({ path: '/123/foo', query: { a: 1 } });
    });
  });

  describe('stripAccountIdPrefix', () => {
    it('strips a leading digits-only account segment', () => {
      expect(stripAccountIdPrefix('/3495/campaigns')).toBe('/campaigns');
      expect(stripAccountIdPrefix('/3495/campaigns/items/abc')).toBe(
        '/campaigns/items/abc'
      );
      expect(stripAccountIdPrefix('/3495')).toBe('');
    });

    it('leaves flat and agnostic paths untouched', () => {
      expect(stripAccountIdPrefix('/campaigns')).toBe('/campaigns');
      expect(stripAccountIdPrefix('/dashboard')).toBe('/dashboard');
      expect(stripAccountIdPrefix('/login')).toBe('/login');
      expect(stripAccountIdPrefix('/')).toBe('/');
    });

    it('does not strip non-numeric first segments', () => {
      expect(stripAccountIdPrefix('/account/team')).toBe('/account/team');
      expect(stripAccountIdPrefix('/settings/123')).toBe('/settings/123');
    });

    it('keeps the campaigns-leaving check working with an account prefix', () => {
      // Mirrors the router.beforeEach campaignsState cleanup logic.
      const leavingCampaigns = (from, to) =>
        stripAccountIdPrefix(from).startsWith('/campaigns') &&
        !stripAccountIdPrefix(to).startsWith('/campaigns');

      expect(leavingCampaigns('/3495/campaigns', '/3495/dashboard')).toBe(true);
      expect(leavingCampaigns('/3495/campaigns', '/3495/campaigns/abc')).toBe(
        false
      );
      expect(leavingCampaigns('/campaigns', '/dashboard')).toBe(true);
    });
  });

  describe('accountIdFromPath', () => {
    it('extracts a leading digits-only account id', () => {
      expect(accountIdFromPath('/321/dashboard')).toBe('321');
      expect(accountIdFromPath('/321')).toBe('321');
      expect(accountIdFromPath('/654/campaigns/abc')).toBe('654');
    });

    it('returns null for flat, agnostic, or non-numeric paths', () => {
      expect(accountIdFromPath('/dashboard')).toBeNull();
      expect(accountIdFromPath('/login')).toBeNull();
      expect(accountIdFromPath('/')).toBeNull();
      expect(accountIdFromPath('/account/team')).toBeNull();
      expect(accountIdFromPath(null)).toBeNull();
      expect(accountIdFromPath(undefined)).toBeNull();
    });
  });

  describe('accountScopedRedirect', () => {
    it('returns null when no account id is known', () => {
      expect(
        accountScopedRedirect(loc({ path: '/dashboard' }), null)
      ).toBeNull();
      expect(
        accountScopedRedirect(loc({ path: '/dashboard' }), undefined)
      ).toBeNull();
      expect(accountScopedRedirect(loc({ path: '/dashboard' }), '')).toBeNull();
    });

    it('prefixes a flat account-scoped route with the account id', () => {
      expect(
        accountScopedRedirect(
          loc({ path: '/dashboard', name: 'dashboard' }),
          3495
        )
      ).toEqual({ path: '/3495/dashboard', query: {}, hash: '' });
    });

    it('preserves query and hash', () => {
      expect(
        accountScopedRedirect(
          loc({ path: '/campaigns', query: { tab: 'active' }, hash: '#x' }),
          '3495'
        )
      ).toEqual({
        path: '/3495/campaigns',
        query: { tab: 'active' },
        hash: '#x',
      });
    });

    it('prefixes parameterized scoped routes using the concrete path', () => {
      expect(
        accountScopedRedirect(
          loc({
            path: '/campaigns/items/abc',
            pattern: '/campaigns/items/:uuid',
          }),
          '3495'
        )
      ).toEqual({ path: '/3495/campaigns/items/abc', query: {}, hash: '' });
    });

    it('leaves account-agnostic routes untouched', () => {
      expect(accountScopedRedirect(loc({ path: '/login' }), 3495)).toBeNull();
      expect(accountScopedRedirect(loc({ path: '/health' }), 3495)).toBeNull();
      expect(
        accountScopedRedirect(
          loc({
            path: '/reset-password/abc',
            pattern: '/reset-password/:token',
          }),
          3495
        )
      ).toBeNull();
    });

    it('does not re-prefix an already account-scoped route', () => {
      expect(
        accountScopedRedirect(
          loc({ path: '/3495/dashboard', params: { account_id: '3495' } }),
          3495
        )
      ).toBeNull();
    });

    it('does not prefix a path that already starts with a numeric segment', () => {
      expect(
        accountScopedRedirect(loc({ path: '/3495/dashboard' }), 3495)
      ).toBeNull();
    });

    it('does not prefix when the prefixed target is not a real route', () => {
      // A genuine typo: the flat path fell to the catch-all and the prefixed
      // version also does not resolve to a real route.
      expect(
        accountScopedRedirect(
          loc({
            path: '/whatever',
            name: 'NotFound',
            pattern: '/:pathMatch(.*)*',
          }),
          3495,
          () => false
        )
      ).toBeNull();
    });

    it('does not prefix intentional { name: NotFound } (catch-all at /)', () => {
      // checkUIASettings / checkCampaignSyncingHQ return `{ name: 'NotFound' }`,
      // which resolves to the catch-all at `/`. Prefixing that would yield
      // `/{accountId}/` — a real account index that redirects to the dashboard.
      expect(
        accountScopedRedirect(
          loc({
            path: '/',
            name: 'NotFound',
            pattern: '/:pathMatch(.*)*',
          }),
          3495,
          () => true
        )
      ).toBeNull();
    });

    it('prefixes a swapped-out flat path when the target resolves to a real route', () => {
      // Flag on: `/dashboard` no longer matches (it fell to the catch-all), but
      // `/3495/dashboard` is a real nested route, so the guard prefixes it.
      expect(
        accountScopedRedirect(
          loc({
            path: '/dashboard',
            name: 'NotFound',
            pattern: '/:pathMatch(.*)*',
          }),
          3495,
          (target) => target === '/3495/dashboard'
        )
      ).toEqual({ path: '/3495/dashboard', query: {}, hash: '' });
    });
  });

  describe('resolveGuardAccountId', () => {
    it('returns null when no source is present', () => {
      expect(resolveGuardAccountId()).toBeNull();
      expect(resolveGuardAccountId({})).toBeNull();
      expect(
        resolveGuardAccountId({
          routeAccountId: null,
          fromAccountId: undefined,
          sessionAccountId: '',
        })
      ).toBeNull();
    });

    it('prefers the per-tab routeAccountId over from and session', () => {
      expect(
        resolveGuardAccountId({
          routeAccountId: '20',
          fromAccountId: '10',
          sessionAccountId: 30,
        })
      ).toBe('20');
    });

    it('falls back to the from account when routeAccountId is absent', () => {
      expect(
        resolveGuardAccountId({
          routeAccountId: null,
          fromAccountId: '10',
          sessionAccountId: 30,
        })
      ).toBe('10');
    });

    it('falls back to the session account when route and from are absent', () => {
      expect(
        resolveGuardAccountId({
          routeAccountId: null,
          fromAccountId: undefined,
          sessionAccountId: 30,
        })
      ).toBe(30);
    });

    it('re-prefixes a flat guard redirect with the newly switched account', () => {
      // T49: during an SPA account switch, `routeAccountId` is committed to the
      // new account before a `beforeEnter` redirect fires, while `from` still
      // reflects the previous account. The redirect must land on the new one.
      const newAccountId = '20';
      const previousFromAccountId = '10';
      const accountId = resolveGuardAccountId({
        routeAccountId: newAccountId,
        fromAccountId: previousFromAccountId,
        sessionAccountId: newAccountId,
      });
      const redirect = accountScopedRedirect(
        loc({
          path: '/upgrade',
          name: 'NotFound',
          pattern: '/:pathMatch(.*)*',
        }),
        accountId,
        (target) => target === `/${newAccountId}/upgrade`
      );
      expect(redirect).toEqual({
        path: '/20/upgrade',
        query: {},
        hash: '',
      });
    });
  });

  describe('buildAccountScopedParent', () => {
    const parent = buildAccountScopedParent(fakeRoutes);

    it('uses the digits-only parent path', () => {
      expect(parent.path).toBe(ACCOUNT_SCOPED_PARENT_PATH);
      expect(parent.path).toBe('/:account_id(\\d+)');
    });

    it('adds an index child that redirects to the account dashboard', () => {
      const indexChild = parent.children.find((c) => c.path === '');
      expect(indexChild.redirect({ params: { account_id: '123' } })).toBe(
        '/123/dashboard'
      );
    });

    it('mirrors the account-scoped routes as relative children', () => {
      const childPaths = parent.children.map((c) => c.path);
      expect(childPaths).toEqual([
        '',
        'dashboard',
        'account/team',
        'settings/profile',
        'settings/franchise_mapping/:type',
        'campaigns/:uuid',
      ]);
    });
  });

  describe('withAccountIdForNamedLocation', () => {
    const needsAccountId = (name) =>
      ['contacts', 'AddContacts', 'calendar list'].includes(name);

    it('injects account_id into named account-scoped locations', () => {
      expect(
        withAccountIdForNamedLocation(
          { name: 'contacts' },
          3495,
          needsAccountId
        )
      ).toEqual({ name: 'contacts', params: { account_id: '3495' } });
    });

    it('preserves query/hash and merges with existing params', () => {
      expect(
        withAccountIdForNamedLocation(
          {
            name: 'calendar list',
            params: { type: 'emails' },
            query: { type: 'emails' },
            hash: '#top',
          },
          '3495',
          needsAccountId
        )
      ).toEqual({
        name: 'calendar list',
        params: { type: 'emails', account_id: '3495' },
        query: { type: 'emails' },
        hash: '#top',
      });
    });

    it('does not overwrite an explicit account_id', () => {
      expect(
        withAccountIdForNamedLocation(
          { name: 'contacts', params: { account_id: '99' } },
          3495,
          needsAccountId
        )
      ).toEqual({ name: 'contacts', params: { account_id: '99' } });
    });

    it('leaves path strings, path objects, and agnostic names alone', () => {
      expect(
        withAccountIdForNamedLocation('/contacts', 3495, needsAccountId)
      ).toBe('/contacts');
      expect(
        withAccountIdForNamedLocation(
          { path: '/contacts' },
          3495,
          needsAccountId
        )
      ).toEqual({ path: '/contacts' });
      expect(
        withAccountIdForNamedLocation({ name: 'login' }, 3495, needsAccountId)
      ).toEqual({ name: 'login' });
      expect(
        withAccountIdForNamedLocation({ name: 'NotFound' }, 3495, () => false)
      ).toEqual({ name: 'NotFound' });
    });

    it('is a no-op without an account id', () => {
      const to = { name: 'contacts' };
      expect(withAccountIdForNamedLocation(to, null, needsAccountId)).toBe(to);
      expect(withAccountIdForNamedLocation(to, '', needsAccountId)).toBe(to);
    });
  });

  describe('isAccessibleAccount (Linear T52)', () => {
    const memberships = [
      { id: 321, name: 'Acme' },
      { id: 654, name: 'Globex' },
    ];

    it('matches on id regardless of string/number type', () => {
      expect(isAccessibleAccount(memberships, '321')).toBe(true);
      expect(isAccessibleAccount(memberships, 321)).toBe(true);
      expect(isAccessibleAccount(memberships, 654)).toBe(true);
    });

    it('is false when the account is absent from memberships', () => {
      expect(isAccessibleAccount(memberships, '999')).toBe(false);
    });

    it('is false for empty / missing inputs', () => {
      expect(isAccessibleAccount(memberships, null)).toBe(false);
      expect(isAccessibleAccount(memberships, '')).toBe(false);
      expect(isAccessibleAccount(undefined, '321')).toBe(false);
      expect(isAccessibleAccount(null, '321')).toBe(false);
    });

    it('does not depend on good_standing (in-membership account is accessible)', () => {
      const suspended = [{ id: 321, name: 'Acme', good_standing: false }];
      expect(isAccessibleAccount(suspended, '321')).toBe(true);
    });
  });

  describe('membershipFailureRedirect (Linear T52)', () => {
    const memberships = [{ id: 321, name: 'Acme' }];
    const scopedLoc = (path, account_id) =>
      loc({ path, params: account_id ? { account_id } : {} });

    it('redirects to the picker when the URL account is not accessible', () => {
      expect(
        membershipFailureRedirect(scopedLoc('/999/dashboard', '999'), {
          isLoggedIn: true,
          memberships,
        })
      ).toEqual({
        path: ACCOUNT_PICKER_PATH,
        query: { redirect: '/dashboard' },
      });
    });

    it('drops a bare deep path (account root) from the redirect query', () => {
      expect(
        membershipFailureRedirect(scopedLoc('/999', '999'), {
          isLoggedIn: true,
          memberships,
        })
      ).toEqual({ path: ACCOUNT_PICKER_PATH });
    });

    it('returns null when the URL account is accessible', () => {
      expect(
        membershipFailureRedirect(scopedLoc('/321/dashboard', '321'), {
          isLoggedIn: true,
          memberships,
        })
      ).toBeNull();
    });

    it('returns null when not logged in, no account id, or on the picker route', () => {
      expect(
        membershipFailureRedirect(scopedLoc('/999/dashboard', '999'), {
          isLoggedIn: false,
          memberships,
        })
      ).toBeNull();
      expect(
        membershipFailureRedirect(loc({ path: '/login', params: {} }), {
          isLoggedIn: true,
          memberships,
        })
      ).toBeNull();
      expect(
        membershipFailureRedirect(loc({ path: ACCOUNT_PICKER_PATH }), {
          isLoggedIn: true,
          memberships,
        })
      ).toBeNull();
    });

    it('parses the account id from the path on a cold open (no params yet)', () => {
      expect(
        membershipFailureRedirect(loc({ path: '/999/campaigns', params: {} }), {
          isLoggedIn: true,
          memberships,
        })
      ).toEqual({
        path: ACCOUNT_PICKER_PATH,
        query: { redirect: '/campaigns' },
      });
    });

    it('drops entity deep links even when params only have account_id (AuthAxios)', () => {
      expect(
        membershipFailureRedirect(
          loc({
            path: '/999/campaigns/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
            params: { account_id: '999' },
          }),
          { isLoggedIn: true, memberships }
        )
      ).toEqual({ path: ACCOUNT_PICKER_PATH });
      expect(
        membershipFailureRedirect(
          loc({
            path: '/999/contacts/42',
            params: { account_id: '999' },
          }),
          { isLoggedIn: true, memberships }
        )
      ).toEqual({ path: ACCOUNT_PICKER_PATH });
    });

    it('still preserves listing paths that have no entity id segment', () => {
      expect(
        membershipFailureRedirect(
          loc({
            path: '/999/campaigns',
            params: { account_id: '999' },
          }),
          { isLoggedIn: true, memberships }
        )
      ).toEqual({
        path: ACCOUNT_PICKER_PATH,
        query: { redirect: '/campaigns' },
      });
      expect(
        membershipFailureRedirect(
          loc({
            path: '/999/settings/billing',
            params: { account_id: '999' },
          }),
          { isLoggedIn: true, memberships }
        )
      ).toEqual({
        path: ACCOUNT_PICKER_PATH,
        query: { redirect: '/settings/billing' },
      });
    });

    it('preserves query (encoded, incl. null/bare keys) and hash in the redirect', () => {
      expect(
        membershipFailureRedirect(
          loc({
            path: '/999/campaigns',
            params: { account_id: '999' },
            query: { q: 'a b', flag: null },
            hash: '#top',
          }),
          { isLoggedIn: true, memberships }
        )
      ).toEqual({
        path: ACCOUNT_PICKER_PATH,
        query: { redirect: '/campaigns?q=a%20b&flag#top' },
      });
    });

    it('preserves query and hash together on a bare account root', () => {
      expect(
        membershipFailureRedirect(
          loc({
            path: '/999',
            params: { account_id: '999' },
            query: { tab: 'active' },
            hash: '#section',
          }),
          { isLoggedIn: true, memberships }
        )
      ).toEqual({
        path: ACCOUNT_PICKER_PATH,
        query: { redirect: '/dashboard?tab=active#section' },
      });
    });

    it('does not preserve /upgrade in the redirect query (standing is checkAuth)', () => {
      expect(
        membershipFailureRedirect(scopedLoc('/999/upgrade', '999'), {
          isLoggedIn: true,
          memberships,
        })
      ).toEqual({ path: ACCOUNT_PICKER_PATH });
    });
  });

  describe('pathHasEntityIdSegment (Linear T52)', () => {
    it('detects uuid and numeric entity segments', () => {
      expect(
        pathHasEntityIdSegment(
          '/campaigns/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
        )
      ).toBe(true);
      expect(pathHasEntityIdSegment('/contacts/42')).toBe(true);
      expect(pathHasEntityIdSegment('/campaigns/items/99')).toBe(true);
    });

    it('ignores listing and settings slug paths', () => {
      expect(pathHasEntityIdSegment('/campaigns')).toBe(false);
      expect(pathHasEntityIdSegment('/settings/billing')).toBe(false);
      expect(pathHasEntityIdSegment('/apps/class-reminders')).toBe(false);
      expect(pathHasEntityIdSegment('/')).toBe(false);
      expect(pathHasEntityIdSegment(null)).toBe(false);
    });
  });

  describe('isSafeInternalRedirect (Linear T52)', () => {
    it('accepts same-origin absolute paths (with query/hash)', () => {
      expect(isSafeInternalRedirect('/dashboard')).toBe(true);
      expect(isSafeInternalRedirect('/contacts?tab=active#section')).toBe(true);
      expect(isSafeInternalRedirect('/a/b/c')).toBe(true);
    });

    it('rejects protocol-relative and backslash-bearing values (open redirect)', () => {
      expect(isSafeInternalRedirect('//evil.com')).toBe(false);
      expect(isSafeInternalRedirect('/\\evil.com')).toBe(false);
      expect(isSafeInternalRedirect('/\\/evil.com')).toBe(false);
      expect(isSafeInternalRedirect('/foo\\bar')).toBe(false);
    });

    it('rejects non-paths, bare slash, and non-strings', () => {
      expect(isSafeInternalRedirect('/')).toBe(false);
      expect(isSafeInternalRedirect('dashboard')).toBe(false);
      expect(isSafeInternalRedirect('https://evil.com')).toBe(false);
      expect(isSafeInternalRedirect('')).toBe(false);
      expect(isSafeInternalRedirect(null)).toBe(false);
      expect(isSafeInternalRedirect(undefined)).toBe(false);
      expect(isSafeInternalRedirect(['/dashboard'])).toBe(false);
    });
  });

  describe('accountPickerTarget (Linear T52)', () => {
    it('lands on the prior deep path under the chosen account when valid', () => {
      expect(accountPickerTarget('321', '/campaigns', () => true)).toBe(
        '/321/campaigns'
      );
    });

    it('strips any account prefix from the redirect before re-prefixing', () => {
      expect(accountPickerTarget('321', '/999/campaigns', () => true)).toBe(
        '/321/campaigns'
      );
    });

    it('falls back to the dashboard when there is no redirect', () => {
      expect(accountPickerTarget('321', null)).toBe('/321/dashboard');
      expect(accountPickerTarget('321', '/')).toBe('/321/dashboard');
      expect(accountPickerTarget('321', '')).toBe('/321/dashboard');
    });

    it('falls back to the dashboard when the deep path no longer resolves', () => {
      expect(accountPickerTarget('321', '/removed', () => false)).toBe(
        '/321/dashboard'
      );
    });

    it('defaults to using the redirect when no validator is provided', () => {
      expect(accountPickerTarget('321', '/campaigns')).toBe('/321/campaigns');
    });

    it('carries query and hash through to the prefixed target', () => {
      expect(
        accountPickerTarget(
          '321',
          '/contacts?tab=active&page=2#section',
          () => true
        )
      ).toBe('/321/contacts?tab=active&page=2#section');
    });

    it('falls back to dashboard for /upgrade (non-preservable, matches AccountSwitch)', () => {
      expect(accountPickerTarget('321', '/upgrade', () => true)).toBe(
        '/321/dashboard'
      );
      expect(accountPickerTarget('321', '/999/upgrade', () => true)).toBe(
        '/321/dashboard'
      );
      expect(accountPickerTarget('321', '/upgrade?plan=pro', () => true)).toBe(
        '/321/dashboard'
      );
    });
  });

  describe('isAccountAgnosticPath', () => {
    it('treats auth / onboarding / infra paths as agnostic', () => {
      expect(isAccountAgnosticPath('/login')).toBe(true);
      expect(isAccountAgnosticPath('/signup')).toBe(true);
      expect(isAccountAgnosticPath('/signup/pike13')).toBe(true);
      expect(isAccountAgnosticPath('/callback')).toBe(true);
      expect(isAccountAgnosticPath('/bridge-callback')).toBe(true);
      expect(isAccountAgnosticPath('/logout')).toBe(true);
      expect(isAccountAgnosticPath('/reset-password/abc')).toBe(true);
      expect(isAccountAgnosticPath('/confirm/email/uuid')).toBe(true);
      expect(isAccountAgnosticPath('/select-account')).toBe(true);
      expect(isAccountAgnosticPath('/health')).toBe(true);
    });

    it('treats the bare root and non-absolute strings as agnostic', () => {
      expect(isAccountAgnosticPath('/')).toBe(true);
      expect(isAccountAgnosticPath('relative')).toBe(true);
      expect(isAccountAgnosticPath(undefined)).toBe(true);
    });

    it('treats product / settings paths as account-scoped', () => {
      expect(isAccountAgnosticPath('/dashboard')).toBe(false);
      expect(isAccountAgnosticPath('/campaigns/123')).toBe(false);
      expect(isAccountAgnosticPath('/settings/billing')).toBe(false);
      expect(isAccountAgnosticPath('/apps/landing-pages')).toBe(false);
    });

    it('ignores query strings and hashes when classifying', () => {
      expect(isAccountAgnosticPath('/apps/forms/1?tab=create')).toBe(false);
      expect(isAccountAgnosticPath('/login?next=/dashboard')).toBe(true);
    });
  });

  describe('accountScopedPath', () => {
    it('prefixes flat account-scoped paths with the account id', () => {
      expect(accountScopedPath('/dashboard', 42)).toBe('/42/dashboard');
      expect(accountScopedPath('/settings/billing', '7')).toBe(
        '/7/settings/billing'
      );
    });

    it('preserves query strings and hashes after the prefix', () => {
      expect(accountScopedPath('/apps/forms/1?tab=create', 42)).toBe(
        '/42/apps/forms/1?tab=create'
      );
      expect(accountScopedPath('/contacts#top', 42)).toBe('/42/contacts#top');
    });

    it('leaves agnostic paths flat', () => {
      expect(accountScopedPath('/login', 42)).toBe('/login');
      expect(accountScopedPath('/signup', 42)).toBe('/signup');
      expect(accountScopedPath('/', 42)).toBe('/');
    });

    it('does not double-prefix an already-prefixed path', () => {
      expect(accountScopedPath('/42/dashboard', 99)).toBe('/42/dashboard');
      expect(accountScopedPath('/42', 99)).toBe('/42');
    });

    it('is a no-op without a usable account id or path', () => {
      expect(accountScopedPath('/dashboard', null)).toBe('/dashboard');
      expect(accountScopedPath('/dashboard', undefined)).toBe('/dashboard');
      expect(accountScopedPath('/dashboard', '')).toBe('/dashboard');
      expect(accountScopedPath('relative', 42)).toBe('relative');
      expect(accountScopedPath(undefined, 42)).toBe(undefined);
    });
  });
});
