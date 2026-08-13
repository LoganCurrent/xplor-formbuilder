import Settings from '@/components/Settings/Settings';
import AdminDebug from '@/components/Settings/AdminDebug.vue';
import AdminSubscription from '@/components/Settings/AdminSubscription.vue';
import AdminTemplates from '@/components/Settings/AdminTemplates.vue';
import AdminTwilio from '@/components/Settings/AdminTwilio.vue';
import ConnectVimeo from '@/components/Settings/ConnectVimeo.vue';
import authAxios from '@/api/AuthAxios';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
// Mock the dynamic import in XcsHorizontalBuilderDemo
jest.mock(
  'https://xplor.github.io/xcs-horizontal-builder/xcs-horizontal-builder.js',
  () => ({
    register: jest.fn(),
  }),
  { virtual: true }
);

// Mock store - use same object as createDefaultMocks so we can mutate per test
let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

// Mock Vue Router
const mockPush = jest.fn().mockResolvedValue();
jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    go: jest.fn(),
  }),
  useRoute: () => ({
    path: '/settings',
    query: {},
    params: {},
  }),
}));

// Mock API used by Settings and XcsHorizontalBuilderDemo
jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getAllEmailTemplates: jest.fn().mockResolvedValue({ templates: [] }),
  templatePurposes: jest.fn().mockResolvedValue({ purposes: [] }),
  templateSuites: jest.fn().mockResolvedValue({ suites: [] }),
}));

