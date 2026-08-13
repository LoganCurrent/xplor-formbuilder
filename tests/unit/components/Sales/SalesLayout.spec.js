import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createRouter, createMemoryHistory } from 'vue-router';
import SalesLayout from '@/components/Sales/SalesLayout.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

/** Vue Router 4 uses a ref for currentRoute; Vue 2 uses a plain object. */
function getRouteName(router) {
  return router.currentRoute.value.name;
}

function createTestRouter() {
  const routes = [
    {
      path: '/sales/tasks',
      name: 'sales-tasks',
      component: { template: '<div/>' },
    },
    {
      path: '/sales/insights',
      name: 'sales-insights',
      component: { template: '<div/>' },
    },
  ];
  return createRouter({
    history: createMemoryHistory(),
    routes,
  });
}

describe('SalesLayout.vue', () => {
  let router;
  let wrapper;

  const createWrapper = async (options = {}) => {
    router = createTestRouter();

    const mocksOpts = createDefaultMocks(
      {
        featureFlags: {
          hideReportingSection: false,
          useBridgeHub: false,
          ...(options.featureFlags || {}),
        },
      },
      {
        ...(options.mocks || {}),
      }
    );
    delete mocksOpts.mocks.$route;
    delete mocksOpts.mocks.$router;
    mocksOpts.global.mocks = mocksOpts.mocks;

    const w = shallowMount(SalesLayout, {
      global: {
        plugins: [router],
        ...mocksOpts.global,
      },
      stubs: ['router-view'],
    });
    await router.isReady();
    await router.push({ path: '/sales/tasks' });
    await nextTick();
    return w;
  };

  beforeEach(async () => {
    wrapper = await createWrapper();
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders the legacy sidebar layout when useBridgeHub is off', () => {
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.find('.bb-header').exists()).toBe(true);
    expect(wrapper.find('.bb-aside').exists()).toBe(true);
    expect(wrapper.find('.bb-main').exists()).toBe(true);
  });

  it('renders the tabbed layout without sidebar when useBridgeHub is on', async () => {
    wrapper = await createWrapper({
      featureFlags: {
        useBridgeHub: true,
      },
    });

    expect(wrapper.find('.bb-aside').exists()).toBe(false);
    expect(wrapper.find('.bb-main').exists()).toBe(true);
  });

  it('displays correct header text', () => {
    const header = wrapper.find('.display-medium');
    expect(header.text()).toBe('Sales & Follow-Up Management');
  });

  it('hides insights navigation item when hideReportingSection is enabled', async () => {
    wrapper = await createWrapper({
      featureFlags: {
        hideReportingSection: true,
      },
    });

    const items = wrapper.findAll('.item');
    expect(items).toHaveLength(1);
    expect(items.at(0).text()).toBe('Task List');
  });

  it('applies active class based on current route when insights are visible', async () => {
    await router.push({ name: 'sales-tasks' });
    await nextTick();
    expect(wrapper.findAll('.item').at(0).classes()).toContain('active');
    expect(wrapper.findAll('.item').at(1).classes()).not.toContain('active');

    await router.push({ name: 'sales-insights' });
    await nextTick();
    expect(wrapper.findAll('.item').at(0).classes()).not.toContain('active');
    expect(wrapper.findAll('.item').at(1).classes()).toContain('active');
  });

  it('navigates to correct route when clicking Task List', async () => {
    const taskListItem = wrapper.findAll('.item').at(0);
    await taskListItem.trigger('click');
    await flushPromises();
    await nextTick();
    expect(getRouteName(router)).toBe('sales-tasks');
  });

  it('navigates to correct route when clicking Insights', async () => {
    const insightsItem = wrapper.findAll('.item').at(1);
    await insightsItem.trigger('click');
    await flushPromises();
    await nextTick();
    expect(getRouteName(router)).toBe('sales-insights');
  });

  it('hides header when GrowthHub is active', async () => {
    wrapper = await createWrapper({
      mocks: {
        $isGrowthHubActive: true,
      },
    });

    expect(wrapper.find('.bb-header').exists()).toBe(false);
  });
});
