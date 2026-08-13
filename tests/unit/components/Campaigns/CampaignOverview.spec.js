import CampaignOverview from '@/components/Campaigns/Campaign/CampaignOverview';
import { mount } from '@vue/test-utils';
import { createDefaultMocks, createComponentStubs } from 'tests/test-helpers';
import authAxios from '@/api/AuthAxios';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosDelete,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';

jest.mock('@/api/AuthAxios');
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
  $on: jest.fn(),
  $off: jest.fn(),
}));

import EventBus from '@/event-bus';

const PROPS_DATA = {
  uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251',
  campaign: null,
  globalLoading: false,
  loading: false,
  show_options: false,
  campaign_items: [],
  pop_visible: false,
  show_campaign_name_save_btn: false,
  description: null,
  description_valid: true,
  description_count: 0,
  active_tab: 'overview',
  focus_description: false,
};

const CAMAPIGN = {
  id: 88203,
  uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
  name: 'bt test 2',
  account_id: 3494,
  no_entry_rule: 0,
  no_goals: 0,
  no_exit_rule: 1,
  metadata: {
    order: 3,
    contacts_expire: false,
    contacts_expire_days: null,
  },
  paused_at: null,
  turned_on_at: null,
  created_at: '2023-05-11 14:15:03',
  updated_at: '2023-05-11 20:53:12',
  deleted_at: null,
  description: '',
  is_archived: 0,
  rule_id: 1156583,
  enrollment_rule: {
    rule: [
      {
        condition: {
          name: 'Has a Membership',
          uuid: '0567f82c-bd39-4850-b4f0-715fe8c8009d',
          unique: false,
        },
        all_memberships: true,
        has_memberships: true,
        membership_types: [],
        membership_statuses: [],
        membership_start_value: 1,
        membership_type_option: 'any',
        membership_start_filter: null,
        membership_status_option: 'any',
        membership_type_exclusion: 'any',
        membership_status_exclusion: 'any',
        selected_purchase_locations: [],
        selected_purchase_location_option: 'any',
        selected_purchase_location_exclusion: 'any',
      },
    ],
    id: 1156583,
    count: 0,
    enrolled: null,
  },
  goals: [
    {
      id: 1156615,
      name: 'Goal 1',
      rule: [
        {
          condition: {
            name: 'Last Visit',
            uuid: 'a037768c-a9cd-4250-abbe-062d27e1b78c',
            unique: false,
          },
          visit_only: true,
          credit_options: [],
          timeframe_value: 1,
          exclusion_option: 'any',
          include_all_visits: true,
          membership_options: [],
          credit_types_checked: false,
          selected_home_option: 'any',
          timeframe_comparison: 'allTime',
          payment_option_option: 'any',
          credit_option_exclusion: 'any',
          selected_home_exclusion: 'any',
          selected_home_locations: [],
          membership_types_checked: false,
          membership_option_exclusion: 'any',
        },
      ],
      created_at: '2023-05-11 20:53:13',
      updated_at: '2023-05-11 20:53:23',
      deleted_at: null,
      count: 0,
    },
  ],
  total_goal: 0,
  skipped: 0,
  sync_type: null,
};

const getMocksOpts = (options = {}) => {
  const {
    newCampaignStartButtonLogic = false,
    featureFlags = {},
    getters = {},
  } = options;
  const opts = createDefaultMocks({
    featureFlags: {
      newCampaignStartButtonLogic,
      ...featureFlags,
    },
    getters: {
      isBrandBotAdmin: false,
      isCampaignSuperUser: false,
      isHQ: true,
      currentUserActiveVendor: 'marianatek',
      ...getters,
    },
  });
  opts.mocks.$route.query = { name: 'campaign overview' };
  return opts;
};

const MT_SPECIFIC_PURCHASE_ENROLLMENT_RULE = {
  rule: [
    {
      condition: {
        name: 'Made a purchase',
        uuid: '37a361cc-ded7-48b6-9d70-1c4b7aa08284',
        unique: false,
      },
      purchase_option: 'specific',
      all_purchase_types: false,
      purchases: [{ id: 14694, name: 'Socks' }],
    },
  ],
  id: 1156583,
  count: 0,
  enrolled: null,
};

const createWrapper = (campaignOverrides, options = {}) => {
  const campaign = {
    ...CAMAPIGN,
    ...campaignOverrides,
  };
  return mount(CampaignOverview, {
    ...getMocksOpts(options),
    propsData: {
      ...PROPS_DATA,
      campaign,
    },
    data() {
      return {
        campaign, // Pass the campaign with sync_type
        show_options: false,
      };
    },
    stubs: createComponentStubs(),
  });
};