describe('Settings.vue', () => {
  let mocksOpts;

  function getDefaultStoreOverrides() {
    return {
      getters: {
        isStaff: true,
        isUIAVendor: true,
      },
      state: {
        user: {
          current_account: {
            is_child: false,
            franchise: true,
            pivot: { permission: 'admin' },
            active_vendors: ['marianatek'],
            metadata: JSON.stringify({
              internal_account_id: 'test-account-id',
            }),
          },
        },
      },
      featureFlagSettings: { moveLandingPageSettings: true },
    };
  }

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet(
      {
        'accounts/franchise/data-types': { types: ['credits'] },
      },
      { mergeDefaults: true }
    );
    mocksOpts = createDefaultMocks(getDefaultStoreOverrides(), {
      $router: { push: mockPush, replace: jest.fn(), go: jest.fn() },
    });
    mockStore = mocksOpts.mocks.$store;
    mockPush.mockClear();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  function renderComponent(props = {}) {
    return render(Settings, {
      ...mocksOpts,
      props: {
        activation: null,
        loading: false,
        dloading: false,
        ...props,
      },
    });
  }

  describe('Rendering', () => {
    it('Renders with "Child Accounts"', async () => {
      mocksOpts.mocks.$store.state.user.current_account.is_child = false;
      mocksOpts.mocks.$store.state.user.current_account.franchise = true;
      mocksOpts.mocks.$store.getters.isStaff = true;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Child Accounts')).toBeInTheDocument();
      });
    });

    it('Renders with "Mapped Values" (HQ)', async () => {
      mocksOpts.mocks.$store.getters.isHQ = true;
      mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';
      mocksOpts.mocks.$store.state.user.current_account.is_child = false;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Mapped Values')).toBeInTheDocument();
      });
    });

    it('Does not render "Mapped Values" for mini-HQ (child account)', async () => {
      mocksOpts.mocks.$store.state.user.current_account.is_child = true;
      mocksOpts.mocks.$store.getters.isHQ = true;
      mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Child Accounts')).toBeInTheDocument();
      });
      expect(screen.queryByText('Mapped Values')).not.toBeInTheDocument();
    });

    it('Does not render "Mapped Values" for non-HQ', async () => {
      mocksOpts.mocks.$store.state.user.current_account.franchise = false;
      mocksOpts.mocks.$store.getters.isHQ = false;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Company Profile')).toBeInTheDocument();
      });
      expect(screen.queryByText('Mapped Values')).not.toBeInTheDocument();
    });

    it('Renders Settings page with Admin links', async () => {
      mocksOpts.mocks.$store.getters.isBrandBotAdmin = true;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Onboarding')).toBeInTheDocument();
        expect(screen.getByText('Subscription')).toBeInTheDocument();
        expect(screen.getByText('Templates')).toBeInTheDocument();
        expect(screen.getByText('MINDBODY')).toBeInTheDocument();
        expect(screen.getByText('Twilio')).toBeInTheDocument();
        expect(screen.getByText('Checkout Flows')).toBeInTheDocument();
        expect(screen.getByText('Debug')).toBeInTheDocument();
        expect(screen.getByText('Add On Configuration')).toBeInTheDocument();
      });
    });
  });

  describe('Settings tab URL slugs (XPL-1342)', () => {
    it.each([
      ['Company Profile', '/settings/company_profile'],
      ['Child Accounts', '/settings/child_accounts'],
      ['User Groups', '/settings/user_groups'],
    ])('clicking %s navigates to %s', async (tabLabel, expectedPath) => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText(tabLabel)).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText(tabLabel));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith(expectedPath);
      });
    });

    it('clicking Mapped Values navigates to /settings/product_mapping', async () => {
      mocksOpts.mocks.$store.getters.isHQ = true;
      mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';
      mocksOpts.mocks.$store.state.user.current_account.is_child = false;
      mocksOpts.mocks.$store.state.featureFlagSettings = {
        hqDataMapping: false,
      };

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Mapped Values')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Mapped Values'));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/settings/product_mapping');
      });
    });

    it('clicking Company Brand navigates to /settings/company_brand', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Company Brand')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Company Brand'));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/settings/company_brand');
      });
    });

    it('clicking Add On Configuration navigates to /settings/feature_toggles', async () => {
      mocksOpts.mocks.$store.getters.isBrandBotAdmin = true;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Add On Configuration')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Add On Configuration'));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/settings/feature_toggles');
      });
    });
  });

  describe('Admin navigation', () => {
    beforeEach(() => {
      mocksOpts.mocks.$store.getters.isBrandBotAdmin = true;
    });

    it.each([
      ['Onboarding', '/settings/admin_onboarding'],
      ['Subscription', '/settings/admin_subscription'],
      ['Templates', '/settings/admin_templates'],
      ['MINDBODY', '/settings/admin_mindbody'],
      ['Twilio', '/settings/admin_twilio'],
      ['Checkout Flows', '/settings/admin_checkoutflows'],
      ['Debug', '/settings/debug'],
      ['Add On Configuration', '/settings/feature_toggles'],
      ['Bulk Update Merge Tags', '/settings/admin_bulk_merge_tags'],
    ])(
      'Redirect BrandBot Admin user to %s link calls router.push',
      async (tabLabel, expectedPath) => {
        renderComponent();

        await waitFor(() => {
          expect(screen.getByText(tabLabel)).toBeInTheDocument();
        });

        const tab = screen.getByText(tabLabel);
        await fireEvent.click(tab);

        await waitFor(() => {
          expect(mockPush).toHaveBeenCalledWith(expectedPath);
        });
      }
    );
  });

  describe('Horizontal Builder', () => {
    it('renders XcsHorizontalBuilderDemo when in staging and horizontal_builder tab is active', async () => {
      const originalEnv = process.env.VUE_APP_API_URL;
      process.env.VUE_APP_API_URL = 'https://api.staging.brndbot.net/api/';

      setupIntegrationsAuthAxiosGet({
        'auth/tokens/cognito': { id_token: 'cognito-id-token' },
      });

      mocksOpts.mocks.$store.getters.isBrandBotAdmin = true;
      mocksOpts.mocks.$store.getters.featureFlags.conditionBuilderDemoEnabled = true;

      const { unmount } = renderComponent({
        tab: 'horizontal_builder',
      });

      await waitFor(() => {
        expect(screen.getByText('Horizontal Builder')).toBeInTheDocument();
      });

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith('auth/tokens/cognito');
      });

      const demoComponent = document.querySelector('.xcs-builder-demo');
      expect(demoComponent).toBeInTheDocument();

      process.env.VUE_APP_API_URL = originalEnv;
      unmount();
    });
  });

  describe('Templates page', () => {
    it('should not have horizontal scroll', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Templates')).toBeInTheDocument();
      });

      const templatesTab = screen.getByText('Templates');
      await fireEvent.click(templatesTab);

      await nextTick();

      const body = document.body;
      const bodyHasHorizontalScroll = body.scrollWidth > body.clientWidth;
      expect(bodyHasHorizontalScroll).toBe(false);
    });
  });

  describe('Mapped values visibility', () => {
    const testCases = [
      {
        name: 'shows "Mapped values" for marianatek HQ account',
        vendor: 'marianatek',
        isHQ: true,
        isChild: false,
        expectVisible: true,
      },
      {
        name: 'hide "Mapped values" for marianatek child account',
        vendor: 'marianatek',
        isHQ: false,
        isChild: true,
        expectVisible: false,
      },
      {
        name: 'hide "Mapped values" for mindbody HQ account',
        vendor: 'mindbody',
        isHQ: true,
        isChild: false,
        expectVisible: false,
      },
      {
        name: 'show "Mapped values" for mindbody child account',
        vendor: 'mindbody',
        isHQ: false,
        isChild: true,
        expectVisible: true,
      },
      {
        name: 'show "Mapped values" for pike13 child account',
        vendor: 'pike13',
        isHQ: false,
        isChild: true,
        expectVisible: true,
      },
      {
        name: 'hide "Mapped values" for pike13 HQ account',
        vendor: 'pike13',
        isHQ: true,
        isChild: false,
        expectVisible: false,
      },
    ];

    it.each(testCases)(
      '$name',
      async ({ vendor, isHQ, isChild, expectVisible }) => {
        mocksOpts.mocks.$store.getters.currentUserActiveVendor = vendor;
        mocksOpts.mocks.$store.getters.isHQ = isHQ;
        mocksOpts.mocks.$store.state.user.current_account.is_child = isChild;
        mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
          vendor,
        ];

        renderComponent();

        await nextTick();

        const mappedValuesText = screen.queryByText('Mapped Values');

        if (expectVisible) {
          expect(mappedValuesText).toBeInTheDocument();
        } else {
          expect(mappedValuesText).not.toBeInTheDocument();
        }
      }
    );
  });

  describe('accounts integrations API coverage', () => {
    afterEach(() => {
      resetIntegrationsAuthAxiosMocks();
    });

    it('addTemplates calls authAxios.post', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/add-templates': { message: 'Templates added' },
      });

      const wrapper = mount(AdminTemplates, {
        ...createDefaultMocks(),
      });
      await flushPromises();

      await wrapper.vm.addTemplates();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/add-templates');
      wrapper.unmount();
    });

    it('markAsAffiliate calls authAxios.post', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/affiliate': { message: 'Affiliate saved' },
      });

      const wrapper = mount(AdminTemplates, {
        ...createDefaultMocks(),
      });
      await flushPromises();

      await wrapper.setData({ affiliate: 'studio-grow' });
      await wrapper.vm.markAffiliate();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/affiliate', {
        affiliate: 'studio-grow',
      });
      wrapper.unmount();
    });

    it('activateSMS calls authAxios.post', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/activate-sms': { message: 'SMS activated' },
      });

      const wrapper = mount(AdminTwilio, {
        ...createDefaultMocks(),
      });
      await flushPromises();

      await wrapper.vm.activate();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/activate-sms');
      wrapper.unmount();
    });

    it('markAsZingfitFree calls authAxios.post', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/zingfit/mark-as-free': { message: 'Marked as free' },
      });

      const wrapper = mount(AdminSubscription, {
        ...createDefaultMocks(),
      });
      await flushPromises();

      await wrapper.vm.zingfitFree();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'accounts/zingfit/mark-as-free'
      );
      wrapper.unmount();
    });

    it('activateWebhook calls authAxios.post', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/pike13/webhooks': { message: 'Webhooks activated' },
      });

      const mocksOpts = createDefaultMocks();
      mocksOpts.mocks.$store.state.user.current_account.id = 1234;
      mocksOpts.mocks.$store.state.user.current_account.metadata =
        JSON.stringify({ internal_account_id: 'test-account-id' });

      const wrapper = mount(AdminDebug, {
        ...mocksOpts,
      });
      await flushPromises();

      await wrapper.vm.activateWebhook();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/pike13/webhooks', {
        account_id: 1234,
      });
      wrapper.unmount();
    });

    it('activateWebhook re-validates the URL account when it differs from the session account', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/pike13/webhooks': { message: 'Webhooks activated' },
      });

      const mocksOpts = createDefaultMocks({
        featureFlags: { multiAccountEnabled: true },
        state: {
          user: {
            current_account: {
              id: 7,
              metadata: JSON.stringify({ internal_account_id: 'session' }),
            },
          },
        },
        getters: {
          accountContextId: 999,
          contextUser: {
            current_account: {
              id: 999,
              metadata: JSON.stringify({ internal_account_id: 'url' }),
            },
          },
        },
      });
      mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

      const wrapper = mount(AdminDebug, { ...mocksOpts });
      await flushPromises();

      await wrapper.vm.activateWebhook();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/pike13/webhooks', {
        account_id: 999,
      });
      expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
        'validateRouteAccount',
        { accountId: 999, refresh: true }
      );
      wrapper.unmount();
    });

    it('debug dump renders the URL (context) account, not the session account', async () => {
      const mocksOpts = createDefaultMocks({
        state: {
          user: {
            current_account: {
              id: 7,
              metadata: JSON.stringify({ internal_account_id: 'session-acct' }),
            },
          },
        },
        getters: {
          // URL account payload differs from the session account.
          contextUser: {
            id: 42,
            current_account: {
              id: 999,
              metadata: JSON.stringify({ internal_account_id: 'url-acct' }),
            },
          },
        },
      });

      const wrapper = mount(AdminDebug, { ...mocksOpts });
      await flushPromises();

      const text = wrapper.text();
      expect(text).toContain('999');
      expect(text).toContain('url-acct');
      expect(text).not.toContain('session-acct');
      wrapper.unmount();
    });

    it('addVimeoIntegration calls authAxios.post', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/integrations/vimeo': { message: 'Vimeo connected' },
      });

      const wrapper = mount(ConnectVimeo, {
        ...createDefaultMocks(),
      });

      await wrapper.setData({ api_key: 'test-api-key' });
      await wrapper.vm.connectVimeo();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'accounts/integrations/vimeo',
        { api_key: 'test-api-key' }
      );
      wrapper.unmount();
    });
  });
});
