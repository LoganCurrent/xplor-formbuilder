import getters, {
  resolveContextAccount,
  resolveContextAccountVendorData,
} from '@/store/getters';

const sessionAccount = {
  id: 7,
  uuid: 'session-uuid',
  franchise: true,
};

const routeAccount = {
  id: 321,
  uuid: 'route-uuid',
  franchise: false,
};

const sessionVendorData = {
  is_uia_vendor: false,
  cannonical_uri_name: 'session.example.com',
  logo_link: '/session-logo.svg',
  brand_name: 'Session Brand',
  intercom_link: 'session-intercom',
  vendor: 'marianatek',
  vendor_display_name: 'Mariana Tek',
};

const routeVendorData = {
  is_uia_vendor: true,
  cannonical_uri_name: 'route.example.com',
  logo_link: '/route-logo.svg',
  brand_name: 'Route Brand',
  intercom_link: 'route-intercom',
  vendor: 'mindbody',
  vendor_display_name: 'Mindbody',
};

const baseState = (overrides = {}) => ({
  user: {
    id: 1,
    current_account: sessionAccount,
    current_account_vendor_data: sessionVendorData,
  },
  featureFlags: { multiAccountEnabled: false },
  routeAccountId: null,
  routeAccountUser: null,
  ...overrides,
});

// Flag on, URL account differs from the session account, and the cached
// routeAccountUser matches the route id (the shared guard passes).
const routeMatchedState = (overrides = {}) =>
  baseState({
    featureFlags: { multiAccountEnabled: true },
    routeAccountId: '321',
    routeAccountUser: {
      current_account: routeAccount,
      current_account_vendor_data: routeVendorData,
    },
    ...overrides,
  });

