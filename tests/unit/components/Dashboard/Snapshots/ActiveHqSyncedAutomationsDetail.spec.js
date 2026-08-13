import { mount, shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import ActiveHqSyncedAutomationsDetail from '@/components/Dashboard/Snapshots/details/ActiveHqSyncedAutomationsDetail.vue';
import AutomationConversionsTable from '@/components/Dashboard/Snapshots/shared/Table.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');

describe('ActiveHqSyncedAutomationsDetail.vue', () => {
  let wrapper;

  const mockApiResponse = {
    data: [
      {
        name: 'Welcome Series',
        child_campaigns_count: 5,
      },
      {
        name: 'Retention Campaign',
        child_campaigns_count: 3,
      },
      {
        name: 'Onboarding Flow',
        child_campaigns_count: 8,
      },
    ],
    pagination: {
      total: 25,
      page_size: 10,
      last_page: 3,
      current_page: 1,
    },
  };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/synced-automations': mockApiResponse,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  const createWrapper = (shallow = false) => {
    const mountFn = shallow ? shallowMount : mount;
    const mocksOpts = createDefaultMocks();

    return mountFn(ActiveHqSyncedAutomationsDetail, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          AutomationConversionsTable: {
            template:
              '<div class="automation-conversions-table" @sort-changed="$emit(\'sort-changed\', $event)"></div>',
            props: ['headers', 'data', 'loading'],
          },
          'xpl-pagination': {
            template:
              '<div class="xpl-pagination" @pageChange="$emit(\'pageChange\', $event)"></div>',
            props: ['total-pages'],
          },
        },
      },
    });
  };

  describe('Component Initialization', () => {
    it('should render the component successfully', () => {
      wrapper = createWrapper(true);
      expect(wrapper.exists()).toBe(true);
    });

    it('should have correct initial data', () => {
      wrapper = createWrapper(true);

      expect(wrapper.vm.headers).toEqual([
        {
          key: 'name',
          label: 'Automation',
        },
        {
          key: 'child_campaigns_count',
          label: 'Number of Child Accounts',
        },
      ]);
      expect(wrapper.vm.sortField).toBeNull();
      expect(wrapper.vm.sortOrder).toBeNull();
      expect(wrapper.vm.page).toBe(1);
      expect(wrapper.vm.loading).toBe(true);
      expect(wrapper.vm.statsData).toBeNull();
      expect(wrapper.vm.stats).toBeNull();
    });

    it('should call fetchSyncedAutomationsWithChildAccounts on created', () => {
      const fetchSpy = jest.spyOn(
        ActiveHqSyncedAutomationsDetail.methods,
        'fetchSyncedAutomationsWithChildAccounts'
      );
      wrapper = createWrapper(true);

      expect(fetchSpy).toHaveBeenCalledWith({
        sortField: null,
        sortOrder: null,
        currentPage: 1,
        perPage: 10,
      });
    });
  });

  describe('Data Fetching', () => {
    it('loads synced automations via authAxios on mount with paginated response shape', async () => {
      wrapper = createWrapper(true);
      await nextTick();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/campaigns/synced-automations',
        {
          params: {
            page: 1,
            limit: 10,
            sort: undefined,
          },
        }
      );
      expect(wrapper.vm.statsData).toEqual(mockApiResponse);
      expect(wrapper.vm.statsData.data[0]).toEqual(
        expect.objectContaining({
          name: 'Welcome Series',
          child_campaigns_count: 5,
        })
      );
    });

    it('calls authAxios with sort params when sorting', async () => {
      wrapper = createWrapper(true);
      await flushPromises();
      jest.clearAllMocks();

      await wrapper.vm.fetchSyncedAutomationsWithChildAccounts({
        currentPage: 2,
        perPage: 10,
        sortOrder: 'asc',
        sortField: 'name',
      });
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/campaigns/synced-automations',
        {
          params: {
            page: 2,
            limit: 10,
            sort: 'name_asc',
          },
        }
      );
    });
  });

  describe('Computed Properties', () => {
    beforeEach(async () => {
      wrapper = createWrapper(true);
      await flushPromises();
    });

    it('should transform statsData into table format in data computed property', () => {
      expect(wrapper.vm.data).toEqual([
        ['Welcome Series', 5],
        ['Retention Campaign', 3],
        ['Onboarding Flow', 8],
      ]);
    });

    it('should return empty array when statsData is null', async () => {
      wrapper.vm.statsData = null;
      await nextTick();

      expect(wrapper.vm.data).toEqual([]);
    });

    it('should show pagination when total exceeds page size', () => {
      expect(wrapper.vm.showPagination).toBe(true);
    });

    it('should hide pagination when total is less than or equal to page size', async () => {
      wrapper.vm.stats = {
        total: 5,
        page_size: 10,
      };
      await nextTick();

      expect(wrapper.vm.showPagination).toBe(false);
    });

    it('should hide pagination when total equals page size', async () => {
      wrapper.vm.stats = {
        total: 10,
        page_size: 10,
      };
      await nextTick();

      expect(wrapper.vm.showPagination).toBe(false);
    });
  });

  describe('Event Handling', () => {
    beforeEach(async () => {
      wrapper = createWrapper();
      await flushPromises();
      jest.clearAllMocks();
    });

    it('should handle page change events via authAxios', async () => {
      await wrapper.vm.handlePageChange({ detail: 2 });
      await flushPromises();

      expect(wrapper.vm.page).toBe(2);
      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/campaigns/synced-automations',
        {
          params: {
            page: 2,
            limit: 10,
            sort: undefined,
          },
        }
      );
    });

    it('should handle sort change events via authAxios', async () => {
      await wrapper.vm.sortTable({
        sortField: 'name',
        sortOrder: 'desc',
      });
      await flushPromises();

      expect(wrapper.vm.sortField).toBe('name');
      expect(wrapper.vm.sortOrder).toBe('desc');
      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/campaigns/synced-automations',
        {
          params: {
            page: 1,
            limit: 10,
            sort: 'name_desc',
          },
        }
      );
    });

    it('should emit sort-changed event from table component', async () => {
      const tableComponent = wrapper.findComponent(AutomationConversionsTable);
      tableComponent.vm.$emit('sort-changed', {
        sortField: 'child_campaigns_count',
        sortOrder: 'asc',
      });
      await nextTick();

      expect(wrapper.vm.sortField).toBe('child_campaigns_count');
      expect(wrapper.vm.sortOrder).toBe('asc');
    });
  });
});
