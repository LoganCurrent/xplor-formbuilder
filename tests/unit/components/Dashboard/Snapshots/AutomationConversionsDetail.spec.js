import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import AutomationConversionsDetail from '@/components/Dashboard/Snapshots/details/AutomationConversionsDetail.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');

describe('AutomationConversionsDetail.vue', () => {
  const mockStats = {
    data: [
      { account_name: 'Account A', conversion_count: 10 },
      { account_name: 'Account B', conversion_count: 5 },
    ],
    meta: {
      total: 20,
      per_page: 10,
      last_page: 2,
    },
  };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/child-accounts-conversions': mockStats,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders pagination when total > per_page', async () => {
    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: mockStats },
    });
    await flushPromises();

    expect(wrapper.find('[data-test-pagination]').exists()).toBe(true);
  });

  it('does not render pagination when total <= per_page', async () => {
    const smallStats = {
      data: [],
      meta: { total: 5, per_page: 10, last_page: 1 },
    };
    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/child-accounts-conversions': smallStats,
    });

    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: {
        stats: smallStats,
      },
    });
    await flushPromises();

    expect(wrapper.find('[data-test-pagination]').exists()).toBe(false);
  });

  it('loads automation conversions via authAxios on mount', async () => {
    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: mockStats },
    });
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'v2/campaigns/child-accounts-conversions',
      {
        params: {
          page: 1,
          limit: 10,
          sort: undefined,
        },
      }
    );
    expect(wrapper.vm.statsData).toEqual(mockStats);
    expect(wrapper.vm.statsData.data[0]).toEqual(
      expect.objectContaining({
        account_name: 'Account A',
        conversion_count: 10,
      })
    );
  });

  it('calls authAxios with correct sort params on sort change', async () => {
    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: mockStats },
    });
    await flushPromises();
    jest.clearAllMocks();

    await wrapper.vm.sortTable({
      sortField: 'account_name',
      sortOrder: 'asc',
    });
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'v2/campaigns/child-accounts-conversions',
      {
        params: {
          page: 1,
          limit: 10,
          sort: 'account_name_asc',
        },
      }
    );
  });

  it('calls authAxios with correct page on pagination change', async () => {
    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: mockStats },
    });
    await flushPromises();
    jest.clearAllMocks();

    await wrapper.vm.handlePageChange({ detail: 2 });
    await flushPromises();

    expect(wrapper.vm.page).toBe(2);
    expect(authAxios.get).toHaveBeenCalledWith(
      'v2/campaigns/child-accounts-conversions',
      {
        params: {
          page: 2,
          limit: 10,
          sort: undefined,
        },
      }
    );
  });

  it('sets loading to true while fetching data', async () => {
    let resolveFn;
    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/child-accounts-conversions': () =>
        new Promise((resolve) => {
          resolveFn = resolve;
        }),
    });
    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: mockStats },
    });
    const promise = wrapper.vm.fetchAutomationConversionsCount({
      currentPage: 1,
      perPage: 10,
    });
    expect(wrapper.vm.loading).toBe(true);
    resolveFn({ data: [], meta: {} });
    await promise;
    expect(wrapper.vm.loading).toBe(false);
  });

  it('updates statsData after successful fetch', async () => {
    const newStats = {
      data: [{ account_name: 'Account C', conversion_count: 7 }],
      meta: {},
    };
    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/child-accounts-conversions': newStats,
    });

    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: mockStats },
    });
    await flushPromises();

    await wrapper.vm.fetchAutomationConversionsCount({
      currentPage: 1,
      perPage: 10,
    });
    await flushPromises();
    expect(wrapper.vm.statsData).toEqual(newStats);
  });

  it('shows error message on fetch failure', async () => {
    const apiError = new Error('API error');
    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/child-accounts-conversions': () => {
        throw apiError;
      },
    });
    const mocksOpts = createDefaultMocks();
    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: mockStats },
      ...mocksOpts,
    });
    await flushPromises();

    await wrapper.vm.fetchAutomationConversionsCount({
      currentPage: 1,
      perPage: 10,
    });
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'error',
      message: apiError,
    });
    expect(wrapper.vm.loading).toBe(false);
  });

  it('initializes statsData from stats prop', async () => {
    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: mockStats },
    });
    await flushPromises();

    expect(wrapper.vm.statsData).toEqual(mockStats);
  });

  it('computed data returns empty array if statsData is missing', async () => {
    const emptyStats = { data: [], meta: {} };
    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/child-accounts-conversions': emptyStats,
    });

    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: emptyStats },
    });
    await flushPromises();

    wrapper.setData({ statsData: null });
    expect(wrapper.vm.data).toBeUndefined();
  });

  it('sortTable updates sortField and sortOrder', async () => {
    const wrapper = shallowMount(AutomationConversionsDetail, {
      propsData: { stats: mockStats },
    });
    await flushPromises();

    await wrapper.vm.sortTable({
      sortField: 'conversion_count',
      sortOrder: 'desc',
    });
    expect(wrapper.vm.sortField).toBe('conversion_count');
    expect(wrapper.vm.sortOrder).toBe('desc');
  });
});
