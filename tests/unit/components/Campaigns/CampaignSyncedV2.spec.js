import CampaignSyncedV2 from '@/components/Campaigns/Campaign/CampaignSyncedV2.vue';
import { shallowMount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPatch,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  switchMembership: jest.fn(),
  getCampaign: jest.fn(),
  syncChildCampaignV2: jest.fn(() =>
    Promise.resolve({ message: 'Sync successful' })
  ),
  campaignFranchiseeInProgress: jest.fn(),
  getCampaignAutoItemsV2: jest.fn().mockResolvedValue({
    content_items: [],
  }),
}));
describe('CampaignSyncedV2.vue', () => {
  let wrapper;
  let actions;
  let mocksOpts;

  const mockCampaign = {
    id: 12345,
    name: 'Test Campaign',
    uuid: 'test-uuid',
    is_archived: false,
  };
  const mockSyncedCampaigns = [
    {
      id: 151581,
      account_id: 12151,
      account_name: 'Xplor Growth-Dupont Circle',
      push_type: 'standard',
      updated_at: '2025-02-14 14:49:57',
      status: 'Draft',
      style: 'warning',
    },
    {
      id: 151,
      account_id: 512,
      account_name: 'Xplor Growth',
      push_type: 'standard',
      updated_at: '2025-02-14 14:49:57',
      status: 'Live',
      style: 'success',
    },
  ];

  const MOCKED_CAMPAIGN = {
    id: 62,
    uuid: '46700083-99bd-42e3-95f6-326c091fa4cc',
    name: 'Test Campaign',
    account_id: 4089,
    no_entry_rule: 0,
    no_goals: 0,
    no_exit_rule: 1,
    metadata: {
      contacts_expire: false,
      contacts_expire_days: null,
    },
    paused_at: null,
    turned_on_at: null,
    created_at: '2025-04-28 13:20:33',
    updated_at: '2025-04-28 13:23:35',
    deleted_at: null,
    description: null,
    is_archived: 0,
    rule_id: 295,
    enrollment_rule: {
      rule: [
        {
          condition: {
            name: 'Number of Visits',
            uuid: '6696ed9d-bacc-445e-a8fa-0866201ad53f',
            unique: false,
          },
          class_names: [],
          class_times: [],
          first_bound: 1,
          second_bound: 2,
          credit_options: [],
          visit_statuses: [],
          visit_locations: [],
          all_first_visits: true,
          count_comparison: 'atLeast',
          class_instructors: [],
          class_name_option: 'any',
          class_time_option: 'any',
          first_visit_value: 1,
          membership_options: [],
          visit_status_option: 'any',
          class_name_exclusion: 'any',
          class_time_exclusion: 'any',
          credit_types_checked: false,
          payment_option_option: 'any',
          visit_location_option: 'any',
          first_visit_comparison: 'withinTheNext',
          visit_status_exclusion: 'any',
          class_instructor_option: 'any',
          credit_option_exclusion: 'any',
          membership_types_checked: false,
          visit_location_exclusion: 'any',
          class_instructor_exclusion: 'any',
          membership_option_exclusion: 'any',
        },
      ],
      id: 295,
      count: 0,
      enrolled: null,
    },
    total_goal: 0,
    skipped: 0,
    sync_type: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/*/subaccounts': {
        campaigns: mockSyncedCampaigns,
        metadata: { total: mockSyncedCampaigns.length },
      },
      'accounts/children': { children: [] },
    });

    // Mock the interval methods
    jest.spyOn(global, 'setInterval').mockImplementation((cb) => {
      cb(); // Call the callback once immediately
      return 123; // Return a fake timer ID
    });

    jest.spyOn(global, 'clearInterval').mockImplementation(() => {});

    actions = {
      refreshUser: jest.fn().mockResolvedValue({}),
      deselectAllAccounts: jest.fn(),
      selectAllAccounts: jest.fn(),
      setAccounts: jest.fn(),
    };

    // Mock selected accounts for startSync to work (matches Vuex campaigns module shape)
    const selectedAccounts = {
      12151: true, // Using one of the account_ids from mockSyncedCampaigns
    };

    mocksOpts = createDefaultMocks(
      {
        state: {
          campaigns: {
            selectedAccounts,
            pageAccounts: mockSyncedCampaigns,
            allLoadedAccounts: mockSyncedCampaigns,
            lastSelectedSyncOption: 'rules_and_content',
          },
        },
      },
      {
        actions: { refreshUser: actions.refreshUser },
      }
    );
    mockStore = mocksOpts.mocks.$store;

    // Component uses namespaced getter; plain mock getters are not computed like Vuex
    Object.defineProperty(mockStore.getters, 'campaigns/selectedAccounts', {
      get() {
        return mockStore.state.campaigns?.selectedAccounts ?? {};
      },
      enumerable: true,
      configurable: true,
    });

    mockStore.dispatch.mockImplementation((type, payload) => {
      if (type === 'refreshUser') {
        return actions.refreshUser();
      }
      if (type === 'campaigns/setPageAccounts') {
        mockStore.state.campaigns.pageAccounts = payload;
      }
      if (type === 'campaigns/setAccounts') {
        mockStore.state.campaigns.allLoadedAccounts = payload;
      }
      return Promise.resolve();
    });

    // Mock API responses
    api.getCampaign.mockResolvedValue({ campaign: mockCampaign });

    // Create a component with selectionChangeCount and handleSelectionChange method
    const ComponentWithMethods = {
      extends: CampaignSyncedV2,
      data() {
        return {
          selectionChangeCount: 0,
        };
      },
      methods: {
        handleSelectionChange() {
          this.selectionChangeCount++;
        },
      },
    };

    const stubs = {
      CampaignSyncedBulk: true,
      XplPagination: true,
    };

    // Mount the component
    wrapper = shallowMount(ComponentWithMethods, {
      propsData: { uuid: 'test-uuid', campaign_prop: mockCampaign },
      ...mocksOpts,
      stubs,
      global: { ...mocksOpts.global, stubs },
    });
  });

  afterEach(() => {
    wrapper.unmount();
    jest.restoreAllMocks();
    jest.useRealTimers();
    jest.clearAllTimers();
    resetIntegrationsAuthAxiosMocks();
  });

  it('initializes correctly and renders main components', () => {
    expect(wrapper.exists()).toBeTruthy();
    expect(
      wrapper.findComponent({ name: 'CampaignSyncedBulk' }).exists()
    ).toBeTruthy();
    expect(wrapper.vm.campaign).toStrictEqual(mockCampaign);
  });

  it('handles campaign rendering based on archived status', async () => {
    // Default state (not archived)
    expect(wrapper.find('.campaign-not-archived').exists()).toBeTruthy();
    expect(wrapper.find('.campaign-archived').exists()).toBeFalsy();

    // Archived state
    wrapper.setData({ campaign: { ...mockCampaign, is_archived: true } });
    await nextTick();
    expect(wrapper.find('.campaign-archived').exists()).toBeTruthy();
    expect(wrapper.find('.campaign-not-archived').exists()).toBeFalsy();
  });

  it('starts sync process and makes API call', async () => {
    api.syncChildCampaignV2.mockImplementation(() =>
      Promise.resolve({ message: 'Sync successful' })
    );

    // Set up mock data with campaign_updated_at to ensure it's not unsynced
    const mockSyncedCampaignsWithUpdate = mockSyncedCampaigns.map(
      (campaign) => ({
        ...campaign,
        campaign_updated_at: '2025-02-14 14:49:57',
        push_type: 'standard', // Ensure push_type is set
      })
    );
    mockStore.state.campaigns.allLoadedAccounts = mockSyncedCampaignsWithUpdate;
    mockStore.state.campaigns.pageAccounts = mockSyncedCampaignsWithUpdate;

    // Set up component with the mock data
    wrapper.setData({
      filters: {
        sync_filter: 'rules_and_content',
        access_filter: null,
      },
    });

    const syncPromise = wrapper.vm.startSync();

    expect(wrapper.vm.syncing).toBe(true);

    // API should be called immediately
    expect(api.syncChildCampaignV2).toHaveBeenCalledWith(
      mockCampaign.id,
      expect.objectContaining({
        franchisee_ids: [12151], // The selected account ID
        push_type: null,
        sync_option: 'rules_and_content',
      })
    );

    await syncPromise;
  });

  it('does not show toast message after successful sync', async () => {
    api.syncChildCampaignV2.mockImplementation(() =>
      Promise.resolve({ message: 'Sync successful' })
    );

    const mockSyncedCampaignsWithUpdate = mockSyncedCampaigns.map(
      (campaign) => ({
        ...campaign,
        campaign_updated_at: '2025-02-14 14:49:57',
        push_type: 'standard', // Ensure push_type is set
      })
    );
    mockStore.state.campaigns.allLoadedAccounts = mockSyncedCampaignsWithUpdate;
    mockStore.state.campaigns.pageAccounts = mockSyncedCampaignsWithUpdate;

    wrapper.setData({
      filters: {
        sync_filter: 'rules_and_content',
        access_filter: null,
      },
    });

    await wrapper.vm.startSync();

    // Verify that no success toast is shown (sync uses $message({ type: 'success', ... }), not .success)
    expect(
      wrapper.vm.$message.mock.calls.filter(
        (call) => call[0]?.type === 'success'
      )
    ).toHaveLength(0);
  });

  it('fetches and processes data correctly', async () => {
    const dispatchSpy = jest.spyOn(wrapper.vm.$store, 'dispatch');

    await wrapper.vm.fetchSyncedCampaigns();
    expect(authAxios.get).toHaveBeenCalledWith(
      `v2/campaigns/${mockCampaign.id}/subaccounts`,
      {
        params: {
          page: 1,
          limit: 10,
          type: '',
          search: '',
          sort: '',
        },
      }
    );
    expect(wrapper.vm.synced_campaigns).toEqual(mockSyncedCampaigns);

    expect(dispatchSpy).toHaveBeenCalledWith(
      'campaigns/setPageAccounts',
      mockSyncedCampaigns
    );

    // Test pagination
    const newPage = 2;
    await wrapper.vm.handlePageChange(newPage);
    expect(wrapper.vm.currentPage).toBe(newPage);
    expect(authAxios.get).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        params: expect.objectContaining({ page: newPage }),
      })
    );
  });

  it('automatically calls startSync when filter value changes to non-null', () => {
    wrapper.vm.startSync = jest.fn();

    // Test with non-null value - should trigger startSync
    const mockFilter = { filterKey: 'sync_filter', value: 'rules_only' };
    wrapper.vm.handleSyncAction(mockFilter);

    // Verify filter was updated and startSync was called
    expect(wrapper.vm.filters.sync_filter).toBe('rules_only');
    expect(wrapper.vm.startSync).toHaveBeenCalledTimes(1);
  });

  it('does not call startSync when filter value is null', () => {
    wrapper.vm.startSync = jest.fn();

    // Test with null value - should NOT trigger startSync
    const mockFilter = { filterKey: 'sync_filter', value: null };
    wrapper.vm.handleSyncAction(mockFilter);

    // Verify filter was updated but startSync was not called
    expect(wrapper.vm.filters.sync_filter).toBeNull();
    expect(wrapper.vm.startSync).not.toHaveBeenCalled();
  });

  it('handles account switching', async () => {
    const accountId = 12345;
    const redirectCampaign = 'campaign-uuid';

    api.switchMembership.mockResolvedValue({
      message: 'Successfully switched',
      redirect_url: '/campaigns/new-url',
    });

    // Mock window.location
    const originalLocation = window.location;
    delete window.location;
    window.location = { href: jest.fn() };

    await wrapper.vm.switchAccount(accountId, redirectCampaign);
    expect(api.switchMembership).toHaveBeenCalledWith({
      account_id: accountId,
      redirect_url: `/campaigns/${redirectCampaign}`,
    });
    expect(actions.refreshUser).toHaveBeenCalled();

    window.location = originalLocation;
  });

  it('should render filter button', async () => {
    wrapper.setData({
      campaign: MOCKED_CAMPAIGN,
    });
    await nextTick();

    const filterButton = wrapper.find('[data-test-filter]');
    expect(filterButton.exists()).toBe(true);
  });

  it('subscribes to filter_type.changed and updates type', async () => {
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchSyncedCampaigns');

    wrapper.setData({
      campaign: MOCKED_CAMPAIGN,
    });
    await nextTick();

    EventBus.$emit('filter_type.changed', 'email');

    await nextTick();

    expect(wrapper.vm.type).toBe('email');
    expect(fetchSpy).toHaveBeenCalled();
  });

  it('handles selection changes from CampaignSyncedBulk component', async () => {
    wrapper.setData({ selectionChangeCount: 0 });

    wrapper.vm.handleSelectionChange();

    expect(wrapper.vm.selectionChangeCount).toBe(1);
  });

  it('tracks unsynced accounts status', async () => {
    // Initial state - synced account (has push_type and campaign_updated_at)
    mockStore.state.campaigns.allLoadedAccounts = [
      {
        id: 151581,
        account_id: 12151,
        account_name: 'Xplor Growth-Dupont Circle',
        push_type: 'standard',
        campaign_updated_at: '2025-02-14 14:49:57',
      },
    ];
    mockStore.state.campaigns.selectedAccounts = { 12151: true };
    wrapper.vm.checkForUnsyncedAccounts();
    await nextTick();
    expect(wrapper.vm.hasUnsyncedAccounts).toBe(false);

    // Test with null push_type
    mockStore.state.campaigns.allLoadedAccounts = [
      {
        id: 151581,
        account_id: 12151,
        account_name: 'Xplor Growth-Dupont Circle',
        push_type: null,
        campaign_updated_at: '2025-02-14 14:49:57',
      },
    ];
    wrapper.vm.checkForUnsyncedAccounts();
    await nextTick();
    expect(wrapper.vm.hasUnsyncedAccounts).toBe(true);

    // Test with non-null push_type but no campaign_updated_at
    mockStore.state.campaigns.allLoadedAccounts = [
      {
        id: 151581,
        account_id: 12151,
        account_name: 'Xplor Growth-Dupont Circle',
        push_type: 'standard',
        campaign_updated_at: null,
      },
    ];
    wrapper.vm.checkForUnsyncedAccounts();
    await nextTick();
    expect(wrapper.vm.hasUnsyncedAccounts).toBe(true);

    // Test with account not found in allLoadedAccounts
    mockStore.state.campaigns.selectedAccounts = { 99999: true };
    wrapper.vm.checkForUnsyncedAccounts();
    await nextTick();
    expect(wrapper.vm.hasUnsyncedAccounts).toBe(true);

    // Test with no selected accounts
    mockStore.state.campaigns.selectedAccounts = {};
    wrapper.vm.checkForUnsyncedAccounts();
    await nextTick();
    expect(wrapper.vm.hasUnsyncedAccounts).toBe(false);
  });

  it('renders the XplSearch component', () => {
    const searchComponent = wrapper.findComponent({ name: 'XplSearch' });
    expect(searchComponent.exists()).toBe(true);
  });

  it('passes search query to API when fetching campaigns', async () => {
    const searchQuery = 'specific campaign';
    wrapper.setData({ searchQuery });

    await wrapper.vm.fetchSyncedCampaigns();

    expect(authAxios.get).toHaveBeenCalledWith(
      `v2/campaigns/${mockCampaign.id}/subaccounts`,
      {
        params: expect.objectContaining({
          search: searchQuery,
          page: 1,
          limit: 10,
          type: '',
        }),
      }
    );
  });

  it('triggers search when searchQuery watcher is called', async () => {
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchSyncedCampaigns');

    expect(fetchSpy).toHaveBeenCalledTimes(0);

    wrapper.setData({ searchQuery: 'test search' });
    await nextTick();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('handles empty search query correctly', async () => {
    wrapper.setData({ searchQuery: 'initial search' });

    wrapper.setData({ searchQuery: '' });
    await wrapper.vm.fetchSyncedCampaigns();

    expect(authAxios.get).toHaveBeenCalledWith(
      `v2/campaigns/${mockCampaign.id}/subaccounts`,
      {
        params: expect.objectContaining({
          search: '',
          page: 1,
          limit: 10,
          type: '',
        }),
      }
    );
  });

  it('preserves search query when pagination changes', async () => {
    const searchQuery = 'persistent search';
    wrapper.setData({ searchQuery });

    await wrapper.vm.handlePageChange(2);

    expect(authAxios.get).toHaveBeenCalledWith(
      `v2/campaigns/${mockCampaign.id}/subaccounts`,
      {
        params: expect.objectContaining({
          search: searchQuery,
          page: 2,
          limit: 10,
          type: '',
        }),
      }
    );
  });

  it('does not render sync items modal by default', () => {
    expect(wrapper.find('[data-test-sync-items-modal]').exists()).toBe(false);
  });

  it('renders sync items modal when handleSyncAction is called with matching filter', async () => {
    // Set hasContentItems to true so the modal shows
    wrapper.setData({ hasContentItems: true });

    wrapper.vm.handleSyncAction({
      filterKey: 'sync_filter',
      value: 'rules_and_content',
    });
    await nextTick();

    expect(wrapper.find('[data-test-sync-items-modal]').exists()).toBe(true);
  });

  it('does not render sync items modal when hasContentItems is false and calls startSync directly', async () => {
    // Set hasContentItems to false
    wrapper.setData({ hasContentItems: false });
    wrapper.vm.startSync = jest.fn();

    wrapper.vm.handleSyncAction({
      filterKey: 'sync_filter',
      value: 'rules_and_content',
    });
    await nextTick();

    expect(wrapper.find('[data-test-sync-items-modal]').exists()).toBe(false);
    expect(wrapper.vm.startSync).toHaveBeenCalledTimes(1);
  });

  it('handles sync_items_modal.sync event correctly', async () => {
    const mockItems = [{ id: 1 }, { id: 2 }];

    EventBus.$emit('sync_items_modal.sync', { forSync: mockItems });
    await nextTick();

    expect(wrapper.vm.selectedItems).toEqual(mockItems);
    expect(wrapper.vm.showSyncItemsModal).toBe(false);
  });

  it('handles sync_items_modal.close event correctly', async () => {
    wrapper.setData({ showSyncItemsModal: true });
    EventBus.$emit('sync_items_modal.close');
    await nextTick();

    expect(wrapper.vm.showSyncItemsModal).toBe(false);
  });

  it('sets payload.item_ids correctly based on combined conditions', async () => {
    let capturedPayload;
    api.syncChildCampaignV2.mockImplementation((id, payload) => {
      capturedPayload = payload;
      return Promise.resolve({ message: 'Sync successful' });
    });

    // Test condition 1: !hasContentItems => should set null
    wrapper.setData({
      selectedItems: [1, 2, 3],
      selectedAllItems: false,
      hasContentItems: false,
      filters: { content_status_filter: null },
    });

    await wrapper.vm.startSync();
    expect(capturedPayload.item_ids).toBeNull();

    // Test condition 2: selectedAllItems => should set null
    wrapper.setData({
      selectedItems: [1, 2, 3],
      selectedAllItems: true,
      hasContentItems: true,
      filters: { content_status_filter: null },
    });

    await wrapper.vm.startSync();
    expect(capturedPayload.item_ids).toBeNull();

    // Test condition 3: content_status_filter === 'rules_and_content' => should set null
    wrapper.setData({
      selectedItems: [1, 2, 3],
      selectedAllItems: false,
      hasContentItems: true,
      filters: { content_status_filter: 'rules_and_content' },
    });

    await wrapper.vm.startSync();
    expect(capturedPayload.item_ids).toBeNull();

    // Test when none of the conditions are true => should set selectedItems
    wrapper.setData({
      selectedItems: [1, 2, 3],
      selectedAllItems: false,
      hasContentItems: true,
      filters: { content_status_filter: null },
    });

    await wrapper.vm.startSync();
    expect(capturedPayload.item_ids).toEqual([1, 2, 3]);
  });

  it('if no content items exist, item_ids is null', async () => {
    wrapper.setData({ hasContentItems: false });

    // Mock the API call to capture the payload
    api.syncChildCampaignV2.mockImplementation((payload) => {
      expect(payload.item_ids).toBeNull();
      return Promise.resolve({ message: 'Sync successful' });
    });

    await wrapper.vm.startSync();

    expect(api.syncChildCampaignV2).toHaveBeenCalledTimes(1);
  });

  it('sets push_type to sync_lock only when at least one selected campaign has null push_type', async () => {
    let capturedPayload;
    api.syncChildCampaignV2.mockImplementation((id, payload) => {
      capturedPayload = payload;
      return Promise.resolve({ message: 'Sync successful' });
    });

    // Create two campaigns with null push_type
    const mockCampaignsWithNullPushType = [
      {
        id: 151581,
        account_id: 12151,
        account_name: 'Xplor Growth-Selected',
        push_type: null,
        campaign_updated_at: null,
        updated_at: '2025-02-14 14:49:57',
        status: 'Draft',
      },
      {
        id: 151582,
        account_id: 99999,
        account_name: 'Xplor Growth-Not Selected',
        push_type: null,
        campaign_updated_at: null,
        updated_at: '2025-02-14 14:49:57',
        status: 'Draft',
      },
    ];

    // Set up the store with only account 12151 selected
    mockStore.state.campaigns.selectedAccounts = { 12151: true };
    mockStore.state.campaigns.allLoadedAccounts = mockCampaignsWithNullPushType;
    mockStore.state.campaigns.pageAccounts = mockCampaignsWithNullPushType;

    // Set up component with the mock data
    wrapper.setData({
      filters: { access_filter: null },
    });

    await wrapper.vm.startSync();

    // Should set push_type to standard because the selected account has null push_type
    expect(capturedPayload.push_type).toBe('sync_lock');

    // Now set up with all franchisees NOT being selected and with campaign_updated_at
    const mockSyncedCampaign = {
      id: 54321,
      account_id: 54321,
      account_name: 'Xplor Growth-Other',
      push_type: 'standard',
      campaign_updated_at: '2025-02-14 14:49:57',
      updated_at: '2025-02-14 14:49:57',
      status: 'Draft',
    };

    mockStore.state.campaigns.selectedAccounts = { 54321: true };
    mockStore.state.campaigns.allLoadedAccounts = [mockSyncedCampaign];
    mockStore.state.campaigns.pageAccounts = [mockSyncedCampaign];

    // Set up component with the mock data
    wrapper.setData({
      filters: { access_filter: null },
    });

    // Call checkForUnsyncedAccounts to update hasUnsyncedAccounts based on new data
    wrapper.vm.checkForUnsyncedAccounts();

    await wrapper.vm.startSync();

    // Should NOT set push_type to standard because no selected account has null push_type
    expect(capturedPayload.push_type).toBeNull();
  });

  it('checks for unsynced accounts using allLoadedAccounts', async () => {
    const mockCampaigns = [
      {
        id: 151581,
        account_id: 12151,
        account_name: 'Xplor Growth-Selected',
        push_type: null,
        campaign_updated_at: null,
        updated_at: '2025-02-14 14:49:57',
        status: 'Draft',
      },
      {
        id: 151582,
        account_id: 99999,
        account_name: 'Xplor Growth-Not Selected',
        push_type: 'standard',
        campaign_updated_at: '2025-02-14 14:49:57',
        updated_at: '2025-02-14 14:49:57',
        status: 'Draft',
      },
    ];

    // Set up the store with only account 12151 selected
    mockStore.state.campaigns.selectedAccounts = { 12151: true };
    mockStore.state.campaigns.allLoadedAccounts = mockCampaigns;

    wrapper.vm.checkForUnsyncedAccounts();
    expect(wrapper.vm.hasUnsyncedAccounts).toBe(true);

    // Test with a synced account
    mockStore.state.campaigns.selectedAccounts = { 99999: true };
    wrapper.vm.checkForUnsyncedAccounts();
    expect(wrapper.vm.hasUnsyncedAccounts).toBe(false);
  });

  it('starts polling and stops when count is 0', async () => {
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchSyncedCampaigns');

    const pollSpy = jest
      .spyOn(api, 'campaignFranchiseeInProgress')
      .mockResolvedValueOnce({ count: 2 })
      .mockResolvedValueOnce({ count: 0 });

    jest.useFakeTimers();

    // Call startPolling manually
    wrapper.vm.startPolling();

    expect(wrapper.vm.pollingLoading).toBe(true);
    //3 times because of initial call from watch
    expect(api.campaignFranchiseeInProgress).toHaveBeenCalledTimes(3);
    //
    await jest.advanceTimersByTime(3000);
    await flushPromises();

    expect(api.campaignFranchiseeInProgress).toHaveBeenCalledTimes(4);

    // Wait for all promises to resolve (fetching accounts)
    await flushPromises();
    await nextTick();

    expect(wrapper.vm.pollingLoading).toBe(false);
    expect(wrapper.vm.pollingInterval).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(pollSpy).toHaveBeenCalledTimes(4);
    jest.useRealTimers();
  });

  describe('sync progress feedback', () => {
    it('shows the progress banner only while a sync is actively running', async () => {
      wrapper.setData({
        pollingLoading: false,
        syncInProgressTotal: 0,
        syncInProgressRemaining: 0,
      });
      await nextTick();
      expect(wrapper.vm.showSyncProgress).toBe(false);
      expect(wrapper.find('[data-test-sync-progress]').exists()).toBe(false);

      wrapper.setData({
        pollingLoading: true,
        syncInProgressTotal: 60,
        syncInProgressRemaining: 15,
      });
      await nextTick();
      expect(wrapper.vm.showSyncProgress).toBe(true);
      expect(wrapper.find('[data-test-sync-progress]').exists()).toBe(true);
    });

    it('maps remaining/total counts to the PollingProgress status shape', async () => {
      wrapper.setData({
        syncInProgressTotal: 60,
        syncInProgressRemaining: 15,
      });
      await nextTick();

      const status = wrapper.vm.syncPollingStatus;
      expect(status.total).toHaveLength(60);
      expect(status.success).toHaveLength(45);
      expect(status.failed).toHaveLength(0);
      expect(status.completed_at).toBeNull();
    });

    it('never reports more completed than the known total', async () => {
      wrapper.setData({
        syncInProgressTotal: 5,
        syncInProgressRemaining: 10,
      });
      await nextTick();

      expect(wrapper.vm.syncPollingStatus.success).toHaveLength(0);
    });

    it('tracks remaining and total locations while polling the queue', async () => {
      wrapper.setData({
        campaignId: mockCampaign.id,
        totalItems: 2,
        syncInProgressTotal: 0,
        syncInProgressRemaining: 0,
        syncWasInProgress: false,
      });

      api.campaignFranchiseeInProgress.mockResolvedValueOnce({ count: 3 });

      await wrapper.vm.fetchInProgressQueue();
      await flushPromises();

      expect(wrapper.vm.syncInProgressRemaining).toBe(3);
      expect(wrapper.vm.syncInProgressTotal).toBe(3);
      expect(wrapper.vm.syncWasInProgress).toBe(true);
    });

    it('grows the total when the queue is larger than the initial estimate', async () => {
      wrapper.setData({
        campaignId: mockCampaign.id,
        totalItems: 2,
        syncInProgressTotal: 2,
        syncInProgressRemaining: 2,
        syncWasInProgress: true,
      });

      api.campaignFranchiseeInProgress.mockResolvedValueOnce({ count: 5 });

      await wrapper.vm.fetchInProgressQueue();
      await flushPromises();

      expect(wrapper.vm.syncInProgressTotal).toBe(5);
      expect(wrapper.vm.syncInProgressRemaining).toBe(5);
    });

    it('confirms completion and resets progress when the queue drains', async () => {
      wrapper.setData({
        campaignId: mockCampaign.id,
        totalItems: 2,
        syncInProgressTotal: 3,
        syncInProgressRemaining: 1,
        syncWasInProgress: true,
      });

      api.campaignFranchiseeInProgress.mockResolvedValueOnce({ count: 0 });

      await wrapper.vm.fetchInProgressQueue();
      await flushPromises();

      expect(wrapper.vm.syncInProgressTotal).toBe(0);
      expect(wrapper.vm.syncInProgressRemaining).toBe(0);
      expect(wrapper.vm.syncWasInProgress).toBe(false);
      expect(wrapper.vm.$message).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'success' })
      );
    });

    it('does not confirm completion when no sync was in progress', async () => {
      wrapper.setData({
        campaignId: mockCampaign.id,
        totalItems: 2,
        syncInProgressTotal: 0,
        syncInProgressRemaining: 0,
        syncWasInProgress: false,
      });

      api.campaignFranchiseeInProgress.mockResolvedValueOnce({ count: 0 });

      await wrapper.vm.fetchInProgressQueue();
      await flushPromises();

      const successCalls = wrapper.vm.$message.mock.calls.filter(
        (call) => call[0]?.type === 'success'
      );
      expect(successCalls).toHaveLength(0);
    });

    it('does not fire a premature completion toast when a zero poll arrives before work is observed', async () => {
      // Simulates a sync that has just been seeded (banner visible) but where a
      // stale or pre-queue poll returns 0 before any in-progress work is seen.
      wrapper.setData({
        campaignId: mockCampaign.id,
        totalItems: 2,
        syncInProgressTotal: 60,
        syncInProgressRemaining: 60,
        syncWasInProgress: false,
      });

      api.campaignFranchiseeInProgress.mockResolvedValueOnce({ count: 0 });

      await wrapper.vm.fetchInProgressQueue();
      await flushPromises();

      const successCalls = wrapper.vm.$message.mock.calls.filter(
        (call) => call[0]?.type === 'success'
      );
      expect(successCalls).toHaveLength(0);
      expect(wrapper.vm.syncInProgressTotal).toBe(0);
    });
  });

  describe('handleSortChange', () => {
    beforeEach(() => {
      jest.spyOn(global, 'setInterval').mockImplementation((cb) => {
        cb();
        return 123;
      });
      jest.spyOn(global, 'clearInterval').mockImplementation(() => {});
    });

    it('sets sortOrder to "asc" when order is "ascending"', async () => {
      const fetchSpy = jest.spyOn(wrapper.vm, 'fetchSyncedCampaigns');

      wrapper.vm.handleSortChange({ order: 'ascending', prop: 'account_name' });

      expect(wrapper.vm.sortOrder).toBe('asc');
      expect(wrapper.vm.sortField).toBe('account_name');
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it('sets sortOrder to "desc" when order is "descending"', async () => {
      const fetchSpy = jest.spyOn(wrapper.vm, 'fetchSyncedCampaigns');

      wrapper.vm.handleSortChange({ order: 'descending', prop: 'updated_at' });

      expect(wrapper.vm.sortOrder).toBe('desc');
      expect(wrapper.vm.sortField).toBe('updated_at');
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it('sets sortOrder to null when order is falsy', async () => {
      const fetchSpy = jest.spyOn(wrapper.vm, 'fetchSyncedCampaigns');

      wrapper.vm.handleSortChange({ order: null, prop: 'status' });

      expect(wrapper.vm.sortOrder).toBeNull();
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(authAxios.get).toHaveBeenCalledWith(
        `v2/campaigns/${mockCampaign.id}/subaccounts`,
        {
          params: {
            page: 1,
            limit: 10,
            type: '',
            search: '',
            sort: '',
          },
        }
      );
    });
  });

  describe('franchise campaign APIs via authAxios', () => {
    beforeEach(() => {
      setupIntegrationsAuthAxiosGet({
        'v2/campaigns/*/content-items': {
          content_items: [{ id: 1, title: 'Email 1' }],
        },
        'v2/campaigns/*/franchisee-in-progress': { count: 0 },
      });
      setupIntegrationsAuthAxiosPost({
        'campaigns/franchise/push': 'Campaign pushed',
        'campaigns/franchise/sync-changes': 'Changes synced',
      });
      setupIntegrationsAuthAxiosPatch({
        'v2/campaigns/*/sync-child': { message: 'Sync successful' },
      });
      api.syncChildCampaignV2.mockImplementation(
        jest.requireActual('@/api').syncChildCampaignV2
      );
      api.campaignFranchiseeInProgress.mockImplementation(
        jest.requireActual('@/api').campaignFranchiseeInProgress
      );
      api.getCampaignAutoItemsV2.mockImplementation(
        jest.requireActual('@/api').getCampaignAutoItemsV2
      );
    });

    it('syncs child campaign via authAxios when startSync runs', async () => {
      const mockSyncedCampaignsWithUpdate = mockSyncedCampaigns.map(
        (campaign) => ({
          ...campaign,
          campaign_updated_at: '2025-02-14 14:49:57',
          push_type: 'standard',
        })
      );
      mockStore.state.campaigns.allLoadedAccounts =
        mockSyncedCampaignsWithUpdate;
      mockStore.state.campaigns.pageAccounts = mockSyncedCampaignsWithUpdate;

      wrapper.setData({
        filters: {
          sync_filter: 'rules_and_content',
          access_filter: null,
        },
      });

      await wrapper.vm.startSync();
      await flushPromises();

      expect(authAxios.patch).toHaveBeenCalledWith(
        `v2/campaigns/${mockCampaign.id}/sync-child`,
        expect.objectContaining({
          franchisee_ids: [12151],
          sync_option: 'rules_and_content',
        })
      );
    });

    it('pushes campaign via authAxios when pushCampaign runs', async () => {
      wrapper.setData({
        campaign: mockCampaign,
        selected_franchisees: [12151],
        push_type: 'standard',
      });

      await wrapper.vm.pushCampaign();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('campaigns/franchise/push', {
        campaign_id: mockCampaign.id,
        franchisees: [12151],
        push_type: 'standard',
      });
      expect(wrapper.vm.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Campaign pushed',
      });
    });

    it('syncs franchise changes via authAxios when postSyncChanges runs', async () => {
      wrapper.setData({
        campaign: mockCampaign,
        synced_campaigns: [{ id: 151581 }],
      });

      await wrapper.vm.postSyncChanges('rules_and_content');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'campaigns/franchise/sync-changes',
        {
          sync_option: 'rules_and_content',
          franchise_campaign_id: mockCampaign.id,
          franchisee_campaign_ids: [151581],
        }
      );
      expect(wrapper.vm.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Changes synced',
      });
    });

    it('checks franchisee in progress via authAxios when fetchInProgressQueue runs', async () => {
      wrapper.setData({ campaignId: mockCampaign.id, totalItems: 1 });

      await wrapper.vm.fetchInProgressQueue();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        `v2/campaigns/${mockCampaign.id}/franchisee-in-progress`
      );
    });

    it('loads content items via authAxios when checkContentItems runs', async () => {
      wrapper.setData({ campaign: mockCampaign });

      await wrapper.vm.checkContentItems();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        `v2/campaigns/${mockCampaign.id}/content-items`
      );
      expect(wrapper.vm.hasContentItems).toBe(true);
    });
  });
});
