import { mount } from '@vue/test-utils';
import Settings from '@/components/Settings/Settings.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useRoute: () => ({ path: '', query: {} }),
}));

/** Admin path tabs that non-BrandBot admin users should not access (redirected by route guard) */
const ADMIN_PATHS = [
  { tab: 'admin_onboarding', hiddenContent: 'Pause All Campaigns' },
  { tab: 'admin_subscription', hiddenContent: 'Subscription Settings' },
  { tab: 'admin_templates', hiddenContent: 'Affiliates' },
  { tab: 'admin_mindbody', hiddenContent: 'MINDBODY Settings' },
  { tab: 'admin_twilio', hiddenContent: 'Twilio Settings' },
  { tab: 'admin_checkoutflows', hiddenContent: 'Activation' },
  { tab: 'debug', hiddenContent: 'Activate Webhooks' },
  { tab: 'feature_flag', hiddenContent: 'UTM Form Fields' },
  { tab: 'admin_bulk_merge_tags', hiddenContent: 'Bulk Update Merge Tags' },
];

describe('Non BrandBot Admin Settings.vue', () => {
  const nonAdminStoreOverrides = {
    getters: {
      isHQ: false,
      isStaff: false,
      isBrandBotAdmin: false,
    },
    featureFlags: {},
  };

  const createWrapper = (tab = 'profile') => {
    const mocksOpts = createDefaultMocks(nonAdminStoreOverrides);

    return mount(Settings, {
      propsData: {
        tab,
        activation: null,
        loading: false,
        dloading: false,
      },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
      },
    });
  };

  it('Renders Settings page without Admin links when user is not staff', () => {
    const wrapper = createWrapper('profile');

    // Non-staff users should not see the Admin section (Onboarding, Subscription, etc.)
    expect(wrapper.text()).not.toContain('Onboarding');
    expect(wrapper.text()).not.toContain('Subscription');
  });

  ADMIN_PATHS.forEach(({ tab, hiddenContent }) => {
    it(`Does not render admin content for ${tab} path when user is not BrandBot admin`, async () => {
      const wrapper = createWrapper(tab);

      await nextTick();

      // Admin content is inside v-if="isBrandBotAdmin" so it should not be rendered
      expect(wrapper.text()).not.toContain(hiddenContent);
    });
  });
});