describe('store/getters.js URL-aware account selectors (BTQ2-145 / T79)', () => {
  describe('resolveContextAccount', () => {
    it('returns the session account when the flag is off', () => {
      const state = routeMatchedState({
        featureFlags: { multiAccountEnabled: false },
      });
      expect(resolveContextAccount(state)).toBe(sessionAccount);
    });

    it('returns the session account when the route account is the session account', () => {
      const state = routeMatchedState({
        routeAccountId: '7',
        routeAccountUser: {
          current_account: { ...sessionAccount },
          current_account_vendor_data: routeVendorData,
        },
      });
      expect(resolveContextAccount(state)).toBe(sessionAccount);
    });

    it('returns the route account when the URL account differs and the cache matches', () => {
      expect(resolveContextAccount(routeMatchedState())).toBe(routeAccount);
    });

    it('returns the session account when there is no cached routeAccountUser', () => {
      const state = routeMatchedState({ routeAccountUser: null });
      expect(resolveContextAccount(state)).toBe(sessionAccount);
    });

    it('returns the session account when the cached routeAccountUser does not match the route id', () => {
      const state = routeMatchedState({
        routeAccountUser: {
          current_account: { id: 999, uuid: 'other-uuid' },
          current_account_vendor_data: routeVendorData,
        },
      });
      expect(resolveContextAccount(state)).toBe(sessionAccount);
    });

    it.each([null, ''])(
      'returns the session account when routeAccountId is %s',
      (routeAccountId) => {
        const state = routeMatchedState({ routeAccountId });
        expect(resolveContextAccount(state)).toBe(sessionAccount);
      }
    );

    it('returns null when no account is known at all', () => {
      expect(resolveContextAccount({ user: {}, featureFlags: {} })).toBeNull();
    });
  });

  describe('contextAccount getter', () => {
    it('returns the session account when the flag is off', () => {
      const state = routeMatchedState({
        featureFlags: { multiAccountEnabled: false },
      });
      expect(getters.contextAccount(state)).toBe(sessionAccount);
    });

    it('returns the route account when the URL account differs and the cache matches', () => {
      expect(getters.contextAccount(routeMatchedState())).toBe(routeAccount);
    });

    it('returns the session account when the cache is missing or mismatched', () => {
      expect(
        getters.contextAccount(routeMatchedState({ routeAccountUser: null }))
      ).toBe(sessionAccount);
    });
  });

  describe('contextUser getter', () => {
    it('returns the session user when the flag is off', () => {
      const state = routeMatchedState({
        featureFlags: { multiAccountEnabled: false },
      });
      expect(getters.contextUser(state)).toBe(state.user);
    });

    it('returns the route user payload when the URL account differs and the cache matches', () => {
      const state = routeMatchedState();
      expect(getters.contextUser(state)).toBe(state.routeAccountUser);
    });

    it('returns the session user when the cache is missing or mismatched', () => {
      const missing = routeMatchedState({ routeAccountUser: null });
      expect(getters.contextUser(missing)).toBe(missing.user);

      const mismatched = routeMatchedState({
        routeAccountUser: { current_account: { id: 999 } },
      });
      expect(getters.contextUser(mismatched)).toBe(mismatched.user);
    });
  });

  describe('resolveContextAccountVendorData', () => {
    it('returns the session vendor data when the flag is off', () => {
      const state = routeMatchedState({
        featureFlags: { multiAccountEnabled: false },
      });
      expect(resolveContextAccountVendorData(state)).toBe(sessionVendorData);
    });

    it('returns the session vendor data when the route account is the session account', () => {
      const state = routeMatchedState({
        routeAccountId: '7',
        routeAccountUser: {
          current_account: { ...sessionAccount },
          current_account_vendor_data: routeVendorData,
        },
      });
      expect(resolveContextAccountVendorData(state)).toBe(sessionVendorData);
    });

    it('returns the route vendor data when the URL account differs and the cache matches', () => {
      expect(resolveContextAccountVendorData(routeMatchedState())).toBe(
        routeVendorData
      );
    });

    it('returns null when the cached route user has no vendor data', () => {
      const state = routeMatchedState({
        routeAccountUser: { current_account: routeAccount },
      });
      expect(resolveContextAccountVendorData(state)).toBeNull();
    });

    it('returns null when the cached route user vendor data is null', () => {
      const state = routeMatchedState({
        routeAccountUser: {
          current_account: routeAccount,
          current_account_vendor_data: null,
        },
      });
      expect(resolveContextAccountVendorData(state)).toBeNull();
    });

    it('returns the session vendor data when the cache is missing or mismatched', () => {
      expect(
        resolveContextAccountVendorData(
          routeMatchedState({ routeAccountUser: null })
        )
      ).toBe(sessionVendorData);

      const mismatched = routeMatchedState({
        routeAccountUser: {
          current_account: { id: 999 },
          current_account_vendor_data: routeVendorData,
        },
      });
      expect(resolveContextAccountVendorData(mismatched)).toBe(
        sessionVendorData
      );
    });

    it('returns null when neither the route user nor the session has vendor data', () => {
      const state = routeMatchedState({
        user: { id: 1, current_account: sessionAccount },
        routeAccountUser: { current_account: routeAccount },
      });
      expect(resolveContextAccountVendorData(state)).toBeNull();
    });
  });

  describe('accountContextUuid getter', () => {
    it('returns the session account uuid when the flag is off', () => {
      const state = routeMatchedState({
        featureFlags: { multiAccountEnabled: false },
      });
      expect(getters.accountContextUuid(state)).toBe('session-uuid');
    });

    it('returns the session account uuid when the route account is the session account', () => {
      const state = routeMatchedState({
        routeAccountId: '7',
        routeAccountUser: {
          current_account: { ...sessionAccount, uuid: 'route-uuid' },
        },
      });
      expect(getters.accountContextUuid(state)).toBe('session-uuid');
    });

    it('returns the route account uuid when the URL account differs and the cache matches', () => {
      expect(getters.accountContextUuid(routeMatchedState())).toBe(
        'route-uuid'
      );
    });

    it('returns the session account uuid when the cache is missing or mismatched', () => {
      expect(
        getters.accountContextUuid(
          routeMatchedState({ routeAccountUser: null })
        )
      ).toBe('session-uuid');

      const mismatched = routeMatchedState({
        routeAccountUser: { current_account: { id: 999, uuid: 'other-uuid' } },
      });
      expect(getters.accountContextUuid(mismatched)).toBe('session-uuid');
    });

    it('returns null when no account context is known', () => {
      expect(
        getters.accountContextUuid({ user: {}, featureFlags: {} })
      ).toBeNull();
    });
  });
});

