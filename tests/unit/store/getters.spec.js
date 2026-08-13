import getters from '@/store/getters';

const baseUser = (overrides = {}) => ({
  id: 1,
  confirmed: true,
  onboarded: true,
  is_super: false,
  is_hq_admin: false,
  current_account: {
    franchise: false,
    is_child: false,
    active_vendors: ['marianatek'],
    timezone: 'America/New_York',
    metadata: JSON.stringify({ subdomain: 'acme' }),
    ...(overrides.current_account || {}),
  },
  current_account_vendor_data: {
    is_uia_vendor: false,
    cannonical_uri_name: 'connect.example.com',
    logo_link: '/custom-logo.svg',
    brand_name: 'Custom Brand',
    intercom_link: 'intercom-123',
    vendor: 'marianatek',
    vendor_display_name: 'Mariana Tek',
    ...(overrides.current_account_vendor_data || {}),
  },
  ...overrides,
});

const baseState = (overrides = {}) => ({
  user: baseUser(overrides.user),
  anonymous: false,
  isLoggedIn: true,
  loading: true,
  access_token: 'token-abc',
  isDev: false,
  featureFlagSettings: { hqDataMapping: true, SkippedCampaignStat: false },
  featureFlags: { automationsDropdownMenu: false },
  conditionsForms: [{ id: 'form' }],
  conditionsWaiver: [{ id: 'waiver' }],
  userPreferences: { theme: 'light' },
  ...overrides,
});

