/**
 * Re-export test mounting compat for convenience.
 */
export { findWrapperMatching, getWrapperProps } from './vue-compat';

import { RouterLinkStub } from '@vue/test-utils';
import { storeKey } from 'vuex';

/** Renders default slot — boolean `router-view` stubs drop slot content in VTU. */
const ROUTER_VIEW_STUB = {
  name: 'RouterViewStub',
  template: '<div><slot /></div>',
};

/**
 * Default router stubs for `mount` / `render` (`global.stubs`). Uses VTU's RouterLink (slot-aware);
 * {@link DEFAULT_COMPONENT_STUBS} remains the string list used by {@link createComponentStubs}.
 */
export const DEFAULT_MOUNT_STUBS = {
  RouterLink: RouterLinkStub,
  'router-link': RouterLinkStub,
  RouterView: ROUTER_VIEW_STUB,
  'router-view': ROUTER_VIEW_STUB,
};

/**
 * Default feature flags used across tests
 */
export const DEFAULT_FEATURE_FLAGS = {
  campaignPageV2: false,
  newCustomAutomationSegment: false,
};

/**
 * Default user state used across tests
 */
export const DEFAULT_USER_STATE = {
  current_account: {
    active_vendors: ['marianatek'],
    id: 1234,
    pivot: { permission: '' },
    currency: 'USD',
    account_emails_metadata: {
      lp_button_color: '#000000',
      lp_page_color: '#ffffff',
      lp_email: 'help@test.com',
      lp_phone: '+15555551234',
    },
  },
  is_super: true,
  first_name: 'Testman',
  last_name: 'Jones',
  email: 'tj@test.com',
};

/**
 * Default store getters used across tests
 */
export const DEFAULT_GETTERS = {
  isBrandBotAdmin: true,
  isCampaignSuperUser: true,
  isHQ: true,
  brandName: 'Test Brand',
  campaignsToAutomationsText: 'Automation',
  featureFlags: { ...DEFAULT_FEATURE_FLAGS },
  currentTimezone: 'UTC',
};

/**
 * Default stubs used across tests
 */
export const DEFAULT_COMPONENT_STUBS = ['router-link', 'router-view'];

export type TestStoreOverrides = {
  state?: {
    user?: Partial<typeof DEFAULT_USER_STATE>;
  };
  getters?: Partial<typeof DEFAULT_GETTERS>;
  featureFlags?: Partial<typeof DEFAULT_FEATURE_FLAGS>;
};

/**
 * Creates a mock store with default values that can be overridden
 * @param {Object} overrides - Object to override default store values
 * @param {Object} overrides.state - Override state values
 * @param {Object} overrides.getters - Override getter values
 * @param {Object} overrides.featureFlags - Override specific feature flags
 * @returns {Object} Mock store object
 */
function createMockStore(overrides: TestStoreOverrides = {}) {
  const { state = {}, getters = {}, featureFlags = {} } = overrides;

  const mergedFeatureFlags = { ...DEFAULT_FEATURE_FLAGS, ...featureFlags };
  const mergedUser = { ...DEFAULT_USER_STATE, ...state.user };
  const currentAccount = mergedUser.current_account as
    | (Record<string, unknown> & { id?: number; uuid?: string })
    | undefined;

  const mergedState = {
    user: { ...DEFAULT_USER_STATE, ...state.user },
    featureFlags: { ...mergedFeatureFlags },
    ...state,
  };

  const mockGetters = {
    ...DEFAULT_GETTERS,
    // URL-aware account id selectors (BTQ2-145 / T79) default to the mocked
    // session account so components migrated off `state.user.current_account`
    // keep working without per-test getter wiring. Explicit overrides win.
    accountContextId: currentAccount?.id ?? null,
    accountContextUuid: currentAccount?.uuid ?? null,
    // URL-aware whole user payload; defaults to the mocked session user.
    contextUser: mergedUser,
    featureFlags: { ...mergedFeatureFlags },
    ...getters,
  };

  // URL-aware account getters (BTQ2-145 / T79+) default to the session
  // current_account so components migrated to contextAccount / currentAccount
  // keep working in tests without every spec wiring the getter by hand. Defined
  // with a live getter (so specs that mutate `state.user.current_account` after
  // mounting still see the change) plus a setter (so specs can also assign the
  // getter directly, e.g. `store.getters.contextAccount = {...}`). Passing the
  // getter name in `getters` overrides the default outright.
  const defineLiveAccountGetter = (
    name: 'contextAccount' | 'currentAccount'
  ) => {
    if (name in getters) return;
    let override;
    let overridden = false;
    Object.defineProperty(mockGetters, name, {
      get: () =>
        overridden ? override : (mergedState.user?.current_account ?? null),
      set: (value) => {
        overridden = true;
        override = value;
      },
      enumerable: true,
      configurable: true,
    });
  };
  defineLiveAccountGetter('contextAccount');
  defineLiveAccountGetter('currentAccount');

  return {
    dispatch: jest.fn(),
    state: mergedState,
    getters: mockGetters,
  };
}

/**
 * Helper to create a store with specific feature flags enabled/disabled
 * @param {Object} featureFlags - Feature flags to set
 * @returns {Object} Mock store object
 */
export function createStoreWithFeatureFlags(featureFlags) {
  return createMockStore({ featureFlags });
}