describe('store/getters.js current_account-backed identity getters (BTQ2-146 / T80)', () => {
  const identitySessionAccount = {
    id: 7,
    uuid: 'session-uuid',
    franchise: true,
    is_child: true,
    active_vendors: ['marianatek'],
    timezone: 'America/New_York',
    is_developer_account: true,
    metadata: JSON.stringify({
      subdomain: 'session-sub',
      add_on_configuration: { enable_utm_form_fields: true },
    }),
  };

  const identityRouteAccount = {
    id: 321,
    uuid: 'route-uuid',
    franchise: false,
    is_child: false,
    active_vendors: ['mindbody'],
    timezone: 'America/Los_Angeles',
    is_developer_account: false,
    metadata: JSON.stringify({
      subdomain: 'route-sub',
      add_on_configuration: { enable_utm_form_fields: false },
    }),
  };

  // Flag off: getters must keep reading the session account.
  const sessionScopedState = (overrides = {}) =>
    baseState({
      user: {
        id: 1,
        current_account: identitySessionAccount,
        current_account_vendor_data: sessionVendorData,
      },
      ...overrides,
    });

  // Flag on with a cached route profile matching the URL account: getters
  // must read the route account instead of the session account.
  const routeScopedState = (routeAccountOverrides = {}, overrides = {}) => {
    const routeAcct = { ...identityRouteAccount, ...routeAccountOverrides };
    return sessionScopedState({
      featureFlags: { multiAccountEnabled: true },
      routeAccountId: String(routeAcct.id),
      routeAccountUser: {
        current_account: routeAcct,
        current_account_vendor_data: routeVendorData,
      },
      ...overrides,
    });
  };

  describe('currentAccount', () => {
    it('returns the session account when the flag is off', () => {
      expect(getters.currentAccount(sessionScopedState())).toBe(
        identitySessionAccount
      );
    });

    it('returns the route account when the URL account differs and the cache matches', () => {
      const state = routeScopedState();
      expect(getters.currentAccount(state)).toBe(
        state.routeAccountUser.current_account
      );
    });
  });

  describe('isSingleLocationBusiness', () => {
    it('reads franchise/is_child from the session account when the flag is off', () => {
      expect(getters.isSingleLocationBusiness(sessionScopedState())).toBe(
        false
      );
    });

    it('reads franchise/is_child from the route account when the URL account differs', () => {
      expect(getters.isSingleLocationBusiness(routeScopedState())).toBe(true);
    });
  });

  describe('currentUserActiveVendor', () => {
    it('reads active_vendors[0] from the session account when the flag is off', () => {
      expect(getters.currentUserActiveVendor(sessionScopedState())).toBe(
        'marianatek'
      );
    });

    it('reads active_vendors[0] from the route account when the URL account differs', () => {
      expect(getters.currentUserActiveVendor(routeScopedState())).toBe(
        'mindbody'
      );
    });

    it('returns null when the route account has no known vendor', () => {
      expect(
        getters.currentUserActiveVendor(
          routeScopedState({ active_vendors: ['unknown-vendor'] })
        )
      ).toBeNull();
    });
  });

  describe('isMT', () => {
    it('is true for the session account when the flag is off', () => {
      expect(getters.isMT(sessionScopedState())).toBe(true);
    });

    it('follows the route account vendor when the URL account differs', () => {
      expect(getters.isMT(routeScopedState())).toBe(false);
      expect(
        getters.isMT(routeScopedState({ active_vendors: ['marianatek'] }))
      ).toBe(true);
    });
  });

  describe('isPike13', () => {
    it('reads the session account vendor when the flag is off', () => {
      expect(getters.isPike13(sessionScopedState())).toBe(false);
    });

    it('follows the route account vendor when the URL account differs', () => {
      expect(getters.isPike13(routeScopedState())).toBe(false);
      expect(
        getters.isPike13(routeScopedState({ active_vendors: ['pike13'] }))
      ).toBe(true);
    });
  });

  describe('isMBO', () => {
    it('reads the session account vendor when the flag is off', () => {
      expect(getters.isMBO(sessionScopedState())).toBe(false);
    });

    it('follows the route account vendor when the URL account differs', () => {
      expect(getters.isMBO(routeScopedState())).toBe(true);
    });
  });

  describe('vendor', () => {
    it('reads the session account vendor when the flag is off', () => {
      expect(getters.vendor(sessionScopedState())).toBe('marianatek');
    });

    it('follows the route account vendor when the URL account differs', () => {
      expect(getters.vendor(routeScopedState())).toBe('mindbody');
    });

    it('keeps the brandbot default when the route account has no vendor', () => {
      expect(getters.vendor(routeScopedState({ active_vendors: [] }))).toBe(
        'brandbot'
      );
    });
  });

  describe('currentTimezone', () => {
    it('reads the session account timezone when the flag is off', () => {
      expect(getters.currentTimezone(sessionScopedState())).toBe(
        'America/New_York'
      );
    });

    it('reads the route account timezone when the URL account differs', () => {
      expect(getters.currentTimezone(routeScopedState())).toBe(
        'America/Los_Angeles'
      );
    });

    it('keeps the null default when the route account has no timezone', () => {
      expect(
        getters.currentTimezone(routeScopedState({ timezone: undefined }))
      ).toBeNull();
    });
  });

  describe('isDevAccount', () => {
    it('reads the session account flag when the flag is off', () => {
      expect(getters.isDevAccount(sessionScopedState())).toBe(true);
    });

    it('reads the route account flag when the URL account differs', () => {
      expect(getters.isDevAccount(routeScopedState())).toBe(false);
      expect(
        getters.isDevAccount(routeScopedState({ is_developer_account: true }))
      ).toBe(true);
    });
  });

  describe('currentAccountSubdomain', () => {
    it('parses the session account metadata when the flag is off', () => {
      expect(getters.currentAccountSubdomain(sessionScopedState())).toBe(
        'session-sub'
      );
    });

    it('parses the route account metadata when the URL account differs', () => {
      expect(getters.currentAccountSubdomain(routeScopedState())).toBe(
        'route-sub'
      );
    });
  });

  describe('isUIAVendor', () => {
    it('reads session vendor data when the flag is off', () => {
      expect(getters.isUIAVendor(sessionScopedState())).toBe(false);
      expect(
        getters.isUIAVendor(
          sessionScopedState({
            user: {
              id: 1,
              current_account: identitySessionAccount,
              current_account_vendor_data: {
                ...sessionVendorData,
                is_uia_vendor: true,
              },
            },
          })
        )
      ).toBe(true);
    });

    it('reads route vendor data when the URL account differs', () => {
      // Session is UIA; route is not — must follow the route account.
      const state = routeScopedState(
        {},
        {
          user: {
            id: 1,
            current_account: identitySessionAccount,
            current_account_vendor_data: {
              ...sessionVendorData,
              is_uia_vendor: true,
            },
          },
          routeAccountUser: {
            current_account: identityRouteAccount,
            current_account_vendor_data: {
              ...routeVendorData,
              is_uia_vendor: false,
            },
          },
        }
      );
      expect(getters.isUIAVendor(state)).toBe(false);

      // Session is not UIA; route is — must follow the route account.
      const routeUiaState = routeScopedState(
        {},
        {
          routeAccountUser: {
            current_account: identityRouteAccount,
            current_account_vendor_data: {
              ...routeVendorData,
              is_uia_vendor: true,
            },
          },
        }
      );
      expect(getters.isUIAVendor(routeUiaState)).toBe(true);
    });

    it('returns false when the route profile has no vendor data', () => {
      const state = routeScopedState(
        {},
        {
          user: {
            id: 1,
            current_account: identitySessionAccount,
            current_account_vendor_data: {
              ...sessionVendorData,
              is_uia_vendor: true,
            },
          },
          routeAccountUser: { current_account: identityRouteAccount },
        }
      );
      expect(getters.isUIAVendor(state)).toBe(false);
    });
  });

  describe('showBilling', () => {
    it('reads the session account vendors when the flag is off', () => {
      expect(
        getters.showBilling(sessionScopedState(), { isUIAVendor: true })
      ).toBe(false);
      expect(
        getters.showBilling(
          sessionScopedState({
            user: {
              id: 1,
              current_account: {
                ...identitySessionAccount,
                active_vendors: ['zingfit'],
              },
            },
          }),
          { isUIAVendor: true }
        )
      ).toBe(true);
    });

    it('reads the route account vendors when the URL account differs', () => {
      expect(
        getters.showBilling(
          routeScopedState(
            { active_vendors: [] },
            {
              user: {
                id: 1,
                current_account: {
                  ...identitySessionAccount,
                  active_vendors: ['zingfit'],
                },
              },
            }
          ),
          { isUIAVendor: true }
        )
      ).toBe(false);

      expect(
        getters.showBilling(
          routeScopedState({ active_vendors: ['zingfit-uia'] }),
          {
            isUIAVendor: true,
          }
        )
      ).toBe(true);
    });

    it('returns true regardless of account when the vendor is not a UIA vendor', () => {
      expect(
        getters.showBilling(routeScopedState(), { isUIAVendor: false })
      ).toBe(true);
    });

    it('gates on route is_uia_vendor together with route active_vendors', () => {
      // Session is non-UIA (would show billing); route is UIA without zingfit
      // (must hide billing). Both sides must come from the route account.
      const hideBillingState = routeScopedState(
        { active_vendors: ['mindbody'] },
        {
          user: {
            id: 1,
            current_account: {
              ...identitySessionAccount,
              active_vendors: ['zingfit'],
            },
            current_account_vendor_data: {
              ...sessionVendorData,
              is_uia_vendor: false,
            },
          },
          routeAccountUser: {
            current_account: {
              ...identityRouteAccount,
              active_vendors: ['mindbody'],
            },
            current_account_vendor_data: {
              ...routeVendorData,
              is_uia_vendor: true,
            },
          },
        }
      );
      expect(
        getters.showBilling(hideBillingState, {
          isUIAVendor: getters.isUIAVendor(hideBillingState),
        })
      ).toBe(false);

      // Session is UIA without zingfit (would hide billing); route is non-UIA
      // (must show billing).
      const showBillingState = routeScopedState(
        { active_vendors: ['mindbody'] },
        {
          user: {
            id: 1,
            current_account: {
              ...identitySessionAccount,
              active_vendors: ['marianatek'],
            },
            current_account_vendor_data: {
              ...sessionVendorData,
              is_uia_vendor: true,
            },
          },
          routeAccountUser: {
            current_account: {
              ...identityRouteAccount,
              active_vendors: ['mindbody'],
            },
            current_account_vendor_data: {
              ...routeVendorData,
              is_uia_vendor: false,
            },
          },
        }
      );
      expect(
        getters.showBilling(showBillingState, {
          isUIAVendor: getters.isUIAVendor(showBillingState),
        })
      ).toBe(true);
    });
  });

  describe('hqAdminPermission', () => {
    it('reads franchise from the session account when the flag is off', () => {
      expect(getters.hqAdminPermission(sessionScopedState())).toBe(true);
    });

    it('reads franchise from the route account when the URL account differs', () => {
      // Session account is a franchise but the route account is not.
      expect(getters.hqAdminPermission(routeScopedState())).toBeFalsy();

      // Route account is a franchise even though the session account is not.
      const state = routeScopedState(
        { franchise: true },
        {
          user: {
            id: 1,
            current_account: { ...identitySessionAccount, franchise: false },
          },
        }
      );
      expect(getters.hqAdminPermission(state)).toBe(true);
    });

    it('keeps is_hq_admin on the session user', () => {
      const state = routeScopedState(
        { franchise: false },
        {
          user: {
            id: 1,
            is_hq_admin: true,
            current_account: { ...identitySessionAccount, franchise: false },
          },
        }
      );
      expect(getters.hqAdminPermission(state)).toBe(true);
    });
  });

  describe('enableUtmFormFieldsStatus', () => {
    it('parses the session account metadata when the flag is off', () => {
      expect(getters.enableUtmFormFieldsStatus(sessionScopedState())).toBe(
        true
      );
    });

    it('parses the route account metadata when the URL account differs', () => {
      expect(getters.enableUtmFormFieldsStatus(routeScopedState())).toBe(false);
    });

    it('keeps the false default when the route account metadata has no add_on_configuration', () => {
      const state = routeScopedState({
        metadata: JSON.stringify({ subdomain: 'route-sub' }),
      });
      expect(getters.enableUtmFormFieldsStatus(state)).toBe(false);
    });
  });
});

