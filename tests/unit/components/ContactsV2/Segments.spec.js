import { shallowMount } from '@vue/test-utils';
import Segments from '@/components/ContactsV2/Segments.vue';
import { createDefaultMocks } from 'tests/test-helpers';

const mockRoute = {
  name: 'contacts',
  path: '/contacts',
  query: {},
};

let featureFlagValues = {
  useBridgeHub: false,
};

jest.mock('@/utils/vue3-upgrade', () => ({
  useRoute: () => mockRoute,
}));

jest.mock(
  '@/store',
  () => ({
    getters: {
      get isHQ() {
        return false;
      },
      get featureFlags() {
        return featureFlagValues;
      },
    },
  }),
  { virtual: true }
);

describe('Segments.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    featureFlagValues.useBridgeHub = false;
    mockRoute.name = 'contacts';
    mockRoute.path = '/contacts';
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  function mountSegments() {
    return shallowMount(Segments, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          BrandbotAppView: {
            template: `
              <div>
                <slot name="sidebar" />
                <slot />
              </div>
            `,
          },
          Sidebar: { template: '<div data-testid="contacts-sidebar" />' },
        },
      },
    });
  }

  it('shows the segments sidebar when useBridgeHub is off', () => {
    const wrapper = mountSegments();
    expect(wrapper.find('[data-testid="contacts-sidebar"]').exists()).toBe(true);
  });

  it('hides the segments sidebar on standalone contact routes when useBridgeHub is on', () => {
    featureFlagValues.useBridgeHub = true;
    const wrapper = mountSegments();
    expect(wrapper.find('[data-testid="contacts-sidebar"]').exists()).toBe(false);
  });

  it.each(['AddContacts', 'UnsubscribeContacts'])(
    'hides the segments sidebar on %s when useBridgeHub is on',
    (routeName) => {
      featureFlagValues.useBridgeHub = true;
      mockRoute.name = routeName;
      const wrapper = mountSegments();
      expect(wrapper.find('[data-testid="contacts-sidebar"]').exists()).toBe(
        false
      );
    }
  );

  it('keeps the segments sidebar on segment routes when useBridgeHub is on', () => {
    featureFlagValues.useBridgeHub = true;
    mockRoute.name = 'segment';
    mockRoute.path = '/contacts/lists/some-uuid';
    const wrapper = mountSegments();
    expect(wrapper.find('[data-testid="contacts-sidebar"]').exists()).toBe(true);
  });
});