/**
 * Creates default mocks with default values that can be overridden.
 * Returns an object with both `global.mocks` (for Vue 3 mount options) and `mocks` (for backward compat).
 * Use with spread for Vue 3: shallowMount(Component, { ...createDefaultMocks(), propsData })
 * Or for mocks prop: mocks: createDefaultMocks().mocks
 * @param {Object} storeOverrides - Override default store values (state, getters, featureFlags)
 * @param {Object} additionalMocks - Additional mocks to merge (e.g. { $filters, $store })
 * @param {Array|Object} stubs - VTU `global.stubs`: stub name list or stub map. Default {@link DEFAULT_COMPONENT_STUBS} is expanded to {@link DEFAULT_MOUNT_STUBS} (slot-preserving router stubs). Pass `[]` to disable.
 * @returns {Object} { global: { mocks, stubs, ... }, mocks, storeProvider } - mocks and storeProvider share the same $store.
 *   Use storeProvider in provide() for components that use inject(storeKey): provide() { return { ...mocksOpts.storeProvider }; }
 */
export function createDefaultMocks(
  storeOverrides = {},
  additionalMocks = {},
  stubs = DEFAULT_COMPONENT_STUBS
) {
  const mountStubs =
    stubs === DEFAULT_COMPONENT_STUBS
      ? {
          ...DEFAULT_MOUNT_STUBS,
          ...Object.fromEntries(
            DEFAULT_COMPONENT_STUBS.filter(
              (name) => !(name in DEFAULT_MOUNT_STUBS)
            ).map((name) => [name, true])
          ),
        }
      : Array.isArray(stubs) && stubs.length === 0
        ? {}
        : stubs;

  const mocks = {
    $store: createMockStore(storeOverrides),
    $isGrowthHubActive: false,
    $route: {
      path: 'some-path',
      query: {},
    },
    $router: {
      push: jest.fn(),
      replace: jest.fn(),
      go: jest.fn(),
      resolve: jest.fn((to) => {
        const path = typeof to === 'string' ? to : to.path || '/';
        const normalized = path.startsWith('/') ? path : `/${path}`;
        return { href: normalized };
      }),
    },
    $message: jest.fn(),
    $confirm: jest.fn().mockResolvedValue(true),
    $filters: {
      contactSource: jest.fn((source) => source || 'Unknown'),
      dateTime: jest.fn((date) => `Formatted: ${date}`),
      humanDateTimeTz: jest.fn((date) => `${date}`),
      humanDateLocalTimeTz: jest.fn((date) => `${date}`),
      humanDateTime: jest.fn((date) => `Formatted: ${date}`),
      humanDate: jest.fn((date) => `Formatted: ${date}`),
      humanDateMin: jest.fn((date) => `Formatted: ${date}`),
      humanDateDay: jest.fn((date) => `Formatted: ${date}`),
      humanDateDayMonthYear: jest.fn((val) => val),
      humanTime: jest.fn((time) => `Formatted: ${time}`),
      humanType: jest.fn((type) => `Formatted: ${type}`),
      maskEmail: jest.fn((email) => email),
      prettyCurrency: jest.fn((number) => `Formatted: ${number}`),
      prettyNumber: jest.fn((val) => val?.toString() || '-'),
      prettyPercentage: jest.fn((number) => `Formatted: ${number}`),
      singularize: jest.fn((word) => word.replace(/s$/, '')),
    },
    $log: jest.fn(),
    $set: (obj, key, value) => {
      obj[key] = value;
    },
    ...additionalMocks,
  };

  return {
    // For Vue 3: mocks (mixins) + config.globalProperties + compilerOptions for custom elements
    global: {
      mocks,
      config: {
        globalProperties: { ...mocks },
      },
      stubs: mountStubs,
    },
    mocks, // for backward compatibility
    // For components using inject(storeKey): spread into provide, e.g.
    // provide() { return { ...mocksOpts.storeProvider, toastService }; }
    storeProvider: { [storeKey]: mocks.$store },
  };
}

/**
 * Creates a list of component stubs
 * @param {Array} stubs - Array of stubs to add to the default stubs
 * @returns {Array} Array of stubs
 */
export function createComponentStubs(stubs = []) {
  return [...DEFAULT_COMPONENT_STUBS, ...stubs];
}

/**
 * Mock toast service that can be used across tests
 * Individual tests can access and clear this mock
 */
export const mockToastService = {
  addToast: jest.fn(),
};

/**
 * Creates a wrapper component that provides services via Vue's provide/inject
 * Use this to wrap components that need providers (like toastService) in tests
 * @param {Component} component - Vue component to wrap
 * @param {Object} providers - Object with provider keys and values to provide (defaults to toastService)
 * @param {string} template - Optional template string (defaults to rendering component with all attrs/listeners)
 * @returns {Component} Wrapper component with providers
 */
export function createProviderWrapper(
  component,
  providers = { toastService: mockToastService },
  template = null
) {
  let componentName = component.name || 'WrappedComponent';

  // If a custom template is provided, extract the component name from it
  // This handles cases where components using <script setup> don't have a name property
  if (template) {
    const match = template.match(/<(\w+)\s/);
    if (match && match[1]) {
      componentName = match[1];
    }
  }

  return {
    template:
      template || `<${componentName} v-bind="$attrs" v-on="$listeners" />`,
    components: { [componentName]: component },
    provide() {
      return providers;
    },
  };
}

/**
 * Builds a minimal Axios-shaped error for tests (satisfies `axios.isAxiosError`).
 * @param {number} status - HTTP status code
 * @param {unknown} data - `response.data` payload
 */
export function axiosHttpErr(status, data) {
  return {
    isAxiosError: true,
    name: 'AxiosError',
    message: 'Request failed',
    response: {
      status,
      statusText: status === 404 ? 'Not Found' : 'Error',
      data,
      headers: {},
      config: {},
    },
    config: {},
    toJSON: () => ({}),
  };
}