describe('store/getters.js', () => {
  describe('account and vendor identity', () => {
    it('isHQ returns franchise flag or false when missing', () => {
      expect(getters.isHQ(baseState())).toBe(false);
      expect(
        getters.isHQ(
          baseState({
            user: baseUser({ current_account: { franchise: true } }),
          })
        )
      ).toBe(true);
      expect(getters.isHQ({ user: {} })).toBe(false);
    });

    it('isHQ follows path-scoped routeAccountUser when URL account differs', () => {
      expect(
        getters.isHQ(
          baseState({
            user: baseUser({
              current_account: { id: 7, franchise: true },
            }),
            routeAccountId: '321',
            featureFlags: { multiAccountEnabled: true },
            routeAccountUser: {
              current_account: { id: 321, franchise: false },
            },
          })
        )
      ).toBe(false);
    });

    it('isSingleLocationBusiness is true only for non-franchise non-child accounts', () => {
      expect(getters.isSingleLocationBusiness(baseState())).toBe(true);
      expect(
        getters.isSingleLocationBusiness(
          baseState({
            user: baseUser({ current_account: { franchise: true } }),
          })
        )
      ).toBe(false);
      expect(
        getters.isSingleLocationBusiness(
          baseState({ user: baseUser({ current_account: { is_child: true } }) })
        )
      ).toBe(false);
    });

    it.each([
      ['marianatek', 'marianatek'],
      ['mindbody', 'mindbody'],
      ['pike13', 'pike13'],
      ['membr', 'membr'],
      ['field_services_sandbox', 'field_services_sandbox'],
      ['fieldedge', 'fieldedge'],
      ['unknown', null],
    ])('currentUserActiveVendor maps %s to %s', (activeVendor, expected) => {
      const state = baseState({
        user: baseUser({ current_account: { active_vendors: [activeVendor] } }),
      });
      expect(getters.currentUserActiveVendor(state)).toBe(expected);
    });

    it.each([
      ['isMT', 'marianatek', true],
      ['isMT', 'mindbody', false],
      ['isPike13', 'pike13', true],
      ['isPike13', 'marianatek', false],
      ['isMBO', 'mindbody', true],
      ['isMBO', 'marianatek', false],
    ])('%s returns %s for active vendor %s', (getterName, vendor, expected) => {
      const state = baseState({
        user: baseUser({ current_account: { active_vendors: [vendor] } }),
      });
      expect(getters[getterName](state)).toBe(expected);
    });

    it('vendor falls back to brandbot when active vendor is missing', () => {
      expect(getters.vendor(baseState())).toBe('marianatek');
      expect(
        getters.vendor(
          baseState({
            user: baseUser({ current_account: { active_vendors: [] } }),
          })
        )
      ).toBe('brandbot');
    });

    it('currentTimezone returns timezone or null', () => {
      expect(getters.currentTimezone(baseState())).toBe('America/New_York');
      expect(getters.currentTimezone({ user: {} })).toBeNull();
    });

    it('currentAccount returns the current account', () => {
      const state = baseState();
      expect(getters.currentAccount(state)).toBe(state.user.current_account);
    });

    it('currentAccountSubdomain parses metadata subdomain', () => {
      expect(getters.currentAccountSubdomain(baseState())).toBe('acme');
    });
  });

  describe('auth and user status', () => {
    it('isLoggedIn requires a non-anonymous logged-in session', () => {
      expect(getters.isLoggedIn(baseState())).toBe(true);
      expect(getters.isLoggedIn(baseState({ anonymous: true }))).toBe(false);
      expect(getters.isLoggedIn(baseState({ isLoggedIn: false }))).toBe(false);
    });

    it('isConfirmed, isOnboarded, isLoading, and token read state fields', () => {
      const state = baseState();
      expect(getters.isConfirmed(state)).toBe(true);
      expect(getters.isOnboarded(state)).toBe(true);
      expect(getters.isLoading(state)).toBe(true);
      expect(getters.token(state)).toBe('token-abc');
    });

    it('isStaff and isBrandBotAdmin reflect is_super', () => {
      expect(getters.isStaff(baseState())).toBe(false);
      expect(getters.isBrandBotAdmin(baseState())).toBe(false);
      expect(
        getters.isBrandBotAdmin(
          baseState({ user: baseUser({ is_super: true }) })
        )
      ).toBe(true);
    });

    it('isCampaignSuperUser is true only for allowlisted user ids', () => {
      expect(
        getters.isCampaignSuperUser(baseState({ user: baseUser({ id: 2414 }) }))
      ).toBe(true);
      expect(getters.isCampaignSuperUser(baseState())).toBe(false);
    });

    it('isUIAVendor and isDevAccount read account flags', () => {
      expect(getters.isUIAVendor(baseState())).toBe(false);
      expect(getters.isDevAccount(baseState())).toBe(false);
      expect(
        getters.isUIAVendor(
          baseState({
            user: baseUser({
              current_account_vendor_data: { is_uia_vendor: true },
            }),
          })
        )
      ).toBe(true);
      expect(
        getters.isDevAccount(
          baseState({
            user: baseUser({ current_account: { is_developer_account: true } }),
          })
        )
      ).toBe(true);
    });

    it('hqAdminPermission is true for franchise or hq admin users', () => {
      expect(getters.hqAdminPermission(baseState())).toBe(false);
      expect(
        getters.hqAdminPermission(
          baseState({ user: baseUser({ is_hq_admin: true }) })
        )
      ).toBe(true);
      expect(
        getters.hqAdminPermission(
          baseState({
            user: baseUser({ current_account: { franchise: true } }),
          })
        )
      ).toBe(true);
    });
  });

  describe('rebrand getters', () => {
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

    it('toCanonicalUrl always returns null', () => {
      expect(getters.toCanonicalUrl()).toBeNull();
    });

    it('brandHost returns null in dev and uat hosts', () => {
      expect(getters.brandHost(baseState({ isDev: true }))).toBeNull();

      setLocationHost('app.uat.brandbot.cloud');
      expect(getters.brandHost(baseState())).toBeNull();

      setLocationHost('app.uat-staging.brandbot.cloud');
      expect(getters.brandHost(baseState())).toBeNull();
    });

    it('brandHost returns canonical uri name in production-like hosts', () => {
      setLocationHost('app.brandbot.cloud');
      expect(getters.brandHost(baseState())).toBe('connect.example.com');
      expect(getters.brandHost({ user: {} })).toBeNull();
    });

    it('brandLogo, brandName, and brandIntercomId use vendor data with defaults', () => {
      const state = baseState();
      expect(getters.brandLogo(state)).toBe('/custom-logo.svg');
      expect(getters.brandName(state)).toBe('Custom Brand');
      expect(getters.brandIntercomId(state)).toBe('intercom-123');

      expect(getters.brandLogo({ user: {} })).toBe('/static/xplor-logo.svg');
      expect(getters.brandName({ user: {} })).toBe('BrandBot');
      expect(getters.brandIntercomId({ user: {} })).toBeNull();
    });

    it('activeVendor getters expose vendor metadata', () => {
      const state = baseState();
      expect(getters.activeVendor(state)).toBe('marianatek');
      expect(getters.activeVendorDisplayName(state)).toBe('Mariana Tek');
    });
  });

  describe('feature flags and billing', () => {
    it('featureFlagHQMapping and featureFlagSkippedCampaignStat read settings', () => {
      const state = baseState();
      expect(getters.featureFlagHQMapping(state)).toBe(true);
      expect(getters.featureFlagSkippedCampaignStat(state)).toBe(false);
    });

    it('featureFlags returns the feature flag object', () => {
      const state = baseState();
      expect(getters.featureFlags(state)).toBe(state.featureFlags);
    });

    it.each([
      [true, 'Automations'],
      [false, 'Auto-Campaigns'],
    ])(
      'campaignsToAutomationsText returns %s when automationsDropdownMenu is %s',
      (automationsDropdownMenu, expected) => {
        const mockGetters = {
          featureFlags: { automationsDropdownMenu },
        };
        expect(
          getters.campaignsToAutomationsText(baseState(), mockGetters)
        ).toBe(expected);
      }
    );

    it('showBilling is false for UIA vendors unless zingfit is active', () => {
      const uiaState = baseState({
        user: baseUser({
          current_account_vendor_data: { is_uia_vendor: true },
        }),
      });
      expect(getters.showBilling(uiaState, { isUIAVendor: true })).toBe(false);
      expect(
        getters.showBilling(
          baseState({
            user: baseUser({
              current_account_vendor_data: { is_uia_vendor: true },
              current_account: { active_vendors: ['zingfit'] },
            }),
          }),
          { isUIAVendor: true }
        )
      ).toBe(true);
      expect(
        getters.showBilling(
          baseState({
            user: baseUser({
              current_account_vendor_data: { is_uia_vendor: true },
              current_account: { active_vendors: ['zingfit-uia'] },
            }),
          }),
          { isUIAVendor: true }
        )
      ).toBe(true);
    });

    it('showBilling is true for non-UIA vendors', () => {
      expect(getters.showBilling(baseState(), { isUIAVendor: false })).toBe(
        true
      );
    });

    it.each([
      ['marianatek', true],
      ['mindbody', true],
      ['zingfit', true],
      ['zingfit-uia', true],
      ['pike13', true],
      ['brandbot', false],
    ])('liveStreamManagerEnabled is %s for vendor %s', (vendor, expected) => {
      const state = baseState({
        user: baseUser({ current_account_vendor_data: { vendor } }),
      });
      expect(getters.liveStreamManagerEnabled(state)).toBe(expected);
    });
  });

  describe('misc getters', () => {
    it('growthHubURL reads the env var', () => {
      const original = process.env.VUE_APP_GROWTH_HUB_URL;
      process.env.VUE_APP_GROWTH_HUB_URL = 'https://growth.example.com';
      expect(getters.growthHubURL()).toBe('https://growth.example.com');
      process.env.VUE_APP_GROWTH_HUB_URL = original;
    });

    it('ConditionsForms and ConditionsWaiver return state collections', () => {
      const state = baseState();
      expect(getters.ConditionsForms(state)).toBe(state.conditionsForms);
      expect(getters.ConditionsWaiver(state)).toBe(state.conditionsWaiver);
    });

    it('userPreferences returns stored preferences', () => {
      const state = baseState();
      expect(getters.userPreferences(state)).toBe(state.userPreferences);
    });

    describe('route-synced account context (BTQ2-98 / T46)', () => {
      it('routeAccountId returns the synced value or null', () => {
        expect(
          getters.routeAccountId(baseState({ routeAccountId: '321' }))
        ).toBe('321');
        expect(getters.routeAccountId(baseState())).toBeNull();
      });

      it('accountContextId prefers the route account when multiAccountEnabled is on', () => {
        const state = baseState({
          user: baseUser({ current_account: { id: 7 } }),
          routeAccountId: '321',
          featureFlags: { multiAccountEnabled: true },
        });
        // Route account wins over the mismatched session account, without any
        // current_account mutation.
        expect(getters.accountContextId(state)).toBe('321');
      });

      it('accountContextId falls back to the session account when the flag is off', () => {
        const state = baseState({
          user: baseUser({ current_account: { id: 7 } }),
          routeAccountId: '321',
          featureFlags: { multiAccountEnabled: false },
        });
        expect(getters.accountContextId(state)).toBe(7);
      });

      it('accountContextId falls back to the session account when there is no route account', () => {
        const state = baseState({
          user: baseUser({ current_account: { id: 7 } }),
          routeAccountId: null,
          featureFlags: { multiAccountEnabled: true },
        });
        expect(getters.accountContextId(state)).toBe(7);
      });

      it('accountContextId returns null when no account context is known', () => {
        expect(
          getters.accountContextId({ user: {}, featureFlags: {} })
        ).toBeNull();
      });

      it('contextAccount returns the URL account payload when it is loaded for the route account', () => {
        const routeAccount = { id: 321, real_time: true };
        const state = baseState({
          user: baseUser({ current_account: { id: 7, real_time: false } }),
          routeAccountId: '321',
          routeAccountUser: { current_account: routeAccount },
          featureFlags: { multiAccountEnabled: true },
        });
        expect(getters.contextAccount(state)).toBe(routeAccount);
      });

      it('contextAccount falls back to the session account when the flag is off', () => {
        const state = baseState({
          user: baseUser({ current_account: { id: 7, real_time: false } }),
          routeAccountId: '321',
          routeAccountUser: { current_account: { id: 321, real_time: true } },
          featureFlags: { multiAccountEnabled: false },
        });
        expect(getters.contextAccount(state)).toBe(state.user.current_account);
      });

      it('contextAccount falls back to the session account when the URL account payload is not yet loaded', () => {
        const state = baseState({
          user: baseUser({ current_account: { id: 7, real_time: false } }),
          routeAccountId: '321',
          routeAccountUser: null,
          featureFlags: { multiAccountEnabled: true },
        });
        expect(getters.contextAccount(state)).toBe(state.user.current_account);
      });

      it('memberships returns the cached list, defaulting to empty (Linear T52)', () => {
        expect(
          getters.memberships(
            baseState({ memberships: [{ id: 321, name: 'Acme' }] })
          )
        ).toEqual([{ id: 321, name: 'Acme' }]);
        expect(getters.memberships(baseState())).toEqual([]);
      });
    });

    it('enableUtmFormFieldsStatus reads metadata add-on configuration', () => {
      expect(getters.enableUtmFormFieldsStatus(baseState())).toBe(false);
      expect(
        getters.enableUtmFormFieldsStatus(
          baseState({
            user: baseUser({
              current_account: {
                metadata: JSON.stringify({
                  add_on_configuration: { enable_utm_form_fields: true },
                }),
              },
            }),
          })
        )
      ).toBe(true);
      expect(
        getters.enableUtmFormFieldsStatus(
          baseState({
            user: baseUser({
              current_account: {
                metadata: JSON.stringify({
                  add_on_configuration: { enable_utm_form_fields: false },
                }),
              },
            }),
          })
        )
      ).toBe(false);
    });
  });
});