describe('store/getters.js vendor-data-backed getters (BTQ2-147 / T81)', () => {
  let savedLocation;

  beforeAll(() => {
    savedLocation = window.location;
  });

  afterEach(() => {
    window.location = savedLocation;
  });

  const setLocationHost = (host) => {
    window.location = {
      assign: jest.fn(),
      hostname: host.split(':')[0],
      host,
      href: `https://${host}`,
      origin: `https://${host}`,
    };
  };

  // Guard passes, but the route account payload carries no vendor data:
  // getters fall back to their defaults, not to the session vendor data.
  const routeWithoutVendorDataState = () =>
    routeMatchedState({
      routeAccountUser: { current_account: routeAccount },
    });

  const flagOffState = () =>
    routeMatchedState({
      featureFlags: { multiAccountEnabled: false },
    });

  describe('isUIAVendor', () => {
    it('reads the session vendor data when the flag is off', () => {
      expect(getters.isUIAVendor(flagOffState())).toBe(false);

      const uiaSession = routeMatchedState({
        featureFlags: { multiAccountEnabled: false },
        user: {
          id: 1,
          current_account: sessionAccount,
          current_account_vendor_data: { is_uia_vendor: true },
        },
      });
      expect(getters.isUIAVendor(uiaSession)).toBe(true);
    });

    it('follows the route account vendor data when the URL account differs', () => {
      expect(getters.isUIAVendor(routeMatchedState())).toBe(true);
    });

    it('returns false when the route payload has no vendor data', () => {
      expect(getters.isUIAVendor(routeWithoutVendorDataState())).toBe(false);
    });
  });

  describe('brandHost', () => {
    it('keeps the environment checks for dev and uat hosts', () => {
      expect(getters.brandHost(routeMatchedState({ isDev: true }))).toBeNull();

      setLocationHost('app.uat.brandbot.cloud');
      expect(getters.brandHost(routeMatchedState())).toBeNull();

      setLocationHost('app.uat-staging.brandbot.cloud');
      expect(getters.brandHost(routeMatchedState())).toBeNull();
    });

    it('returns the route account canonical uri name when the URL account differs', () => {
      // jsdom default host (localhost) is production-like.
      expect(getters.brandHost(routeMatchedState())).toBe('route.example.com');
    });

    it('returns the session canonical uri name when the flag is off', () => {
      expect(getters.brandHost(flagOffState())).toBe('session.example.com');
    });

    it('returns null when the route payload has no vendor data', () => {
      expect(getters.brandHost(routeWithoutVendorDataState())).toBeNull();
    });
  });

  describe('brandLogo, brandName, and brandIntercomId', () => {
    it('follow the route account vendor data when the URL account differs', () => {
      const state = routeMatchedState();
      expect(getters.brandLogo(state)).toBe('/route-logo.svg');
      expect(getters.brandName(state)).toBe('Route Brand');
      expect(getters.brandIntercomId(state)).toBe('route-intercom');
    });

    it('read the session vendor data when the flag is off', () => {
      const state = flagOffState();
      expect(getters.brandLogo(state)).toBe('/session-logo.svg');
      expect(getters.brandName(state)).toBe('Session Brand');
      expect(getters.brandIntercomId(state)).toBe('session-intercom');
    });

    it('fall back to defaults when the route payload has no vendor data', () => {
      const state = routeWithoutVendorDataState();
      expect(getters.brandLogo(state)).toBe('/static/xplor-logo.svg');
      expect(getters.brandName(state)).toBe('BrandBot');
      expect(getters.brandIntercomId(state)).toBeNull();
    });
  });

  describe('activeVendor and activeVendorDisplayName', () => {
    it('follow the route account vendor data when the URL account differs', () => {
      const state = routeMatchedState();
      expect(getters.activeVendor(state)).toBe('mindbody');
      expect(getters.activeVendorDisplayName(state)).toBe('Mindbody');
    });

    it('read the session vendor data when the flag is off', () => {
      const state = flagOffState();
      expect(getters.activeVendor(state)).toBe('marianatek');
      expect(getters.activeVendorDisplayName(state)).toBe('Mariana Tek');
    });

    it('return undefined when the route payload has no vendor data', () => {
      const state = routeWithoutVendorDataState();
      expect(getters.activeVendor(state)).toBeUndefined();
      expect(getters.activeVendorDisplayName(state)).toBeUndefined();
    });
  });

  describe('liveStreamManagerEnabled', () => {
    const stateWithVendors = (sessionVendor, routeVendor) =>
      routeMatchedState({
        user: {
          id: 1,
          current_account: sessionAccount,
          current_account_vendor_data: { vendor: sessionVendor },
        },
        routeAccountUser: {
          current_account: routeAccount,
          current_account_vendor_data: { vendor: routeVendor },
        },
      });

    it('follows the route account vendor when the URL account differs', () => {
      const state = stateWithVendors('brandbot', 'pike13');
      expect(getters.liveStreamManagerEnabled(state)).toBe(true);
    });

    it('stays disabled for the route account vendor even when the session vendor allows it', () => {
      const state = stateWithVendors('pike13', 'brandbot');
      expect(getters.liveStreamManagerEnabled(state)).toBe(false);
    });

    it('reads the session vendor when the flag is off', () => {
      expect(getters.liveStreamManagerEnabled(flagOffState())).toBe(true);
    });

    it('returns false when the route payload has no vendor data', () => {
      expect(
        getters.liveStreamManagerEnabled(routeWithoutVendorDataState())
      ).toBe(false);
    });
  });

  describe('showBilling', () => {
    // showBilling pairs isUIAVendor (vendor data) with active_vendors (account).
    // Both must follow the same URL-aware context account.
    const showBillingFor = (state) =>
      getters.showBilling(state, {
        isUIAVendor: getters.isUIAVendor(state),
      });

    const stateWithZingfitMismatch = ({
      sessionVendors,
      routeVendors,
      routeIsUia = true,
      sessionIsUia = false,
    }) =>
      routeMatchedState({
        user: {
          id: 1,
          current_account: {
            ...sessionAccount,
            active_vendors: sessionVendors,
          },
          current_account_vendor_data: {
            ...sessionVendorData,
            is_uia_vendor: sessionIsUia,
          },
        },
        routeAccountUser: {
          current_account: {
            ...routeAccount,
            active_vendors: routeVendors,
          },
          current_account_vendor_data: {
            ...routeVendorData,
            is_uia_vendor: routeIsUia,
          },
        },
      });

    it('is true for non-UIA vendors', () => {
      expect(showBillingFor(flagOffState())).toBe(true);
    });

    it('is false for UIA vendors without zingfit on the session account', () => {
      const state = baseState({
        user: {
          id: 1,
          current_account: {
            ...sessionAccount,
            active_vendors: ['mindbody'],
          },
          current_account_vendor_data: { is_uia_vendor: true },
        },
      });
      expect(showBillingFor(state)).toBe(false);
    });

    it.each(['zingfit', 'zingfit-uia'])(
      'is true for UIA vendors when session active_vendors includes %s (flag off)',
      (vendor) => {
        const state = baseState({
          user: {
            id: 1,
            current_account: {
              ...sessionAccount,
              active_vendors: [vendor],
            },
            current_account_vendor_data: { is_uia_vendor: true },
          },
        });
        expect(showBillingFor(state)).toBe(true);
      }
    );

    it('uses the route account zingfit exception when the URL account differs', () => {
      // Session is non-zingfit UIA; route is zingfit UIA → billing should show.
      const state = stateWithZingfitMismatch({
        sessionVendors: ['mindbody'],
        routeVendors: ['zingfit'],
        sessionIsUia: true,
        routeIsUia: true,
      });
      expect(showBillingFor(state)).toBe(true);
    });

    it('does not use the session zingfit exception when the route account is non-zingfit UIA', () => {
      // Session has zingfit; route is UIA without zingfit → billing should hide.
      const state = stateWithZingfitMismatch({
        sessionVendors: ['zingfit'],
        routeVendors: ['mindbody'],
        sessionIsUia: true,
        routeIsUia: true,
      });
      expect(showBillingFor(state)).toBe(false);
    });

    it('is true when the route account is non-UIA even if the session is UIA', () => {
      const state = stateWithZingfitMismatch({
        sessionVendors: ['mindbody'],
        routeVendors: ['mindbody'],
        sessionIsUia: true,
        routeIsUia: false,
      });
      expect(showBillingFor(state)).toBe(true);
    });
  });
});