describe('CampaignOverview.vue', () => {
  it('Renders properly default state', async () => {
    const wrapper = createWrapper();
    await nextTick();

    expect(wrapper.find('[data-test-start-button]').exists()).toBe(true);
    expect(wrapper.find('[data-test-name-cont]').exists()).toBe(true);
    expect(wrapper.find('[data-test-no-description]').exists()).toBe(true);
    expect(wrapper.find('[data-test-back-link]').exists()).toBe(true);
  });

  it('Renders properly archived campaign ', async () => {
    const wrapper = createWrapper({
      is_archived: 1,
    });
    await nextTick();
    expect(wrapper.find('[data-test-start-button]').exists()).toBe(false);
    expect(wrapper.find('[data-test-name-cont]').exists()).toBe(true);
    expect(wrapper.find('[data-test-no-description]').exists()).toBe(true);
    expect(wrapper.find('[data-test-unarchive-button]').exists()).toBe(true);
    expect(wrapper.find('[data-test-back-link]').exists()).toBe(true);
  });

  it('hide sync child accounts v2 when feature flag is off', async () => {
    const wrapper = createWrapper({
      id: 88203,
      uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
      name: 'bt test 2',
      is_archived: 0,
    });
    await nextTick();

    expect(wrapper.find('[data-test-synced-v2]').exists()).toBe(false);
  });

  it('hides the Options button when campaign.sync_type is "sync_lock"', () => {
    const wrapper = createWrapper({ sync_type: 'sync_lock' });

    expect(wrapper.vm.hideButtons).toBe(true);
    expect(
      wrapper.find('button.xpl-button.xpl-button--secondary').exists()
    ).toBe(false);
  });

  it('shows the Options button when campaign is not locked', () => {
    const wrapper = createWrapper({ sync_type: 'sync_unlock' });
    expect(wrapper.vm.hideButtons).toBe(false);
    expect(wrapper.find('[data-test-options-button]').exists()).toBe(true);
  });
});

