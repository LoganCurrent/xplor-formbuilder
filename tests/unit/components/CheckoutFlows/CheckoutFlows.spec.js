import { mount } from '@vue/test-utils';
import CheckoutFlows from '@/components/CheckoutFlows/CheckoutFlows.vue';
import CheckoutFlowSettings from '@/components/Settings/CheckoutFlowSettings.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const activeCheckoutFlows = [
  {
    id: 1,
    uuid: 'abc123',
    name: 'Test Landing Page',
    published: true,
    created_at: '2025-01-15T12:00:00Z',
    updated_at: '2025-01-18T14:30:00Z',
    purchases: 42,
  },
  {
    id: 2,
    uuid: 'def456',
    name: 'Promo Landing Page',
    published: false,
    created_at: '2025-02-20T10:00:00Z',
    updated_at: '2025-02-20T10:00:00Z',
    purchases: 0,
  },
];

const archivedCheckoutFlows = [
  {
    id: 3,
    uuid: 'archived123',
    name: 'Archived Landing Page',
  },
  {
    id: 4,
    uuid: 'archived456',
    name: 'Archived Landing Page 2',
  },
];

const setupCheckoutFlowsRoutes = (
  activeFlows = activeCheckoutFlows
) => {
  setupIntegrationsAuthAxiosGet({
    accounts: {
      account: {
        did_setup_landing_page: true,
      },
    },
    'checkout-flows': (_url, config) => {
      if (config?.params?.archived === true) {
        return { checkoutflows: archivedCheckoutFlows };
      }
      return { checkoutflows: activeFlows };
    },
  });
  setupIntegrationsAuthAxiosPost({
    'checkout-flows': {
      checkoutflow: {
        uuid: 'new123',
      },
    },
  });
};
describe('CheckoutFlows.vue', () => {
  let wrapper;

  const newProps = {
    selectedTab: 'landing-pages',
    TABS: {
      defaultSettings: 'default-settings',
      landingPages: 'landing-pages',
    },
  };

  function mountCheckoutFlows(featureFlags = {}) {
    return mount(CheckoutFlows, {
      ...createDefaultMocks(
        {
          getters: { brandName: 'MyBrand' },
          featureFlags: {
            moveLandingPageSettings: true,
            archiveLandingPage: true,
            useBridgeHub: false,
            ...featureFlags,
          },
        },
        {
          $loading: jest.fn().mockReturnValue({
            close: jest.fn(),
          }),
        }
      ),
      propsData: newProps,
    });
  }

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupCheckoutFlowsRoutes();
    wrapper = mountCheckoutFlows();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('should set the selected tab correctly when setSelectedTab is called', async () => {
    await wrapper.vm.setSelectedTab(wrapper.vm.TABS.defaultSettings);
    expect(wrapper.vm.selectedTab).toBe(wrapper.vm.TABS.defaultSettings);
  });

  it('should render the correct tab content based on selectedTab', async () => {
    expect(wrapper.find('main.bb-main').exists()).toBe(true);

    await wrapper.vm.setSelectedTab(wrapper.vm.TABS.defaultSettings);

    const mainSections = wrapper.findAll('main.bb-main');
    expect(mainSections.length).toBe(1);
    expect(
      mainSections.at(0).findComponent(CheckoutFlowSettings).exists()
    ).toBe(true);
  });

  it('should highlight the correct tab in the sidebar', async () => {
    const sidebarItems = wrapper.findAll('aside.bb-aside .item');

    await sidebarItems.at(0).trigger('click');
    expect(wrapper.vm.selectedTab).toBe(wrapper.vm.TABS.landingPages);

    expect(sidebarItems.at(0).classes()).toContain('active');

    await sidebarItems.at(1).trigger('click');
    expect(wrapper.vm.selectedTab).toBe(wrapper.vm.TABS.defaultSettings);

    expect(sidebarItems.at(1).classes()).toContain('active');
  });

  it('should render the checkout flows list when landing-pages tab is selected', async () => {
    await wrapper.vm.setSelectedTab(wrapper.vm.TABS.landingPages);
    await nextTick();
    expect(wrapper.vm.checkoutflows.length).toBe(2);
    const mainContent = wrapper.find('main.bb-main');
    expect(mainContent.exists()).toBe(true);
    const heading = wrapper.find('.heading .page-header');
    expect(heading.exists()).toBe(true);
    expect(heading.text()).toContain('All Landing Pages');
    expect(wrapper.vm.filteredFlows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'Test Landing Page',
          published: true,
        }),
        expect.objectContaining({
          name: 'Promo Landing Page',
          published: false,
        }),
      ])
    );
  });

  it('uses all landing pages search placeholder in legacy layout', () => {
    expect(wrapper.vm.searchPlaceholder).toBe('Search for all landing pages');
  });

  it('should filter checkout flows based on search query', async () => {
    await wrapper.vm.setSelectedTab(wrapper.vm.TABS.landingPages);
    await nextTick();
    expect(wrapper.vm.filteredFlows.length).toBe(2);
    await wrapper.setData({ query: 'Promo' });
    expect(wrapper.vm.filteredFlows.length).toBe(1);
    expect(wrapper.vm.filteredFlows[0].name).toBe('Promo Landing Page');
    await wrapper.setData({ query: 'NonexistentFlow' });
    expect(wrapper.vm.filteredFlows.length).toBe(0);
    await wrapper.setData({ query: '' });
    expect(wrapper.vm.filteredFlows.length).toBe(2);
  });

  it('should render CheckoutFlowsArchived component when archived tab is selected', async () => {
    const CheckoutFlowsArchived =
      require('@/components/CheckoutFlows/CheckoutFlowsArchived.vue').default;

    await wrapper.vm.setSelectedTab(wrapper.vm.TABS.archived);
    await nextTick();

    const archivedComponent = wrapper.findComponent(CheckoutFlowsArchived);
    expect(archivedComponent.exists()).toBe(true);
  });

  it('should fetch archived checkout flows when archived tab is selected', async () => {
    await wrapper.vm.setSelectedTab(wrapper.vm.TABS.archived);
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('checkout-flows', {
      params: { archived: true },
    });
    expect(wrapper.vm.archivedFlows.length).toBe(2);
    expect(wrapper.vm.archivedFlows[0].name).toBe('Archived Landing Page');
  });

  it('should pass archived flows to CheckoutFlowsArchived component', async () => {
    const CheckoutFlowsArchived =
      require('@/components/CheckoutFlows/CheckoutFlowsArchived.vue').default;

    await wrapper.vm.fetchArchivedFlows();
    await nextTick();

    await wrapper.vm.setSelectedTab(wrapper.vm.TABS.archived);
    await nextTick();

    const archivedComponent = wrapper.findComponent(CheckoutFlowsArchived);
    expect(archivedComponent.exists()).toBe(true);
    expect(archivedComponent.props('archivedFlows')).toEqual(
      wrapper.vm.archivedFlows
    );
  });

  it('should have .access-indicator class on element for child account', async () => {
    resetIntegrationsAuthAxiosMocks();
    setupCheckoutFlowsRoutes([
      {
        id: 1,
        uuid: 'abc123',
        name: 'Test Landing Page',
        published: true,
        created_at: '2025-01-15T12:00:00Z',
        updated_at: '2025-01-18T14:30:00Z',
        purchases: 42,
        parent_checkoutflow_id: 123,
        access: 'STANDARD',
      },
    ]);

    const childAccountWrapper = mountCheckoutFlows();
    await nextTick();
    await childAccountWrapper.vm.setSelectedTab(
      childAccountWrapper.vm.TABS.landingPages
    );

    const accessIndicator = childAccountWrapper.find('.access-indicator');
    expect(accessIndicator.exists()).toBe(true);
    expect(accessIndicator.classes()).toContain('access-indicator');

    childAccountWrapper.unmount();
  });

  describe('useBridgeHub', () => {
    beforeEach(() => {
      wrapper.unmount();
      wrapper = mountCheckoutFlows({ useBridgeHub: true });
    });

    it('renders Apollo tabs instead of the legacy sidebar', () => {
      expect(wrapper.find('[data-test-landing-pages-tabs]').exists()).toBe(
        true
      );
      expect(wrapper.find('aside.bb-aside').exists()).toBe(false);
    });

    it('shows Landing Pages title and create button above tabs', async () => {
      expect(wrapper.find('[data-test-landing-pages-title]').text()).toBe(
        'Landing Pages'
      );
      expect(
        wrapper.find('[data-test-create-landing-page-button]').exists()
      ).toBe(true);
      expect(wrapper.find('main.bb-main .heading').exists()).toBe(false);
    });

    it('shows create button on published and draft tabs only', async () => {
      await wrapper.vm.setSelectedTab(wrapper.vm.TABS.published);
      await nextTick();
      expect(
        wrapper.find('[data-test-create-landing-page-button]').exists()
      ).toBe(true);

      await wrapper.vm.setSelectedTab(wrapper.vm.TABS.draft);
      await nextTick();
      expect(
        wrapper.find('[data-test-create-landing-page-button]').exists()
      ).toBe(true);

      await wrapper.vm.setSelectedTab(wrapper.vm.TABS.archived);
      await nextTick();
      expect(
        wrapper.find('[data-test-create-landing-page-button]').exists()
      ).toBe(false);
    });

    it('defaults to published tab and filters published landing pages', () => {
      expect(wrapper.vm.selectedTab).toBe(wrapper.vm.TABS.published);
      expect(wrapper.vm.filteredFlows).toEqual([
        expect.objectContaining({
          name: 'Test Landing Page',
          published: true,
        }),
      ]);
    });

    it('filters draft landing pages on draft tab', async () => {
      await wrapper.vm.setSelectedTab(wrapper.vm.TABS.draft);
      await nextTick();

      expect(wrapper.vm.filteredFlows).toEqual([
        expect.objectContaining({
          name: 'Promo Landing Page',
          published: false,
        }),
      ]);
    });

    it('renders XplSearch instead of ApolloInput for published and draft tabs', () => {
      expect(wrapper.find('[data-test-landing-pages-search]').exists()).toBe(
        true
      );
      expect(wrapper.findComponent({ name: 'ApolloInput' }).exists()).toBe(
        false
      );
    });

    it('switches from landing-pages to published when useBridgeHub becomes true', () => {
      wrapper.unmount();
      wrapper = mountCheckoutFlows({ useBridgeHub: false });

      expect(wrapper.vm.selectedTab).toBe(wrapper.vm.TABS.landingPages);

      wrapper.vm.$options.watch.useBridgeHub.handler.call(wrapper.vm, true);

      expect(wrapper.vm.selectedTab).toBe(wrapper.vm.TABS.published);
    });

    it('switches from published or draft to landing-pages when useBridgeHub turns off', async () => {
      await wrapper.vm.setSelectedTab(wrapper.vm.TABS.published);
      wrapper.vm.$options.watch.useBridgeHub.handler.call(wrapper.vm, false);
      expect(wrapper.vm.selectedTab).toBe(wrapper.vm.TABS.landingPages);

      await wrapper.vm.setSelectedTab(wrapper.vm.TABS.draft);
      wrapper.vm.$options.watch.useBridgeHub.handler.call(wrapper.vm, false);
      expect(wrapper.vm.selectedTab).toBe(wrapper.vm.TABS.landingPages);
    });

    it('keeps archived tab when useBridgeHub turns off', async () => {
      await wrapper.vm.setSelectedTab(wrapper.vm.TABS.archived);
      wrapper.vm.$options.watch.useBridgeHub.handler.call(wrapper.vm, false);
      expect(wrapper.vm.selectedTab).toBe(wrapper.vm.TABS.archived);
    });

    it('uses published and draft search placeholders in bridge layout', async () => {
      expect(wrapper.vm.searchPlaceholder).toBe(
        'Search for published landing pages'
      );

      await wrapper.vm.setSelectedTab(wrapper.vm.TABS.draft);
      await nextTick();

      expect(wrapper.vm.searchPlaceholder).toBe(
        'Search for draft landing pages'
      );
    });
  });
});
