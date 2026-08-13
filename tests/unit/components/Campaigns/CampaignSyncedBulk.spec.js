import CampaignSyncedBulk from '@/components/Campaigns/Campaign/CampaignSyncedBulk.vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import { campaignsModule } from '@/store/modules/campaigns';
import { mount } from '@vue/test-utils';
import Vuex from 'vuex';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

const { SET_PAGE_ACCOUNTS } = campaignsModule.mutations;
const selectAllAccountsMock = jest.fn();
const deselectAccountMock = jest.fn();
const selectAccountMock = jest.fn();

const store = new Vuex.Store({
  getters: {},
  modules: {
    campaigns: {
      namespaced: true,
      actions: {
        selectAllAccounts: selectAllAccountsMock,
        deselectAllAccounts: jest.fn(),
        selectAccount: selectAccountMock,
        deselectAccount: deselectAccountMock,
      },
      state: {
        selectedAccounts: {},
        pageAccounts: [
          {
            id: 151581,
            uuid: '6aa9add7-39a0-4e0f-b11c-3941cc49b01c',
            name: 'Test Syncing Changes - Chris',
            turned_on_at: null,
            paused_at: null,
            account_name: 'Xplor Growth-Dupont Circle',
            account_id: 12151,
            push_type: 'standard',
            updated_at: '2025-02-14 14:49:57',
            campaign_updated_at: '2025-02-14 14:49:57',
            status: 'Draft',
            style: 'warning',
            campaign_status: 'Live',
            content_status: '5/10 live',
            content_style: 'Live',
            content_total_count: 10,
            content_live_count: 5,
            content_paused_count: 3,
            content_draft_count: 2,
          },
          {
            id: 151,
            uuid: '6aa9add7-39a0-4e0f-b11c-3941cc49b01c',
            name: 'Test ',
            turned_on_at: null,
            paused_at: null,
            account_name: 'Xplor Growth',
            account_id: 512,
            push_type: 'sync_unlock',
            updated_at: '2025-02-14 14:49:57',
            campaign_updated_at: '2025-02-14 14:49:57',
            status: 'Live',
            style: 'warning',
            campaign_status: 'Paused',
            content_status: '3/10 paused',
            content_style: 'Paused',
            content_total_count: 10,
            content_live_count: 0,
            content_paused_count: 3,
            content_draft_count: 7,
          },
          {
            id: 152,
            uuid: '6aa9add7-39a0-4e0f-b11c-3941cc49b01o',
            name: 'Test-2 ',
            turned_on_at: null,
            paused_at: null,
            account_name: 'Xplor East Hampton',
            account_id: 512,
            push_type: 'sync_lock',
            updated_at: '2025-02-14 14:49:57',
            campaign_updated_at: '2025-02-14 14:49:57',
            status: 'Paused',
            style: 'warning',
            campaign_status: 'Draft',
            content_status: 'Draft',
            content_style: 'Draft',
            content_total_count: 0,
            content_live_count: 0,
            content_paused_count: 0,
            content_draft_count: 0,
          },
        ],
        allLoadedAccounts: [
          {
            id: 151581,
            account_id: 12151,
            account_name: 'Xplor Growth-Dupont Circle',
            push_type: 'standard',
            campaign_updated_at: '2025-02-14 14:49:57',
          },
          {
            id: 151,
            account_id: 512,
            account_name: 'Xplor Growth',
            push_type: 'sync_unlock',
            campaign_updated_at: '2025-02-14 14:49:57',
          },
          {
            id: 152,
            account_id: 513,
            account_name: 'Xplor East Hampton',
            push_type: 'sync_lock',
            campaign_updated_at: '2025-02-14 14:49:57',
          },
        ],
      },
      getters: {
        selectedAccounts: (state) => state.selectedAccounts,
        selectedAccountsCount: (state) => {
          return Object.values(state.selectedAccounts).filter(Boolean).length;
        },
      },
    },
  },
});