describe('buttonVisibilityMap computed property', () => {
  const createWrapperWithFeatureFlag = (featureFlagValue, campaign) => {
    return createWrapper(campaign, {
      newCampaignStartButtonLogic: featureFlagValue,
    });
  };

  it('should return correct button visibility when feature flag is OFF (old logic)', async () => {
    const campaign = {
      id: 1,
      status: 'draft',
      turned_on_at: null,
      paused_at: null,
    };

    const wrapper = createWrapperWithFeatureFlag(false, campaign);

    const buttonVisibility = wrapper.vm.buttonVisibilityMap;

    expect(buttonVisibility).toEqual({
      startCampaignNoLiveCheck: true,
      startDraftAllLive: true,
      resumeLive: null,
      pauseActiveCampaign: null,
    });

    await nextTick();
    expect(wrapper.find('[data-test-start-button]').exists()).toBe(true);
  });

  it('should return correct button visibility when feature flag is ON (new logic)', async () => {
    const campaign = {
      id: 1,
      status: 'draft',
      turned_on_at: null,
      paused_at: null,
    };

    const wrapper = createWrapperWithFeatureFlag(true, campaign);

    const buttonVisibility = wrapper.vm.buttonVisibilityMap;

    expect(buttonVisibility).toEqual({
      startCampaignNoLiveCheck: true,
      startDraftAllLive: true,
      resumeLive: false,
      pauseActiveCampaign: false,
    });

    await nextTick();
    expect(wrapper.find('[data-test-start-button]').exists()).toBe(true);
  });

  it('should handle paused campaign state with feature flag OFF', async () => {
    const campaign = {
      id: 1,
      status: 'paused',
      turned_on_at: '2023-01-01T00:00:00Z',
      paused_at: '2023-01-02T00:00:00Z',
    };

    const wrapper = createWrapperWithFeatureFlag(false, campaign);

    const buttonVisibility = wrapper.vm.buttonVisibilityMap;

    expect(buttonVisibility).toEqual({
      startCampaignNoLiveCheck: false,
      startDraftAllLive: false,
      resumeLive: false,
      pauseActiveCampaign: false,
    });

    await nextTick();
    expect(wrapper.find('[data-test-start-button]').exists()).toBe(false);
  });

  /**
   *  This test case addresses a production issue where the pause button wouldn't show in the old version due to incorrect logic
   */
  it('should handle active campaign state with feature flag ON and show pause button', async () => {
    const campaign = {
      id: 1,
      status: 'active',
      turned_on_at: '2023-01-01T00:00:00Z',
      paused_at: '2023-01-01T00:00:00Z',
    };

    const wrapper = createWrapperWithFeatureFlag(true, campaign);
    const buttonVisibility = wrapper.vm.buttonVisibilityMap;

    expect(buttonVisibility).toEqual({
      startCampaignNoLiveCheck: false,
      startDraftAllLive: false,
      resumeLive: false,
      pauseActiveCampaign: true,
    });

    await nextTick();
    expect(wrapper.find('[data-test-pause-button]').exists()).toBe(true);
  });

  describe('Campaign Items API', () => {
    const mockCampaignItems = [
      {
        id: 1,
        campaign_id: 88203,
        name: 'Welcome Email',
        type: 'email',
        uuid: 'item-uuid-1',
      },
      {
        id: 2,
        campaign_id: 88203,
        name: 'Follow-up SMS',
        type: 'sms',
        uuid: 'item-uuid-2',
      },
    ];

    beforeEach(() => {
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'campaigns/*/items/': {
          campaign_items: mockCampaignItems,
        },
      });
    });

    afterEach(() => {
      resetIntegrationsAuthAxiosMocks();
    });

    it('fetches campaign items via getCampaignItems when campaign is set', async () => {
      const wrapper = createWrapper();
      await wrapper.vm.fetchCampaignItems();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('campaigns/88203/items/');
      expect(wrapper.vm.campaign_items).toEqual(mockCampaignItems);
      expect(wrapper.vm.loading_items).toBe(false);
    });

    it('does not call getCampaignItems when campaign is null', async () => {
      const wrapper = mount(CampaignOverview, {
        ...getMocksOpts(),
        propsData: {
          ...PROPS_DATA,
          campaign: null,
        },
        stubs: createComponentStubs(),
      });

      await wrapper.vm.fetchCampaignItems();
      await flushPromises();

      expect(authAxios.get).not.toHaveBeenCalledWith(
        expect.stringContaining('campaigns/')
      );
    });

    it('populates campaign_items data from getCampaignItems response', async () => {
      const wrapper = createWrapper();
      expect(wrapper.vm.campaign_items).toEqual([]);

      await wrapper.vm.fetchCampaignItems();
      await flushPromises();

      expect(wrapper.vm.campaign_items.length).toBe(2);
      expect(wrapper.vm.campaign_items[0].name).toBe('Welcome Email');
      expect(wrapper.vm.campaign_items[1].type).toBe('sms');
    });
  });
});

describe('campaign mutations via authAxios', () => {
  const updatedCampaign = {
    ...CAMAPIGN,
    turned_on_at: '2023-06-01 00:00:00',
    paused_at: null,
  };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      'campaigns/*/copy': { message: 'Campaign copied' },
      'campaigns/unarchive': { message: 'Campaign restored' },
    });
    setupIntegrationsAuthAxiosPut({
      'campaigns/*': {
        message: 'Campaign updated',
        campaign: updatedCampaign,
      },
    });
    setupIntegrationsAuthAxiosDelete({
      'campaigns/*': { message: 'Campaign archived' },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('copies campaign via authAxios when copyCampaign is triggered from options', async () => {
    const wrapper = createWrapper();
    await wrapper.vm.copyCampaign();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      `campaigns/${CAMAPIGN.id}/copy`
    );
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Campaign copied' },
    });
    expect(wrapper.vm.$router.push).toHaveBeenCalledWith('/campaigns');
  });

  it('archives campaign via authAxios when deleteCampaign is triggered', async () => {
    const wrapper = createWrapper();
    await wrapper.vm.deleteCampaign();
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith(`campaigns/${CAMAPIGN.id}`);
    expect(wrapper.vm.$router.push).toHaveBeenCalledWith('/campaigns/');
  });

  it('updates campaign via authAxios when pause is clicked', async () => {
    const wrapper = createWrapper(
      {
        status: 'active',
        turned_on_at: '2023-06-01 00:00:00',
        paused_at: null,
      },
      { newCampaignStartButtonLogic: true }
    );
    await nextTick();

    await wrapper.find('[data-test-pause-button]').trigger('click');
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(`campaigns/${CAMAPIGN.id}`, {
      pause: true,
    });
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Campaign updated',
    });
    expect(wrapper.vm.campaign).toEqual(
      expect.objectContaining({
        id: CAMAPIGN.id,
        turned_on_at: updatedCampaign.turned_on_at,
      })
    );
  });

  it('unarchives campaign via authAxios when Unarchive is clicked', async () => {
    setupIntegrationsAuthAxiosGet({
      'campaigns/*': {
        campaign: { ...CAMAPIGN, is_archived: 0 },
      },
    });
    const wrapper = createWrapper({ is_archived: 1 });
    await nextTick();

    await wrapper.find('[data-test-unarchive-button]').trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('campaigns/unarchive', {
      campaign_id: [CAMAPIGN.id],
    });
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Campaign restored',
    });
  });
});

