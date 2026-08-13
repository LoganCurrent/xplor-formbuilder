import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import SyncedSegments from '@/components/Contacts/ContactLists/SyncedSegments.vue';
import flushPromises from 'flush-promises';
import { nextTick } from 'vue';
import {
  setupIntegrationsAuthAxiosGet,
  resetIntegrationsAuthAxiosMocks,
} from 'tests/mock-data/auth-axios';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

// Mock child components
jest.mock('@/components/Contacts/ContactLists/SyncedSegmentsTable.vue', () => ({
  name: 'SyncedSegmentsTable',
  template: '<div data-testid="synced-segments-table"></div>',
  props: ['tableData', 'isLoading'],
}));

jest.mock('@/components/Campaigns/Campaign/Shared/PerPageLimit.vue', () => ({
  name: 'PerPageLimit',
  template: '<div data-testid="per-page-limit"></div>',
  props: ['options', 'perPage'],
}));

describe('SyncedSegments.vue - API Coverage', () => {
  let wrapper;

  const mockSyncedAccounts = [
    { id: 1, uuid: 'account-1', name: 'Child Account One' },
    { id: 2, uuid: 'account-2', name: 'Child Account Two' },
    { id: 3, uuid: 'account-3', name: 'Child Account Three' },
  ];

  const mockResponse = {
    child_accounts: mockSyncedAccounts,
    pagination: {
      total: 25,
      offset: 0,
    },
  };

  const defaultProps = {
    uuid: 'test-segment-uuid',
    syncProgressData: {
      isSegmentSyncing: false,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    setupIntegrationsAuthAxiosGet({
      'v2/segments/test-segment-uuid/synced-accounts': mockResponse,
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    resetIntegrationsAuthAxiosMocks();
  });

  const createWrapper = (propsOverrides = {}) => {
    return mount(SyncedSegments, {
      propsData: {
        ...defaultProps,
        ...propsOverrides,
      },
      ...createDefaultMocks(),
    });
  };

  describe('getSyncedAccountsForSegment', () => {
    it('calls getSyncedAccountsForSegment on mount with default params', async () => {
      wrapper = createWrapper();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/test-segment-uuid/synced-accounts',
        expect.objectContaining({
          params: expect.objectContaining({
            page: 1,
            limit: 10,
            sort: 'asc',
            sort_by: 'name',
            search: undefined,
          }),
        })
      );
    });

    it('loads synced accounts from API response', async () => {
      wrapper = createWrapper();
      await flushPromises();

      expect(wrapper.vm.syncedAccounts).toEqual(mockSyncedAccounts);
      expect(wrapper.vm.totalItems).toBe(25);
    });

    it('passes synced accounts to SyncedSegmentsTable component', async () => {
      wrapper = createWrapper();
      await flushPromises();

      const table = wrapper.findComponent({ name: 'SyncedSegmentsTable' });
      expect(table.exists()).toBe(true);
      expect(table.props('tableData')).toEqual(mockSyncedAccounts);
    });

    it('calls API with search parameter when accountsQuery changes', async () => {
      wrapper = createWrapper();
      await flushPromises();
      authAxios.get.mockClear();

      setupIntegrationsAuthAxiosGet({
        'v2/segments/test-segment-uuid/synced-accounts': {
          child_accounts: [mockSyncedAccounts[0]],
          pagination: { total: 1, offset: 0 },
        },
      });

      wrapper.vm.accountsQuery = 'Child One';
      await nextTick();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/test-segment-uuid/synced-accounts',
        expect.objectContaining({
          params: expect.objectContaining({
            search: 'Child One',
            page: 1, // Should reset to page 1 when searching
          }),
        })
      );
    });

    it('calls API with updated page when currentPage changes', async () => {
      wrapper = createWrapper();
      await flushPromises();
      authAxios.get.mockClear();

      wrapper.vm.currentPage = 2;
      await nextTick();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/test-segment-uuid/synced-accounts',
        expect.objectContaining({
          params: expect.objectContaining({
            page: 2,
          }),
        })
      );
    });

    it('calls API with updated limit when perPage changes', async () => {
      wrapper = createWrapper();
      await flushPromises();
      authAxios.get.mockClear();

      wrapper.vm.perPage = 15;
      await nextTick();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/test-segment-uuid/synced-accounts',
        expect.objectContaining({
          params: expect.objectContaining({
            limit: 15,
          }),
        })
      );
    });

    it('uses default sort parameters when sortOrder and sortField are undefined', async () => {
      wrapper = createWrapper();
      await flushPromises();

      // Verify that undefined values are converted to defaults
      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/test-segment-uuid/synced-accounts',
        expect.objectContaining({
          params: expect.objectContaining({
            sort: 'asc',
            sort_by: 'name',
          }),
        })
      );
    });

    it('shows loading state while fetching synced accounts', async () => {
      wrapper = createWrapper();
      
      // Check loading state is true initially
      expect(wrapper.vm.isSyncedAccountsLoading).toBe(true);
      
      await flushPromises();
      
      // Check loading state is false after data loads
      expect(wrapper.vm.isSyncedAccountsLoading).toBe(false);
    });

    it('passes loading state to SyncedSegmentsTable', async () => {
      wrapper = createWrapper();
      
      const table = wrapper.findComponent({ name: 'SyncedSegmentsTable' });
      expect(table.props('isLoading')).toBe(true);
      
      await flushPromises();
      
      expect(table.props('isLoading')).toBe(false);
    });

    it('calculates total pages correctly from pagination data', async () => {
      wrapper = createWrapper();
      await flushPromises();

      // totalItems = 25, perPage = 10
      // totalPages should be Math.ceil(25 / 10) = 3
      expect(wrapper.vm.totalPages).toBe(3);
    });

    it('handles different segment UUIDs', async () => {
      setupIntegrationsAuthAxiosGet({
        'v2/segments/different-segment-uuid/synced-accounts': mockResponse,
      });

      wrapper = createWrapper({
        uuid: 'different-segment-uuid',
      });
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/different-segment-uuid/synced-accounts',
        expect.any(Object)
      );
    });
  });

  describe('Error handling', () => {
    it('handles API errors gracefully', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      resetIntegrationsAuthAxiosMocks();
      authAxios.get.mockRejectedValueOnce(new Error('Failed to load synced accounts'));

      wrapper = createWrapper();
      await flushPromises();

      // Component should still render without crashing
      expect(wrapper.exists()).toBe(true);
      expect(wrapper.vm.isSyncedAccountsLoading).toBe(false);
      expect(wrapper.vm.syncedAccounts).toEqual([]);

      consoleErrorSpy.mockRestore();
    });

    it('sets loading state to false after error', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      resetIntegrationsAuthAxiosMocks();
      authAxios.get.mockRejectedValueOnce(new Error('API Error'));

      wrapper = createWrapper();
      
      expect(wrapper.vm.isSyncedAccountsLoading).toBe(true);
      
      await flushPromises();
      
      expect(wrapper.vm.isSyncedAccountsLoading).toBe(false);

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Pagination controls', () => {
    it('shows pagination controls when total items exceed perPage', async () => {
      wrapper = createWrapper();
      await flushPromises();

      // totalItems = 25, perPage = 10, so pagination should be visible
      const pagination = wrapper.find('[data-test-pagination]');
      expect(pagination.exists()).toBe(true);
    });

    it('hides pagination controls when total items are less than perPage', async () => {
      setupIntegrationsAuthAxiosGet({
        'v2/segments/test-segment-uuid/synced-accounts': {
          child_accounts: [mockSyncedAccounts[0]],
          pagination: {
            total: 5,
            offset: 0,
          },
        },
      });

      wrapper = createWrapper();
      await flushPromises();

      // totalItems = 5, perPage = 10, so pagination should be hidden
      const paginationContainer = wrapper.find('.bottom-controls');
      expect(paginationContainer.exists()).toBe(false);
    });
  });
});
