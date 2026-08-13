import { mount, shallowMount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import LandingPagesDetail from '@/components/Dashboard/Snapshots/details/LandingPagesDetail.vue';
import AutomationConversionsTable from '@/components/Dashboard/Snapshots/shared/Table.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
const mockFilters = {
  prettyCurrency: jest.fn((val) => `$${val}`),
};

describe('LandingPagesDetail.vue', () => {
  let wrapper;

  const mockApiResponse = {
    data: [
      {
        account_name: 'Test Account 1',
        daily_sales_amount: 150.5,
      },
      {
        account_name: 'Test Account 2',
        daily_sales_amount: 275.25,
      },
      {
        account_name: 'Test Account 3',
        daily_sales_amount: 89.99,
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
      'checkout-flows/child-accounts-daily-sales': mockApiResponse,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
    wrapper.unmount();
  });

  const createWrapper = (shallow = false) => {
    const mountFn = shallow ? shallowMount : mount;
    const mocksOpts = createDefaultMocks({}, { $filters: mockFilters });

    return mountFn(LandingPagesDetail, {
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
              '<div class="xpl-pagination" data-test-pagination @pageChange="$emit(\'pageChange\', $event)"></div>',
            props: ['totalPages'],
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
          key: 'account_name',
          label: 'Child Account',
        },
        {
          key: 'daily_sales_amount',
          label: 'Landing Page Sales',
        },
      ]);
      expect(wrapper.vm.sortField).toBe('account_name');
      expect(wrapper.vm.sortOrder).toBe('asc');
      expect(wrapper.vm.page).toBe(1);
      expect(wrapper.vm.loading).toBe(true);
      expect(wrapper.vm.statsData).toBeNull();
      expect(wrapper.vm.stats).toBeNull();
    });

    it('should call fetchChildAccountsDailyLandingPageSales on created', () => {
      const fetchSpy = jest.spyOn(
        LandingPagesDetail.methods,
        'fetchChildAccountsDailyLandingPageSales'
      );
      wrapper = createWrapper(true);

      expect(fetchSpy).toHaveBeenCalledWith({
        sortField: 'account_name',
        sortOrder: 'asc',
        currentPage: 1,
        perPage: 10,
      });
    });
  });

  describe('Data Fetching', () => {
    it('should call API with correct parameters when sorting', async () => {
      wrapper = createWrapper(true);

      jest.clearAllMocks();

      await wrapper.vm.fetchChildAccountsDailyLandingPageSales({
        currentPage: 2,
        perPage: 10,
        sortOrder: 'desc',
        sortField: 'daily_sales_amount',
      });

      expect(authAxios.get).toHaveBeenCalledWith(
        'checkout-flows/child-accounts-daily-sales',
        {
          params: {
            page: 2,
            limit: 10,
            sort_field: 'daily_sales_amount',
            order: 'desc',
          },
        }
      );
    });

    it('should handle API errors gracefully', async () => {
      const errorMessage = 'API Error occurred';
      const apiError = new Error(errorMessage);
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockRejectedValueOnce(apiError);

      wrapper = createWrapper(true);
      jest.clearAllMocks();

      await wrapper.vm.fetchChildAccountsDailyLandingPageSales({
        currentPage: 1,
        perPage: 10,
        sortOrder: 'asc',
        sortField: 'account_name',
      });

      expect(wrapper.vm.$message).toHaveBeenCalledWith({
        type: 'error',
        message: apiError,
      });
    });

    it('should set loading state correctly during API calls', async () => {
      wrapper = createWrapper(true);

      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementationOnce(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  data: mockApiResponse,
                  status: 200,
                  statusText: 'OK',
                  headers: {},
                  config: {},
                }),
              100
            )
          )
      );

      const fetchPromise = wrapper.vm.fetchChildAccountsDailyLandingPageSales({
        currentPage: 1,
        perPage: 10,
        sortOrder: 'asc',
        sortField: 'account_name',
      });

      expect(wrapper.vm.loading).toBe(true);

      await fetchPromise;

      expect(wrapper.vm.loading).toBe(false);
    });
  });

  describe('Computed Properties', () => {
    beforeEach(async () => {
      wrapper = createWrapper(true);
    });

    it('should transform statsData into table format in data computed property', () => {
      expect(wrapper.vm.data).toEqual([
        ['Test Account 1', '$150.5'],
        ['Test Account 2', '$275.25'],
        ['Test Account 3', '$89.99'],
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
      jest.clearAllMocks();
    });

    it('should handle page change events', async () => {
      const newPage = 2;
      const pageChangeEvent = { detail: newPage };

      await wrapper.vm.handlePageChange(pageChangeEvent);

      expect(wrapper.vm.page).toBe(newPage);
      expect(authAxios.get).toHaveBeenCalledWith(
        'checkout-flows/child-accounts-daily-sales',
        {
          params: {
            page: newPage,
            limit: 10,
            sort_field: 'account_name',
            order: 'asc',
          },
        }
      );
    });

    it('should handle sort change events', async () => {
      const sortEvent = {
        sortField: 'daily_sales_amount',
        sortOrder: 'desc',
      };

      await wrapper.vm.sortTable(sortEvent);

      expect(wrapper.vm.sortField).toBe('daily_sales_amount');
      expect(wrapper.vm.sortOrder).toBe('desc');
      expect(authAxios.get).toHaveBeenCalledWith(
        'checkout-flows/child-accounts-daily-sales',
        {
          params: {
            page: 1,
            limit: 10,
            sort_field: 'daily_sales_amount',
            order: 'desc',
          },
        }
      );
    });

    it('should emit sort-changed event from table component', async () => {
      const tableComponent = wrapper.findComponent(AutomationConversionsTable);
      const sortEvent = {
        sortField: 'daily_sales_amount',
        sortOrder: 'asc',
      };

      tableComponent.vm.$emit('sort-changed', sortEvent);
      await nextTick();

      expect(wrapper.vm.sortField).toBe('daily_sales_amount');
      expect(wrapper.vm.sortOrder).toBe('asc');
    });
  });

  describe('Component Integration', () => {
    beforeEach(async () => {
      wrapper = createWrapper();
      await nextTick();
      await nextTick();
    });

    it('should pass correct props to AutomationConversionsTable', async () => {
      const tableComponent = wrapper.findComponent(AutomationConversionsTable);

      expect(tableComponent.props('headers')).toEqual([
        {
          key: 'account_name',
          label: 'Child Account',
        },
        {
          key: 'daily_sales_amount',
          label: 'Landing Page Sales',
        },
      ]);
      expect(tableComponent.props('data')).toEqual([
        ['Test Account 1', '$150.5'],
        ['Test Account 2', '$275.25'],
        ['Test Account 3', '$89.99'],
      ]);
      expect(tableComponent.props('loading')).toBe(false);
    });

    it('should render pagination component when showPagination is true', async () => {
      expect(wrapper.vm.stats).toBeTruthy();
      expect(wrapper.vm.stats.last_page).toBe(3);

      const paginationComponent = wrapper.find('[data-test-pagination]');
      expect(paginationComponent.exists()).toBe(true);
    });
  });
});