describe('refresh entry rule product names option', () => {
  it('shows option when feature flag is on and campaign has specific MT purchases', async () => {
    const wrapper = createWrapper(
      { enrollment_rule: MT_SPECIFIC_PURCHASE_ENROLLMENT_RULE },
      { featureFlags: { enableProductNamesRefresh: true } }
    );
    await nextTick();

    expect(wrapper.vm.showRefreshProductNamesOption).toBe(true);
    await wrapper.setData({ show_options: true });
    await nextTick();
    expect(wrapper.find('[data-test-refresh-product-names-option]').exists()).toBe(
      true
    );
  });

  it('hides option when feature flag is off', async () => {
    const wrapper = createWrapper(
      { enrollment_rule: MT_SPECIFIC_PURCHASE_ENROLLMENT_RULE },
      { featureFlags: { enableProductNamesRefresh: false } }
    );
    await nextTick();

    expect(wrapper.vm.showRefreshProductNamesOption).toBe(false);
  });

  it('hides option when enrollment rule has no specific product purchases', async () => {
    const wrapper = createWrapper(
      {
        enrollment_rule: {
          ...MT_SPECIFIC_PURCHASE_ENROLLMENT_RULE,
          rule: [
            {
              condition: {
                name: 'Made a purchase',
                uuid: '37a361cc-ded7-48b6-9d70-1c4b7aa08284',
                unique: false,
              },
              purchase_option: 'any',
              purchases: [],
            },
          ],
        },
      },
      { featureFlags: { enableProductNamesRefresh: true } }
    );
    await nextTick();

    expect(wrapper.vm.showRefreshProductNamesOption).toBe(false);
  });

  it('hides option when all_purchase_types is true', async () => {
    const wrapper = createWrapper(
      {
        enrollment_rule: {
          ...MT_SPECIFIC_PURCHASE_ENROLLMENT_RULE,
          rule: [
            {
              condition: {
                name: 'Made a purchase',
                uuid: '37a361cc-ded7-48b6-9d70-1c4b7aa08284',
                unique: false,
              },
              all_purchase_types: true,
              purchase_option: 'specific',
              purchases: [{ id: 14694, name: 'Socks' }],
            },
          ],
        },
      },
      { featureFlags: { enableProductNamesRefresh: true } }
    );
    await nextTick();

    expect(wrapper.vm.showRefreshProductNamesOption).toBe(false);
  });

  it('hides option for non-MT vendors', async () => {
    const wrapper = createWrapper(
      { enrollment_rule: MT_SPECIFIC_PURCHASE_ENROLLMENT_RULE },
      {
        featureFlags: { enableProductNamesRefresh: true },
        getters: { currentUserActiveVendor: 'mindbody' },
      }
    );
    await nextTick();

    expect(wrapper.vm.showRefreshProductNamesOption).toBe(false);
  });
});

describe('refresh entry rule product names action', () => {
  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*': {
        campaign: {
          ...CAMAPIGN,
          enrollment_rule: MT_SPECIFIC_PURCHASE_ENROLLMENT_RULE,
        },
      },
      'campaigns/*/items/': {
        campaign_items: [],
      },
    });
    setupIntegrationsAuthAxiosPost({
      'campaigns/*/refresh-entry-rule-product-names': {
        updated: true,
        message: 'Entry rule product names refreshed.',
        rule: null,
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('calls refresh endpoint and shows success message when names are updated', async () => {
    const wrapper = createWrapper(
      { enrollment_rule: MT_SPECIFIC_PURCHASE_ENROLLMENT_RULE },
      { featureFlags: { enableProductNamesRefresh: true } }
    );

    await wrapper.vm.refreshEntryRuleProductNames();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      `campaigns/${CAMAPIGN.uuid}/refresh-entry-rule-product-names`
    );
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Entry rule product names refreshed.',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('campaign.entry_rule.refresh');
  });
});
