import { shallowMount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import SyncedSegments from '@/components/Contacts/ContactLists/SyncedSegments.vue';
import * as api from '@/api';
import { switchMembership } from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getSyncedAccountsForSegment: jest.fn(),
  switchMembership: jest.fn(),
}));

jest.mock('@/utils/router', () => ({
  buildAccountScopedHrefAfterSwitch: jest.fn(async (path) => path),
}));

describe('SyncedSegments.vue', () => {
  let wrapper;
  let mockSyncedAccounts;

  const createWrapper = (propsData = {}, options = {}) => {
    return shallowMount(SyncedSegments, {
      propsData: {
        uuid: 'test-uuid-123',
        syncProgressData: {
          isSegmentSyncing: false,
        },
        ...propsData,
      },
      ...createDefaultMocks({ state: {}, getters: { isHQ: true } }),
      stubs: {},
      ...options,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();

    mockSyncedAccounts = [
      {
        id: 1,
        name: 'Child Account 1',
        email: 'child1@example.com',
        status: 'active',
        created_at: '2023-01-01 10:00:00',
        contact_list: {
          uuid: 'segment-uuid-1',
        },
      },
      {
        id: 2,
        name: 'Child Account 2',
        email: 'child2@example.com',
        status: 'inactive',
        created_at: '2023-01-02 11:00:00',
        contact_list: {
          uuid: 'segment-uuid-2',
        },
      },
      {
        id: 3,
        name: 'Child Account 3',
        email: 'child3@example.com',
        status: 'active',
        created_at: '2023-01-03 12:00:00',
        contact_list: {
          uuid: 'segment-uuid-3',
        },
      },
    ];

    api.getSyncedAccountsForSegment.mockResolvedValue({
      child_accounts: mockSyncedAccounts,
      pagination: {
        total: 3,
        offset: 1,
      },
    });

    setupIntegrationsAuthAxiosGet({
      'v2/segments/test-uuid-123/sync-segment-in-progress': { count: 0 },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  describe('Component Rendering', () => {
    it('renders when has synced segments', () => {
      wrapper = createWrapper();
      expect(wrapper.exists()).toBe(true);
      expect(wrapper.find('.synced-segments').exists()).toBe(true);
    });

    it('renders search container', () => {
      wrapper = createWrapper();
      expect(wrapper.find('.search-container').exists()).toBe(true);
      expect(wrapper.findComponent({ name: 'XplSearch' }).exists()).toBe(true);
    });

    it('renders table container', () => {
      wrapper = createWrapper();
      expect(wrapper.find('.table-container').exists()).toBe(true);
    });
  });

  describe('Data Loading', () => {
    it('calls getSyncedAccountsForSegment on component creation', () => {
      wrapper = createWrapper();
      expect(api.getSyncedAccountsForSegment).toHaveBeenCalledWith(
        'test-uuid-123',
        1,
        10,
        '',
        undefined,
        undefined
      );
    });

    it('sets loading state correctly during API call', async () => {
      api.getSyncedAccountsForSegment.mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  child_accounts: mockSyncedAccounts,
                  pagination: { total: 3, offset: 1 },
                }),
              100
            )
          )
      );

      wrapper = createWrapper();
      expect(wrapper.vm.isSyncedAccountsLoading).toBe(true);

      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(wrapper.vm.isSyncedAccountsLoading).toBe(false);
    });

    it('updates data when API call succeeds', async () => {
      wrapper = createWrapper();
      await nextTick();

      expect(wrapper.vm.syncedAccounts).toEqual(mockSyncedAccounts);
      expect(wrapper.vm.totalItems).toBe(3);
      expect(wrapper.vm.lastPage).toBe(1);
    });
  });

  describe('Search Functionality', () => {
    it('calls API with search query when accountsQuery changes', async () => {
      wrapper = createWrapper();
      await nextTick();

      wrapper.setData({ accountsQuery: 'test search' });
      await nextTick();

      expect(api.getSyncedAccountsForSegment).toHaveBeenCalledWith(
        'test-uuid-123',
        1,
        10,
        'test search',
        undefined,
        undefined
      );
    });
  });

  describe('Pagination', () => {
    it('calls API with correct page when currentPage changes', async () => {
      wrapper = createWrapper();
      await nextTick();

      wrapper.setData({ currentPage: 2 });
      await nextTick();

      expect(api.getSyncedAccountsForSegment).toHaveBeenCalledWith(
        'test-uuid-123',
        2,
        10,
        '',
        undefined,
        undefined
      );
    });

    it('calls API with correct perPage when perPage changes', async () => {
      wrapper = createWrapper();
      await nextTick();

      wrapper.setData({ perPage: 5 });
      await nextTick();

      expect(api.getSyncedAccountsForSegment).toHaveBeenCalledWith(
        'test-uuid-123',
        1,
        5,
        '',
        undefined,
        undefined
      );
    });

    it('handles limit change correctly', async () => {
      wrapper = createWrapper();
      await nextTick();

      wrapper.vm.changeLimit(15);
      expect(wrapper.vm.perPage).toBe(15);
    });
  });

  describe('Switch Account Functionality', () => {
    beforeEach(() => {
      delete window.location;
      window.location = { href: '' };

      const mocksOpts = createDefaultMocks();
      wrapper = createWrapper({}, mocksOpts);
    });

    it('handles switchAccount event from SyncedSegmentsTable', async () => {
      const switchAccountSpy = jest.spyOn(wrapper.vm, 'switchAccount');

      await nextTick();

      const syncedSegmentsTable = wrapper.findComponent({
        name: 'SyncedSegmentsTable',
      });
      expect(syncedSegmentsTable.exists()).toBe(true);

      const eventPayload = {
        accountId: 123,
        segmentUuid: 'test-segment-uuid',
      };

      syncedSegmentsTable.vm.$emit('switchAccount', eventPayload);
      await nextTick();

      expect(switchAccountSpy).toHaveBeenCalledWith(123, 'test-segment-uuid');
    });

    it('successfully switches account and redirects', async () => {
      const mockResponse = {
        message: 'Successfully switched account',
        redirect_url: '/contacts/lists/test-segment-uuid',
      };

      switchMembership.mockResolvedValue(mockResponse);

      await wrapper.vm.switchAccount(123, 'test-segment-uuid');

      expect(switchMembership).toHaveBeenCalledWith({
        account_id: 123,
        redirect_url: '/contacts/lists/test-segment-uuid',
      });

      expect(wrapper.vm.$store.dispatch).toHaveBeenCalledWith('refreshUser');
      expect(wrapper.vm.$message).toHaveBeenCalledWith({
        type: 'success',
        message: mockResponse,
      });
      expect(window.location.href).toBe('/contacts/lists/test-segment-uuid');
    });

    it('redirects to calendar when no redirect_url is provided', async () => {
      const mockResponse = {
        message: 'Successfully switched account',
        redirect_url: null,
      };

      switchMembership.mockResolvedValue(mockResponse);

      await wrapper.vm.switchAccount(123, 'test-segment-uuid');

      expect(switchMembership).toHaveBeenCalledWith({
        account_id: 123,
        redirect_url: '/contacts/lists/test-segment-uuid',
      });

      expect(wrapper.vm.$store.dispatch).toHaveBeenCalledWith('refreshUser');
      expect(wrapper.vm.$message).toHaveBeenCalledWith({
        type: 'success',
        message: mockResponse,
      });
      expect(window.location.href).toBe('/calendar');
    });

    it('handles switchAccount API error', async () => {
      const mockError = {
        message: 'Failed to switch account',
      };

      switchMembership.mockRejectedValue(mockError);

      await wrapper.vm.switchAccount(123, 'test-segment-uuid');

      expect(switchMembership).toHaveBeenCalledWith({
        account_id: 123,
        redirect_url: '/contacts/lists/test-segment-uuid',
      });

      expect(wrapper.vm.$message).toHaveBeenCalledWith({
        type: 'error',
        message: { message: 'Failed to switch account' },
      });
      expect(wrapper.vm.$store.dispatch).not.toHaveBeenCalled();
      expect(window.location.href).toBe('');
    });

    it('sets and clears loading state during account switch', async () => {
      const mockResponse = {
        message: 'Successfully switched account',
        redirect_url: '/contacts/lists/test-segment-uuid',
      };

      let resolveSwitch;
      const switchPromise = new Promise((resolve) => {
        resolveSwitch = resolve;
      });

      switchMembership.mockReturnValue(switchPromise);

      const switchPromise2 = wrapper.vm.switchAccount(123, 'test-segment-uuid');

      expect(wrapper.vm.switchLoading).toBe(true);

      resolveSwitch(mockResponse);
      await switchPromise2;

      expect(wrapper.vm.switchLoading).toBe(false);
    });
  });

  describe('Polling Loading State', () => {
    it('hides search when pollingLoading is true', async () => {
      wrapper = createWrapper();
      await nextTick();

      await wrapper.setData({ pollingLoading: true });
      await nextTick();

      const searchComponent = wrapper.findComponent({ name: 'XplSearch' });
      expect(searchComponent.exists()).toBe(false);
    });

    it('refetches data when polling completes (count becomes 0)', async () => {
      const getSyncedAccountsSpy = jest.spyOn(
        api,
        'getSyncedAccountsForSegment'
      );

      // Mock syncSegmentInProgress to return non-zero count initially
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'v2/segments/test-uuid-123/sync-segment-in-progress': { count: 1 },
      });

      wrapper = createWrapper({
        syncProgressData: {
          isSegmentSyncing: true,
        },
      });
      await nextTick();
      await nextTick(); // Wait for startPolling to complete

      // Initially pollingLoading should be true
      expect(wrapper.vm.pollingLoading).toBe(true);

      getSyncedAccountsSpy.mockClear();

      // Simulate polling completion (count becomes 0)
      setupIntegrationsAuthAxiosGet({
        'v2/segments/test-uuid-123/sync-segment-in-progress': { count: 0 },
      });

      // Trigger fetchInProgressQueue manually to simulate polling completion
      await wrapper.vm.fetchInProgressQueue();
      await nextTick();

      expect(getSyncedAccountsSpy).toHaveBeenCalledWith(
        'test-uuid-123',
        1,
        10,
        '',
        undefined,
        undefined
      );
      expect(wrapper.vm.pollingLoading).toBe(false);
    });

    it('sets pollingLoading when syncProgressData.isSegmentSyncing is true', async () => {
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'v2/segments/test-uuid-123/sync-segment-in-progress': { count: 1 },
      });

      wrapper = createWrapper({
        syncProgressData: {
          isSegmentSyncing: true,
        },
      });
      await nextTick();
      await nextTick(); // Wait for watcher to complete

      expect(wrapper.vm.pollingLoading).toBe(true);
    });
  });
});