describe('CampaignSyncedBulk.vue', () => {
  const propsData = {
    loading: false,
  };

  let wrapper;

  beforeEach(() => {
    const mountOptions = createDefaultMocks(
      {
        getters: {
          'campaigns/selectedAccountsCount': 0,
        },
      },
      {
        $store: store,
        $route: {
          query: {
            tab: 'Access Management',
          },
        },
      }
    );
    wrapper = mount(CampaignSyncedBulk, {
      ...mountOptions,
      propsData,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
    wrapper.unmount();
  });

  it('Renders properly from default state', () => {
    expect(wrapper.exists()).toBeTruthy();
  });

  it('Displays correct number of table rows', () => {
    const rows = wrapper.findAll('.bb-table-row');
    expect(rows.length).toBe(
      wrapper.vm.$store.state.campaigns.pageAccounts.length
    );
  });

  it('Displays all campaign data correctly', () => {
    const rows = wrapper.findAll('.bb-table-row');
    wrapper.vm.$store.state.campaigns.pageAccounts.forEach(
      (campaign, index) => {
        const row = rows.at(index);
        expect(row.text()).toContain(campaign.account_name);
        expect(row.text()).toContain(campaign.campaign_status);
        expect(row.text()).toContain(campaign.content_status);
      }
    );
  });

  it('Removes selected-row class when row is unselected', async () => {
    const spyOnDeselectAccount = jest.spyOn(wrapper.vm.$store, 'dispatch');

    const firstRowCheckbox = wrapper.find('.bb-table-row td:first-child input');
    await firstRowCheckbox.setChecked(true);
    await firstRowCheckbox.setChecked(false);
    const unselectedRow = wrapper.find('.bb-table-row.selected-row');
    expect(unselectedRow.exists()).toBeFalsy();
    expect(deselectAccountMock).toHaveBeenCalled();

    expect(spyOnDeselectAccount).toHaveBeenCalledWith(
      'campaigns/deselectAccount',
      12151
    );
  });

  it('Updates sort order when sorting changes', async () => {
    const headerCell = wrapper.find('.bb-table-header th:nth-child(2) .cell');
    await headerCell.trigger('click');
    await nextTick();
    expect(wrapper.vm.sortOrder).toBe('ascending');
  });

  it('Adds visual feedback to selected row', async () => {
    const spyOnSelectAccount = jest.spyOn(wrapper.vm.$store, 'dispatch');
    const firstRow = wrapper.find('.bb-table-row td:first-child input');

    await firstRow.setChecked(true);
    wrapper.vm.$store.state.campaigns.selectedAccounts = {
      12151: true,
    };
    await nextTick();

    const selectedRow = wrapper.find('.bb-table-row.selected-row');
    expect(selectedRow.exists()).toBe(true);

    expect(spyOnSelectAccount).toHaveBeenCalledWith(
      'campaigns/selectAccount',
      12151
    );
  });

  it('Adds visual feedback to all rows when isAllSelected is true', async () => {
    const dispatchSpy = jest.spyOn(wrapper.vm.$store, 'dispatch');
    const selectAllCheckbox = wrapper.find(
      '.bb-table-header th:first-child input'
    );
    await selectAllCheckbox.setChecked(true);

    const allTestAccounts = wrapper.vm.$store.state.campaigns.pageAccounts;
    const accountIds = allTestAccounts.map((acc) => acc.account_id);
    const selectedAccountsState = {};
    accountIds.forEach((id) => {
      selectedAccountsState[id] = true;
    });
    wrapper.vm.$store.state.campaigns.selectedAccounts = selectedAccountsState;

    await nextTick();

    const rows = wrapper.findAll('.bb-table-row.selected-row');
    expect(rows.length).toBe(allTestAccounts.length);

    // Check that 'campaigns/selectAccount' was dispatched for each account
    expect(dispatchSpy).toHaveBeenCalledTimes(allTestAccounts.length);
    allTestAccounts.forEach((account) => {
      expect(dispatchSpy).toHaveBeenCalledWith(
        'campaigns/selectAccount',
        account.account_id
      );
    });

    // Ensure the old selectAllAccounts action itself was not called
    expect(selectAllAccountsMock).not.toHaveBeenCalled();
  });

  describe('Bulk Action Bar Display Logic', () => {
    it('should not display bulk action bar when no accounts are selected', () => {
      wrapper.vm.$store.state.campaigns.selectedAccounts = {};
      expect(wrapper.vm.displayBulkActionBar).toBeFalsy();
    });

    it('should display bulk action bar when all accounts are selected', () => {
      const accountIds = wrapper.vm.$store.state.campaigns.pageAccounts.map(
        (acc) => acc.account_id
      );
      const selectedAccountsState = {};
      accountIds.forEach((id) => {
        selectedAccountsState[id] = true;
      });
      wrapper.vm.$store.state.campaigns.selectedAccounts =
        selectedAccountsState;
      expect(wrapper.vm.displayBulkActionBar).toBeTruthy();
    });

    it('should display bulk action bar when at least one unsynced account is selected', () => {
      wrapper.vm.$store.state.campaigns.selectedAccounts = {
        12151: true,
      };
      expect(wrapper.vm.displayBulkActionBar).toBeTruthy();
    });
  });

  describe('Content Status Pill Classes', () => {
    it('applies correct pill class for Live status', () => {
      const liveRow = wrapper.find('.bb-table-row');
      const ruleStatusPill = liveRow.findAll('.pill').at(0);
      expect(ruleStatusPill.exists()).toBe(true);
      expect(ruleStatusPill.text()).toBe('Live');
    });

    it('applies correct pill class for Paused status', () => {
      const pausedRow = wrapper.findAll('.bb-table-row').at(1);
      const ruleStatusPill = pausedRow.findAll('.pill').at(0);
      expect(ruleStatusPill.exists()).toBe(true);
      expect(ruleStatusPill.text()).toBe('Paused');
    });

    it('maps push type correctly', () => {
      const pusheTypeRows = wrapper.findAll('[data-test-id-push-type]');

      const standard = pusheTypeRows.at(0);
      expect(standard.exists()).toBe(true);
      expect(standard.text()).toBe('Full Edit Access');

      const syncUnlocked = pusheTypeRows.at(1);
      expect(syncUnlocked.exists()).toBe(true);
      expect(syncUnlocked.text()).toBe('Content Only');

      const syncLocked = pusheTypeRows.at(2);
      expect(syncLocked.exists()).toBe(true);
      expect(syncLocked.text()).toBe('View only');
    });

    it('applies correct pill class for Draft status', () => {
      const draftRow = wrapper.findAll('.bb-table-row').at(2);
      const ruleStatusPill = draftRow.findAll('.pill').at(0);
      expect(ruleStatusPill.exists()).toBe(true);
      expect(ruleStatusPill.text()).toBe('Draft');
    });
  });

  describe('Rule Status and Content Status Display', () => {
    describe('Rule Status Column', () => {
      it('displays correct text and style for LIVE status', () => {
        const liveRow = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = liveRow.findAll('td').at(4).find('.pill');
        expect(statusCell.exists()).toBe(true);
        expect(statusCell.text()).toBe('Live');
      });

      it('displays correct text and style for PAUSED status', () => {
        const pausedRow = wrapper.findAll('.bb-table-row').at(1);
        const statusCell = pausedRow.findAll('td').at(4).find('.pill');
        expect(statusCell.exists()).toBe(true);
        expect(statusCell.text()).toBe('Paused');
      });

      it('displays correct text and style for DRAFT status', () => {
        const draftRow = wrapper.findAll('.bb-table-row').at(2);
        const statusCell = draftRow.findAll('td').at(4).find('.pill');
        expect(statusCell.exists()).toBe(true);
        expect(statusCell.text()).toBe('Draft');
      });

      it('displays dash when campaign_status is not present', async () => {
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_status =
          null;
        await nextTick();

        const row = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = row.findAll('td').at(4);
        expect(statusCell.text()).toBe('-');
      });

      it('displays dash when push_type is null', async () => {
        wrapper.vm.$store.state.campaigns.pageAccounts[0].push_type = null;
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_updated_at =
          '2023-05-20';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_status =
          'Live';
        await nextTick();

        const row = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = row.findAll('td').at(4);
        expect(statusCell.text()).toBe('-');
      });

      it('displays dash when campaign_updated_at is null', async () => {
        wrapper.vm.$store.state.campaigns.pageAccounts[0].push_type =
          'standard';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_updated_at =
          null;
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_status =
          'Live';
        await nextTick();

        const row = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = row.findAll('td').at(4);
        expect(statusCell.text()).toBe('-');
      });

      it('displays status when both push_type and campaign_updated_at are not null', async () => {
        wrapper.vm.$store.state.campaigns.pageAccounts[0].push_type =
          'standard';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_updated_at =
          '2023-05-20';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_status =
          'Live';
        await nextTick();

        const row = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = row.findAll('td').at(4).find('.pill');
        expect(statusCell.exists()).toBe(true);
        expect(statusCell.text()).toBe('Live');
      });
    });

    describe('Content Status Column', () => {
      it('displays correct text and style for LIVE content with counts', () => {
        const liveRow = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = liveRow.findAll('td').at(5).find('.pill');
        expect(statusCell.exists()).toBe(true);
        expect(statusCell.text()).toBe('5/10 live');
      });

      it('displays correct text and style for PAUSED content with counts', () => {
        const pausedRow = wrapper.findAll('.bb-table-row').at(1);
        const statusCell = pausedRow.findAll('td').at(5).find('.pill');
        expect(statusCell.exists()).toBe(true);
        expect(statusCell.text()).toBe('3/10 paused');
      });

      it('displays correct text and style for DRAFT content without counts', () => {
        const draftRow = wrapper.findAll('.bb-table-row').at(2);
        const statusCell = draftRow.findAll('td').at(5).find('.pill');
        expect(statusCell.exists()).toBe(false);
      });

      it('displays dash when content_status is not present', async () => {
        wrapper.vm.$store.state.campaigns.pageAccounts[0].content_status = null;
        wrapper.vm.$store.state.campaigns.pageAccounts[0].push_type =
          'standard';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_updated_at =
          '2023-05-20';
        await nextTick();

        const row = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = row.findAll('td').at(5);
        expect(statusCell.text()).toBe('-');
      });

      it('displays dash when push_type is null', async () => {
        wrapper.vm.$store.state.campaigns.pageAccounts[0].content_status =
          '5/10 live';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].push_type = null;
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_updated_at =
          '2023-05-20';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].content_style =
          'Live';
        await nextTick();

        const row = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = row.findAll('td').at(5);
        expect(statusCell.text()).toBe('-');
      });

      it('displays dash when campaign_updated_at is null', async () => {
        wrapper.vm.$store.state.campaigns.pageAccounts[0].content_status =
          '5/10 live';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].push_type =
          'standard';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_updated_at =
          null;
        wrapper.vm.$store.state.campaigns.pageAccounts[0].content_style =
          'Live';
        await nextTick();

        const row = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = row.findAll('td').at(5);
        expect(statusCell.text()).toBe('-');
      });

      it('displays content status when both push_type and campaign_updated_at are not null', async () => {
        wrapper.vm.$store.state.campaigns.pageAccounts[0].content_status =
          '5/10 live';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].push_type =
          'standard';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].campaign_updated_at =
          '2023-05-20';
        wrapper.vm.$store.state.campaigns.pageAccounts[0].content_style =
          'Live';
        await nextTick();

        const row = wrapper.findAll('.bb-table-row').at(0);
        const statusCell = row.findAll('td').at(5).find('.pill');
        expect(statusCell.exists()).toBe(true);
        expect(statusCell.text()).toBe('5/10 live');
      });
    });

    describe('Pill Style Classes', () => {
      beforeEach(() => {
        wrapper.vm.statuses = {
          LIVE: 'Live',
          PAUSED: 'Paused',
          DRAFT: 'Draft',
        };
      });

      it('verifies getPillStyleClass returns correct classes', () => {
        expect(wrapper.vm.getPillStyleClass('Live')).toBe('pill-live');
        expect(wrapper.vm.getPillStyleClass('Paused')).toBe('pill-paused');
        expect(wrapper.vm.getPillStyleClass('Draft')).toBe('pill-draft');
        expect(wrapper.vm.getPillStyleClass('UNKNOWN')).toBe('');
      });

      it('verifies pills have base pill class', () => {
        const pills = wrapper.findAll('.pill');
        for (let i = 0; i < pills.length; i++) {
          expect(pills.at(i).classes()).toContain('pill');
        }
      });
    });
  });

  describe('Sync Date Display', () => {
    it('displays campaign_updated_at in the Sync Date column', () => {
      wrapper.vm.$store.state.campaigns.pageAccounts = [
        {
          ...wrapper.vm.$store.state.campaigns.pageAccounts[0],
          campaign_updated_at: '2023-05-20 15:30:45',
        },
        ...wrapper.vm.$store.state.campaigns.pageAccounts.slice(1),
      ];

      wrapper.vm.$forceUpdate();

      return nextTick().then(() => {
        const rows = wrapper.findAll('.bb-table-row');
        const firstRow = rows.at(0);
        const syncDateCell = firstRow.findAll('td').at(2);

        expect(syncDateCell.text()).toContain('2023-05-20 15:30:45');
      });
    });

    it('displays dash when campaign_updated_at is not available', () => {
      wrapper.vm.$store.state.campaigns.pageAccounts = [
        {
          ...wrapper.vm.$store.state.campaigns.pageAccounts[0],
          campaign_updated_at: null,
        },
        ...wrapper.vm.$store.state.campaigns.pageAccounts.slice(1),
      ];

      wrapper.vm.$forceUpdate();

      return nextTick().then(() => {
        const rows = wrapper.findAll('.bb-table-row');
        const firstRow = rows.at(0);
        const syncDateCell = firstRow.findAll('td').at(2);

        expect(syncDateCell.text()).toBe('-');
      });
    });
  });

  describe('Unsynced Accounts Detection', () => {
    it('detects unsynced accounts correctly', () => {
      // Test with no selected accounts
      wrapper.vm.$store.state.campaigns.selectedAccounts = {};
      expect(wrapper.vm.hasUnsyncedAccounts).toBe(false);

      // Test with selected account that has campaign_updated_at
      wrapper.vm.$store.state.campaigns.selectedAccounts = { 12151: true };
      expect(wrapper.vm.hasUnsyncedAccounts).toBe(false);

      // Test with selected account that has no campaign_updated_at
      wrapper.vm.$store.state.campaigns.allLoadedAccounts = [
        {
          id: 151581,
          account_id: 12151,
          account_name: 'Xplor Growth-Dupont Circle',
          push_type: 'standard',
          campaign_updated_at: null,
        },
      ];
      expect(wrapper.vm.hasUnsyncedAccounts).toBe(true);

      // Test with selected account that is not in allLoadedAccounts
      wrapper.vm.$store.state.campaigns.selectedAccounts = { 99999: true };
      wrapper.vm.$store.state.campaigns.allLoadedAccounts = [
        {
          id: 151581,
          account_id: 12151,
          account_name: 'Xplor Growth-Dupont Circle',
          push_type: 'standard',
          campaign_updated_at: '2025-02-14 14:49:57',
        },
      ];
      expect(wrapper.vm.hasUnsyncedAccounts).toBe(true);
    });

    it('updates hasUnsyncedAccounts when selection changes', async () => {
      // Initially no accounts selected
      wrapper.vm.$store.state.campaigns.selectedAccounts = {};
      expect(wrapper.vm.hasUnsyncedAccounts).toBe(false);

      // Select an account with campaign_updated_at
      wrapper.vm.$store.state.campaigns.selectedAccounts = { 12151: true };
      wrapper.vm.$store.state.campaigns.allLoadedAccounts = [
        {
          id: 151581,
          account_id: 12151,
          account_name: 'Xplor Growth-Dupont Circle',
          push_type: 'standard',
          campaign_updated_at: '2025-02-14 14:49:57',
        },
      ];
      await nextTick();
      expect(wrapper.vm.hasUnsyncedAccounts).toBe(false);

      // Select an account without campaign_updated_at
      wrapper.vm.$store.state.campaigns.allLoadedAccounts = [
        {
          id: 151581,
          account_id: 12151,
          account_name: 'Xplor Growth-Dupont Circle',
          push_type: 'standard',
          campaign_updated_at: null,
        },
      ];
      await nextTick();
      expect(wrapper.vm.hasUnsyncedAccounts).toBe(true);

      // Select an account that is not in allLoadedAccounts
      wrapper.vm.$store.state.campaigns.selectedAccounts = { 99999: true };
      wrapper.vm.$store.state.campaigns.allLoadedAccounts = [
        {
          id: 151581,
          account_id: 12151,
          account_name: 'Xplor Growth-Dupont Circle',
          push_type: 'standard',
          campaign_updated_at: '2025-02-14 14:49:57',
        },
      ];
      await nextTick();
      expect(wrapper.vm.hasUnsyncedAccounts).toBe(true);
    });

    it('replaces existing accounts and adds new ones', () => {
      const state = {
        pageAccounts: [],
        allLoadedAccounts: [
          { account_id: 1, name: 'Old Account 1' },
          { account_id: 2, name: 'Old Account 2' },
        ],
      };

      const payload = [
        { account_id: 1, name: 'Updated Account 1' },
        { account_id: 3, name: 'New Account 3' },
      ];

      SET_PAGE_ACCOUNTS(state, payload);

      expect(state.pageAccounts).toEqual(payload);
      expect(state.allLoadedAccounts).toEqual([
        { account_id: 1, name: 'Updated Account 1' },
        { account_id: 2, name: 'Old Account 2' },
        { account_id: 3, name: 'New Account 3' },
      ]);
    });
  });

  describe('Account Name Click Functionality', () => {
    it('emits switch-account event when clicking synced account name', async () => {
      const syncedAccount = {
        ...wrapper.vm.$store.state.campaigns.pageAccounts[0],
        account_id: 12151,
        campaign_uuid: 'test-uuid-123',
        push_type: 'standard',
        campaign_updated_at: '2025-02-14 14:49:57',
      };

      wrapper.vm.$store.state.campaigns.pageAccounts = [syncedAccount];
      await nextTick();

      const clickableName = wrapper.find('.clickable-name');
      expect(clickableName.exists()).toBe(true);

      await clickableName.trigger('click');
      expect(wrapper.emitted('switch-account')).toBeTruthy();
      expect(wrapper.emitted('switch-account')[0][0]).toEqual({
        accountId: syncedAccount.account_id,
        campaignUuid: syncedAccount.campaign_uuid,
      });
    });

    it('does not make name clickable for unsynced accounts', async () => {
      // Create a fresh wrapper for this test to avoid state pollution
      const localStore = new Vuex.Store({
        modules: {
          campaigns: {
            namespaced: true,
            state: {
              selectedAccounts: {},
              pageAccounts: [
                {
                  id: 151581,
                  account_id: 12151,
                  account_name: 'Test Account',
                  push_type: null,
                  campaign_updated_at: null,
                },
              ],
              allLoadedAccounts: [],
            },
            getters: {
              selectedAccounts: (state) => state.selectedAccounts,
              selectedAccountsCount: () => 0,
            },
          },
        },
      });
      const localWrapper = mount(CampaignSyncedBulk, {
        ...createDefaultMocks(
          {},
          {
            $route: {
              query: {
                tab: 'Access Management',
              },
            },
            $store: localStore,
          }
        ),
        propsData,
      });

      await nextTick();

      // Verify no clickable name is present
      const clickableName = localWrapper.find('.clickable-name');
      expect(clickableName.exists()).toBe(false);

      const regularName = localWrapper
        .findAll('.bb-table-row')
        .at(0)
        .find('span:not(.clickable-name)');
      expect(regularName.exists()).toBe(true);
      expect(regularName.text()).toBe('Test Account');

      localWrapper.unmount();
    });

    it('only makes names clickable for fully synced accounts', async () => {
      // Create test cases for different sync states (unique id/uuid per row for BrandbotTable :key="row.id")
      const base = wrapper.vm.$store.state.campaigns.pageAccounts[0];
      const accounts = [
        {
          ...base,
          id: 151581,
          uuid: '6aa9add7-39a0-4e0f-b11c-3941cc49b01c',
          push_type: 'standard',
          campaign_updated_at: '2025-02-14 14:49:57',
        },
        {
          ...base,
          id: 151582,
          uuid: '6aa9add7-39a0-4e0f-b11c-3941cc49b02c',
          push_type: null,
          campaign_updated_at: '2025-02-14 14:49:57',
        },
        {
          ...base,
          id: 151583,
          uuid: '6aa9add7-39a0-4e0f-b11c-3941cc49b03c',
          push_type: 'standard',
          campaign_updated_at: null,
        },
      ];

      wrapper.vm.$store.state.campaigns.pageAccounts = accounts;
      await nextTick();

      // Should only find one clickable name
      const clickableNames = wrapper.findAll('.clickable-name');
      expect(clickableNames.length).toBe(1);

      // Verify it's the fully synced account
      expect(clickableNames.at(0).text()).toBe(accounts[0].account_name);
    });

    it('passes correct data in switch-account event', async () => {
      const testAccount = {
        ...wrapper.vm.$store.state.campaigns.pageAccounts[0],
        account_id: 12345,
        campaign_uuid: 'test-uuid-123',
        push_type: 'standard',
        campaign_updated_at: '2025-02-14 14:49:57',
      };

      wrapper.vm.$store.state.campaigns.pageAccounts = [testAccount];
      await nextTick();

      const clickableName = wrapper.find('.clickable-name');
      await clickableName.trigger('click');

      // Verify emit payload
      const emittedEvent = wrapper.emitted('switch-account')[0][0];
      expect(emittedEvent).toEqual({
        accountId: 12345,
        campaignUuid: 'test-uuid-123',
      });
    });

    it('handles keyboard navigation on clickable names', async () => {
      const clickableName = wrapper.find('.clickable-name');

      await clickableName.trigger('keyup.enter');
      expect(wrapper.emitted('switch-account')).toBeTruthy();
    });
  });

  describe('Sorting Functionality and Icon Visibility', () => {
    describe('Sort Icons Visibility', () => {
      it('should not show any sort icons initially', () => {
        const sortIcons = wrapper.findAll('.xpl-icon');
        expect(sortIcons.length).toBe(0);
      });

      it('should show ascending arrow icon when name column is sorted ascending', async () => {
        const nameHeader = wrapper.find(
          '.bb-table-header th:nth-child(2) .cell'
        );
        await nameHeader.trigger('click');
        await nextTick();
        expect(wrapper.emitted('sort-change')).toBeTruthy();
        expect(wrapper.emitted('sort-change')[0][0]).toEqual({
          order: 'ascending',
          prop: 'account_name',
        });
      });

      it('should show descending arrow icon when name column is sorted descending', async () => {
        await wrapper.vm.changeSortOrder({
          order: 'descending',
          prop: 'account_name',
        });
        await nextTick();
        expect(wrapper.vm.sortOrder).toBe('descending');
        expect(wrapper.vm.sortField).toBe('account_name');
      });

      it('should show ascending arrow icon when sync_date column is sorted ascending', async () => {
        await wrapper.vm.changeSortOrder({
          order: 'ascending',
          prop: 'sync_date',
        });
        await nextTick();
        expect(wrapper.vm.sortOrder).toBe('ascending');
        expect(wrapper.vm.sortField).toBe('sync_date');
      });

      it('should show descending arrow icon when sync_date column is sorted descending', async () => {
        await wrapper.vm.changeSortOrder({
          order: 'descending',
          prop: 'sync_date',
        });
        await nextTick();
        expect(wrapper.vm.sortOrder).toBe('descending');
        expect(wrapper.vm.sortField).toBe('sync_date');
      });
    });

    describe('Sort-Change Event Emission', () => {
      it('should emit sort-change event with correct data when sorting ascending', async () => {
        await wrapper.vm.changeSortOrder({
          order: 'ascending',
          prop: 'account_name',
        });

        expect(wrapper.emitted('sort-change')).toBeTruthy();
        expect(wrapper.emitted('sort-change')[0][0]).toEqual({
          order: 'ascending',
          prop: 'account_name',
        });
      });

      it('should emit sort-change event with correct data when sorting descending', async () => {
        await wrapper.vm.changeSortOrder({
          order: 'descending',
          prop: 'sync_date',
        });

        expect(wrapper.emitted('sort-change')).toBeTruthy();
        expect(wrapper.emitted('sort-change')[0][0]).toEqual({
          order: 'descending',
          prop: 'sync_date',
        });
      });

      it('should emit sort-change event with null prop when sort is cleared', async () => {
        await wrapper.vm.changeSortOrder({ order: null, prop: null });

        expect(wrapper.emitted('sort-change')).toBeTruthy();
        expect(wrapper.emitted('sort-change')[0][0]).toEqual({
          order: null,
          prop: null,
        });
      });

      it('should emit sort-change event when table sort-change is triggered', async () => {
        const table = wrapper.findComponent(BrandbotTable);
        table.vm.$emit('sort:update', {
          order: 'ascending',
          prop: 'account_name',
        });
        await nextTick();
        expect(wrapper.emitted('sort-change')).toBeTruthy();
        expect(wrapper.emitted('sort-change')[0][0]).toEqual({
          order: 'ascending',
          prop: 'account_name',
        });
      });

      it('should update internal sort state when sort-change is emitted', async () => {
        await wrapper.vm.changeSortOrder({
          order: 'descending',
          prop: 'permissions',
        });

        expect(wrapper.vm.sortOrder).toBe('descending');
        expect(wrapper.vm.sortField).toBe('permissions');
      });

      it('should clear internal sort state when sort is cleared', async () => {
        // First set a sort
        await wrapper.vm.changeSortOrder({
          order: 'ascending',
          prop: 'rule_status',
        });
        expect(wrapper.vm.sortOrder).toBe('ascending');
        expect(wrapper.vm.sortField).toBe('rule_status');

        // Then clear it
        await wrapper.vm.changeSortOrder({ order: null, prop: null });
        expect(wrapper.vm.sortOrder).toBe(null);
        expect(wrapper.vm.sortField).toBe(null);
      });
    });

    describe('Prop Validation for Sort Events', () => {
      it('should emit prop as null when order is null', async () => {
        await wrapper.vm.changeSortOrder({ order: null, prop: 'account_name' });

        expect(wrapper.emitted('sort-change')[0][0]).toEqual({
          order: null,
          prop: null,
        });
      });

      it('should emit prop as the actual field when order is not null', async () => {
        await wrapper.vm.changeSortOrder({
          order: 'ascending',
          prop: 'content_status',
        });

        expect(wrapper.emitted('sort-change')[0][0]).toEqual({
          order: 'ascending',
          prop: 'content_status',
        });
      });

      it('should handle multiple sort changes correctly', async () => {
        // First sort
        await wrapper.vm.changeSortOrder({
          order: 'ascending',
          prop: 'account_name',
        });
        expect(wrapper.emitted('sort-change')[0][0]).toEqual({
          order: 'ascending',
          prop: 'account_name',
        });

        // Second sort
        await wrapper.vm.changeSortOrder({
          order: 'descending',
          prop: 'sync_date',
        });
        expect(wrapper.emitted('sort-change')[1][0]).toEqual({
          order: 'descending',
          prop: 'sync_date',
        });

        // Clear sort
        await wrapper.vm.changeSortOrder({ order: null, prop: null });
        expect(wrapper.emitted('sort-change')[2][0]).toEqual({
          order: null,
          prop: null,
        });
      });
    });

    describe('Table Header Click Behavior', () => {
      it('should trigger sort-change when clicking on sortable column headers', async () => {
        const nameHeader = wrapper.find(
          '.bb-table-header th:nth-child(2) .cell'
        );
        await nameHeader.trigger('click');
        await nextTick();
        expect(wrapper.emitted('sort-change')).toBeTruthy();
      });

      it('should not show sort icons on non-sortable columns', () => {
        const checkboxHeader = wrapper.find('.bb-table-header th:first-child');
        const sortableCell = checkboxHeader.find('.cell.is-sortable');
        expect(sortableCell.exists()).toBe(false);
      });
    });
  });

  describe('Dropdown Disabled State', () => {
    it('should disable dropdowns when loading is true', async () => {
      wrapper.setProps({
        loading: true,
        pollingLoading: false,
      });
      wrapper.vm.$store.state.campaigns.selectedAccounts = {
        12151: true,
      };

      await nextTick();

      // Find the BulkActionBar component
      const bulkActionBar = wrapper.findComponent({
        name: 'BulkActionBar',
      });
      expect(bulkActionBar.exists()).toBe(true);

      // Check that the isDisabled computed property is true
      expect(bulkActionBar.vm.isDisabled).toBe(true);

      const dropdowns = bulkActionBar.findAllComponents({
        name: 'ApolloSelect',
      });
      for (let i = 0; i < dropdowns.length; i++) {
        expect(dropdowns.at(i).props('disabled')).toBe(true);
      }

      wrapper.unmount();
    });

    it('should disable dropdowns when pollingLoading is true', async () => {
      wrapper.setProps({
        loading: false,
        pollingLoading: true,
      });
      wrapper.vm.$store.state.campaigns.selectedAccounts = {
        12151: true,
      };

      await nextTick();

      // Find the BulkActionBar component
      const bulkActionBar = wrapper.findComponent({
        name: 'BulkActionBar',
      });
      expect(bulkActionBar.exists()).toBe(true);

      // Check that the isDisabled computed property is true
      expect(bulkActionBar.vm.isDisabled).toBe(true);

      const dropdowns = bulkActionBar.findAllComponents({
        name: 'ApolloSelect',
      });
      for (let i = 0; i < dropdowns.length; i++) {
        expect(dropdowns.at(i).props('disabled')).toBe(true);
      }

      wrapper.unmount();
    });

    it('should enable dropdowns when both loading and pollingLoading are false', async () => {
      wrapper.setProps({
        loading: false,
        pollingLoading: false,
      });
      wrapper.vm.$store.state.campaigns.selectedAccounts = {
        12151: true,
      };

      await nextTick();

      // Find the BulkActionBar component
      const bulkActionBar = wrapper.findComponent({
        name: 'BulkActionBar',
      });
      expect(bulkActionBar.exists()).toBe(true);

      // Check that the isDisabled computed property is false
      expect(bulkActionBar.vm.isDisabled).toBe(false);

      // Check that ApolloSelect components are not disabled by the isDisabled prop
      // (they might still be disabled by their individual config.disabled property)
      const dropdowns = bulkActionBar.findAllComponents({
        name: 'ApolloSelect',
      });
      for (let i = 0; i < dropdowns.length; i++) {
        // The disabled prop should not be true due to isDisabled being false
        // It might still be disabled due to config.disabled, but not due to isDisabled
        expect(dropdowns.at(i).props('disabled')).not.toBe(true);
      }

      wrapper.unmount();
    });

    it('should prevent filter changes when isDisabled is true', async () => {
      wrapper.setProps({
        loading: true,
        pollingLoading: false,
      });
      wrapper.vm.$store.state.campaigns.selectedAccounts = {
        12151: true,
      };

      await nextTick();

      // Find the BulkActionBar component
      const bulkActionBar = wrapper.findComponent({
        name: 'BulkActionBar',
      });
      expect(bulkActionBar.exists()).toBe(true);

      // Mock the handleInputChange method
      const handleInputChangeSpy = jest.spyOn(
        bulkActionBar.vm,
        'handleInputChange'
      );

      // Try to trigger a filter change
      await bulkActionBar.vm.handleInputChange(
        'sync_filter',
        'rules_and_content'
      );

      // The method should return early due to isDisabled being true
      expect(handleInputChangeSpy).toHaveBeenCalled();
      // The filter should not be updated
      expect(bulkActionBar.vm.filters.sync_filter).toBe(null);

      handleInputChangeSpy.mockRestore();
      wrapper.unmount();
    });
  });
});
