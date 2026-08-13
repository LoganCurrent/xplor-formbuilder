import { reactive } from 'vue';
import { storeKey } from 'vuex';
import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import SyncSelectAll from '@/components/Campaigns/Campaign/SyncSelectAll.vue';

const pageAccounts = [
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
  },
  {
    id: 151,
    uuid: '6aa9add7-39a0-4e0f-b11c-3941cc49b01c',
    name: 'Test ',
    turned_on_at: null,
    paused_at: null,
    account_name: 'Xplor Growth',
    account_id: 512,
    push_type: 'standard',
    updated_at: '2025-02-14 14:49:57',
    campaign_updated_at: '2025-02-14 14:49:57',
    status: 'Live',
    style: 'warning',
  },
  {
    id: 151,
    uuid: '6aa9add7-39a0-4e0f-b11c-3941cc49b01o',
    name: 'Test-2 ',
    turned_on_at: null,
    paused_at: null,
    account_name: 'Xplor East Hampton',
    account_id: 513,
    push_type: 'standard',
    updated_at: '2025-02-14 14:49:57',
    campaign_updated_at: '2025-02-14 14:49:57',
    status: 'Paused',
    style: 'warning',
  },
];

// API can return more sub-accounts than the current page (select all loads the full set).
const mockAllCampaignsFromApi = [
  ...pageAccounts,
  {
    id: 999999,
    uuid: '7bb9add7-39a0-4e0f-b11c-3941cc49b099',
    name: 'Extra location',
    turned_on_at: null,
    paused_at: null,
    account_name: 'Xplor Extra',
    account_id: 999,
    push_type: 'standard',
    updated_at: '2025-02-14 14:49:57',
    campaign_updated_at: '2025-02-14 14:49:57',
    status: 'Draft',
    style: 'warning',
  },
];

jest.mock('@/api/AuthAxios');

let mocksStore;

jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mocksStore;
  },
}));

/**
 * createMockStore keeps getter overrides as plain values (it does not run Vuex getter functions).
 * Sync `campaigns/selectedAccountsCount` from state for SyncSelectAll.
 */
function syncCampaignGetters(store) {
  const c = store.state.campaigns;
  const selected = c.selectedAccounts || {};
  const count = Object.values(selected).filter(Boolean).length;
  store.getters['campaigns/selectedAccountsCount'] = count;
}

describe('SyncSelectAll.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/*/subaccounts': {
        campaigns: mockAllCampaignsFromApi,
      },
    });

    mocksOpts = createDefaultMocks({
      state: {
        campaigns: {
          // Real store keys selection by account_id (see store/modules/campaigns.js).
          selectedAccounts: {
            12151: true,
            512: true,
            513: true,
          },
          pageAccounts: pageAccounts,
          allLoadedAccounts: pageAccounts,
        },
      },
    });
    // Reactive so Vue invalidates computed props when mock getters update after dispatch.
    mocksStore = reactive(mocksOpts.mocks.$store);
    mocksOpts.mocks.$store = mocksStore;
    mocksOpts.global.mocks.$store = mocksStore;
    mocksOpts.storeProvider = { [storeKey]: mocksStore };
    syncCampaignGetters(mocksStore);
    mocksStore.dispatch = jest.fn((action, payload) => {
      if (action === 'campaigns/deselectAllAccounts') {
        mocksStore.state.campaigns.selectedAccounts = {};
      }
      if (action === 'campaigns/setAccounts') {
        mocksStore.state.campaigns.allLoadedAccounts = payload;
      }
      if (action === 'campaigns/selectAllAccounts') {
        const accounts = mocksStore.state.campaigns.allLoadedAccounts || [];
        accounts.forEach((a) => {
          mocksStore.state.campaigns.selectedAccounts[a.account_id] = true;
        });
      }
      syncCampaignGetters(mocksStore);
      return Promise.resolve();
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('should select all accounts and show the correct message', async () => {
    const totalAccounts = mockAllCampaignsFromApi.length;
    const wrapper = mount(SyncSelectAll, {
      propsData: {
        totalAccounts,
        pageRowCount: pageAccounts.length,
        campaignId: 1,
      },
      ...mocksOpts,
    });

    expect(
      Object.keys(mocksStore.state.campaigns.selectedAccounts).length
    ).toBe(3);

    const selectAllLink = wrapper.find('[data-testid="select-all-checkbox"]');
    expect(selectAllLink.exists()).toBe(true);
    expect(selectAllLink.text().replace(/\s\s+/g, ' ')).toBe(
      `Select all ${totalAccounts} accounts.`
    );
    await selectAllLink.trigger('click');

    await nextTick();
    expect(mocksStore.dispatch).toHaveBeenCalledTimes(3);

    expect(mocksStore.dispatch).toHaveBeenCalledWith(
      'campaigns/deselectAllAccounts'
    );
    expect(mocksStore.dispatch).toHaveBeenCalledWith(
      'campaigns/selectAllAccounts'
    );
    await nextTick();

    expect(wrapper.vm.$store.state.campaigns.pageAccounts.length).toBe(3);
    expect(
      Object.keys(wrapper.vm.$store.state.campaigns.selectedAccounts).length
    ).toBe(4);

    expect(wrapper.vm.$store.getters['campaigns/selectedAccountsCount']).toBe(
      4
    );
    const text = wrapper
      .find('[data-testid="all-selected-message"]')
      .text()
      .replace(/\s\s+/g, ' ');
    expect(text).toBe(`All ${totalAccounts} accounts are selected.`);
  });

  it('passes filter, search, and sort to campaignSubaccounts when selecting all', async () => {
    const wrapper = mount(SyncSelectAll, {
      propsData: {
        totalAccounts: 11,
        pageRowCount: pageAccounts.length,
        campaignId: 42,
        filterType: 'has-live',
        searchQuery: 'Hampton',
        sortParam: 'account_name_asc',
      },
      ...mocksOpts,
    });

    await wrapper.find('[data-testid="select-all-checkbox"]').trigger('click');
    await nextTick();

    expect(authAxios.get).toHaveBeenCalledWith('v2/campaigns/42/subaccounts', {
      params: {
        page: 1,
        limit: 11,
        type: 'has-live',
        search: 'Hampton',
        sort: 'account_name_asc',
      },
    });
  });
});
