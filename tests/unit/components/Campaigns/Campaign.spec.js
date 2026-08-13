import Campaign from '@/components/Campaigns/Campaign/Campaign';
import EventBus from '@/event-bus';
import { campaignsModule } from '@/store/modules/campaigns';
import { mount } from '@vue/test-utils';
import pluralize from 'pluralize';
import { createComponentStubs, createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
}));

jest.mock('tinymce/plugins/autoresize', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/link', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/lists', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/paste', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/textcolor', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/wordcount', () => ({}), { virtual: true });
jest.mock('tinymce/themes/modern', () => ({}), { virtual: true });

const featureFlags = {
  campaignPageV2: true,
  newCustomAutomationSegment: true,
};

const wrapper = mount(Campaign, {
  ...createDefaultMocks({ featureFlags }),
  propsData: {
    show_campaign_stats: false,
    campaign_prop: {
      id: 88203,
      uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
      name: 'test campaign',
      paused_at: null,
      turned_on_at: null,
      enrollment_rule: {
        rule: [],
      },
      goals: [],
    },
    campaignIsArchived: false,
  },
  stubs: createComponentStubs(),
});

describe('Campaign.vue', () => {
  const defaultMocksOpts = createDefaultMocks(
    { featureFlags },
    { $filters: { singularize: (word) => pluralize.singular(word) } }
  );

  it('Renders properly with archived campaign', async () => {
    const wrapper = mount(Campaign, {
      ...defaultMocksOpts,
      propsData: {
        uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
        campaign_prop: {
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
          deleted_at: '2023-05-11 20:53:12',
          description: '',
          is_archived: 1,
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
        },
        globalLoading: false,
        loading: false,
        show_contact_activity: false,
        show_campaign_stats: false,
        campaign_item_name: false,
        campaign_item_type: null,
        show_add_task_dropdown: false,
        show_add_message_dropdown: false,
        show_campaign_goal_name: false,
        selectedGoal: null,
        conditions_sidebar: false,
        goals_sidebar: false,
        edit_goals: false,
        edit_exit: false,
        show_options: false,
        campaign: null,
        campaign_items: [],
        contacts_expire: false,
        contacts_exit_complete: false,
        expiration_days: 1,
        loading_items: true,
        pop_visible: false,
        show_campaign_name_save_btn: false,
        contacts_warning_show: false,
      },
    });
    expect(
      wrapper.find('[data-test-auto-action-add-button][disabled]').exists()
    ).toBe(true);
    expect(
      wrapper.find('[data-test-auto-message-add-button][disabled]').exists()
    ).toBe(true);
  });

  it('renders sync label when campaign is sync with rules_only option', async () => {
    const wrapper = mount(Campaign, {
      ...defaultMocksOpts,
      propsData: {
        uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
        campaign_prop: {
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          enrollment_rule: {
            rule: [],
          },
          goals: [],
          sync_type: 'rules_only',
        },
      },
    });
    await nextTick();

    const syncLabel = wrapper.find('.sync-lock-cont');
    expect(syncLabel.exists()).toBe(true);
    const rulesOnlySyncLabel = wrapper.find(
      '[data-test-rules-only-sync-option]'
    );
    expect(rulesOnlySyncLabel.exists()).toBe(true);
    expect(rulesOnlySyncLabel.text()).toBe(
      'This is an HQ synced campaign. Content is Locked.'
    );
  });

  it('Renders properly with default campaign', async () => {
    const wrapper = mount(Campaign, {
      ...defaultMocksOpts,
      propsData: {
        campaignProp: {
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
          description: 'this is a really nice description',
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
        },
        show_campaign_name_save_btn: false,
        description: '',
        description_valid: true,
        description_count: 0,
        focus_description: false,
      },
    });

    expect(
      wrapper.find('[data-test-auto-action-add-button][disabled]').exists()
    ).toBe(false);
    expect(
      wrapper.find('[data-test-auto-message-add-button][disabled]').exists()
    ).toBe(false);
  });

  it("should rename Campaign to Automation'", async () => {
    const wrapper = mount(Campaign, {
      ...defaultMocksOpts,
      propsData: {
        campaignProp: {
          id: 88203,
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          name: 'bt test 2',
          account_id: 3494,
          is_archived: 0,
        },
      },
    });

    await nextTick();

    const autoActionsAutomation = wrapper.find(
      "[data-testid='auto-actions-automation']"
    );
    const autoMessagesAutomation = wrapper.find(
      "[data-testid='auto-messages-automation']"
    );

    expect(autoActionsAutomation.exists()).toBe(true);
    expect(autoActionsAutomation.text().replace(/\s+/g, ' ').trim()).toBe(
      'Auto-Actions to Contacts in this Automation Group Name'
    );

    expect(autoMessagesAutomation.exists()).toBe(true);
    expect(autoMessagesAutomation.text().replace(/\s+/g, ' ').trim()).toBe(
      'Auto-Messages to Contacts in this Automation Group Name'
    );
  });

  it('renders new alternative exit criteria wrapper when feature flag is enabled', () => {
    const wrapper = mount(Campaign, {
      ...createDefaultMocks({ featureFlags }),
      propsData: {
        show_campaign_stats: false,
        campaign_prop: {
          id: 88203,
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          name: 'test campaign',
          paused_at: null,
          turned_on_at: null,
          enrollment_rule: {
            rule: [],
          },
          goals: [],
        },
        campaignIsArchived: false,
      },
    });

    expect(wrapper.find('.exit-criteria').exists()).toBe(true);
  });

  it('renders new alternative exit criteria wrapper when feature flag is enabled', () => {
    expect(wrapper.find('.exit-criteria').exists()).toBe(true);
  });

  it('renders new alternative exit criteria wrapper when feature flag is enabled', () => {
    expect(wrapper.find('.exit-criteria').exists()).toBe(true);
  });

  it('should be two components present for goal setup', async () => {
    const goalSetupList = wrapper.findAll('[data-test-goal-setup]');
    expect(goalSetupList.length).toBe(2);
  });

  it('updates item name in the list', () => {
    const wrapper = mount(Campaign, {
      ...createDefaultMocks({ featureFlags }),
      data() {
        return {
          goals: [{ id: 1, name: 'Old Goal' }],
          alternative_exit: [{ id: 1, name: 'Old Alternative exit' }],
        };
      },
    });
    //testing updateItemName function with type goals
    wrapper.vm.updateItemName('goals', { id: 1, name: 'New Goal' });
    expect(wrapper.vm.goals[0].name).toBe('New Goal');

    //testing updateItemName function with type alternative_exit
    wrapper.vm.updateItemName('alternative_exit', {
      id: 1,
      name: 'New Alternative Exit',
    });
    expect(wrapper.vm.alternative_exit[0].name).toBe('New Alternative Exit');
  });

  it('updateExitRuleDrawer toggles drawer state on goals', () => {
    const wrapper = mount(Campaign, {
      ...createDefaultMocks({ featureFlags }),
      data() {
        return {
          goals: [{ id: 1, name: 'Goal 1', drawer: false }],
          alternative_exit: [],
        };
      },
    });

    const goal = wrapper.vm.goals[0];
    wrapper.vm.updateExitRuleDrawer('goals', goal);

    expect(wrapper.vm.goals[0].drawer).toBe(true);
  });

  it('updateExitRuleDrawer toggles drawer state on alternative_exit', () => {
    const wrapper = mount(Campaign, {
      ...createDefaultMocks({ featureFlags }),
      data() {
        return {
          goals: [],
          alternative_exit: [{ id: 2, name: 'Exit 1', drawer: true }],
        };
      },
    });

    const goal = wrapper.vm.alternative_exit[0];
    wrapper.vm.updateExitRuleDrawer('alternative_exit', goal);

    expect(wrapper.vm.alternative_exit[0].drawer).toBe(false);
  });

  it('updates goals when event is triggered with type "goal"', () => {
    let handler;
    EventBus.$on.mockImplementation((event, cb) => {
      if (event === 'goal_name.updated') {
        handler = cb;
      }
    });

    const wrapper = mount(Campaign, {
      ...createDefaultMocks({ featureFlags }),
      data() {
        return {
          goals: [{ id: 1, name: 'Old Goal' }],
          alternative_exit: [{ id: 1, name: 'Old Alternative exit' }],
        };
      },
    });

    handler({ type: 'goal', id: 1, name: 'Updated Goal' });
    expect(wrapper.vm.goals[0].name).toBe('Updated Goal');

    handler({
      type: 'alternative_exit',
      id: 1,
      name: 'Updated Alternative Exit',
    });
    expect(wrapper.vm.alternative_exit[0].name).toBe(
      'Updated Alternative Exit'
    );
  });

  it('refetches campaign when campaign.entry_rule.refresh is emitted', () => {
    let refreshHandler;
    EventBus.$on.mockImplementation((event, cb) => {
      if (event === 'campaign.entry_rule.refresh') {
        refreshHandler = cb;
      }
    });

    const wrapper = mount(Campaign, {
      ...createDefaultMocks({ featureFlags }),
      propsData: {
        uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
        campaign_prop: {
          id: 88203,
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          enrollment_rule: { rule: [] },
          goals: [],
        },
      },
    });
    const fetchCampaignSpy = jest
      .spyOn(wrapper.vm, 'fetchCampaign')
      .mockResolvedValue();

    refreshHandler();

    expect(fetchCampaignSpy).toHaveBeenCalled();
  });

  describe('campaignsModule - hideButtons', () => {
    let state;

    beforeEach(() => {
      state = {
        ...campaignsModule.state,
        hideButtons: false,
      };
    });

    it('mutation: SET_HIDE_BUTTONS sets hideButtons to true', () => {
      campaignsModule.mutations.SET_HIDE_BUTTONS(state, true);
      expect(state.hideButtons).toBe(true);
    });

    it('mutation: SET_HIDE_BUTTONS sets hideButtons to false', () => {
      campaignsModule.mutations.SET_HIDE_BUTTONS(state, false);
      expect(state.hideButtons).toBe(false);
    });

    it('getter: hideButtons returns current value', () => {
      state.hideButtons = true;
      const result = campaignsModule.getters.hideButtons(state);
      expect(result).toBe(true);
    });

    it('action: setHideButtons commits SET_HIDE_BUTTONS with correct value', () => {
      const commit = jest.fn();
      campaignsModule.actions.setHideButtons({ commit }, true);
      expect(commit).toHaveBeenCalledWith('SET_HIDE_BUTTONS', true);
    });
  });

  it('renders HQ back link when campaign is HQ synced and user is BrandBot admin or HQ', () => {
    const wrapper = mount(Campaign, {
      ...createDefaultMocks({
        featureFlags,
        state: {
          user: {
            current_account: {
              family: { account_id: 123 },
            },
          },
        },
      }),
      propsData: {
        campaign_prop: {
          id: 1,
          uuid: 'some-uuid',
          name: 'HQ Synced Campaign',
          sync_type: 'sync_lock',
          enrollment_rule: { rule: [] },
          franchise_campaign: { uuid: 'hq-campaign-uuid' },
        },
      },
    });

    const backLink = wrapper.find('[data-test-back-link]');
    expect(backLink.exists()).toBe(true);
    expect(backLink.text().trim()).toBe('See HQ Automation');
  });

  describe('AggregatedOverview Visibility', () => {
    const createWrapperForAggregatedOverview = (
      campaignProp = {},
      featureFlagsOverrides = {},
      gettersOverrides = {}
    ) => {
      const defaultCampaign = {
        id: 88203,
        uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
        name: 'test campaign',
        franchise_campaign_id: null,
        enrollment_rule: { rule: [] },
        goals: [],
        ...campaignProp,
      };
      const mocksOpts = createDefaultMocks({
        featureFlags: { ...featureFlagsOverrides },
        getters: {
          isHQ: true,
          ...gettersOverrides,
        },
      });

      return mount(Campaign, {
        ...mocksOpts,
        propsData: {
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          campaign_prop: defaultCampaign,
        },
        stubs: createComponentStubs([
          'AggregatedOverview',
          'CampaignOverviewButtons',
        ]),
      });
    };

    it('should show AggregatedOverview when all conditions are met', () => {
      const wrapper = createWrapperForAggregatedOverview({
        status: 'active',
        count_synced_child_accounts: 5,
      });

      const aggregatedOverview = wrapper.findComponent({
        name: 'AggregatedOverview',
      });
      expect(aggregatedOverview.exists()).toBe(true);
      expect(aggregatedOverview.props('countOfSyncedChildAccounts')).toBe(5);
    });

    it('should show AggregatedOverview when campaign status is paused', () => {
      const wrapper = createWrapperForAggregatedOverview({
        status: 'paused',
        count_synced_child_accounts: 5,
      });

      const aggregatedOverview = wrapper.findComponent({
        name: 'AggregatedOverview',
      });
      expect(aggregatedOverview.exists()).toBe(true);
      expect(aggregatedOverview.props('countOfSyncedChildAccounts')).toBe(5);
    });

    it('should show AggregatedOverview when campaign is not active but have synced child accounts', () => {
      const wrapper = createWrapperForAggregatedOverview({
        status: 'draft',
        count_synced_child_accounts: 5,
      });

      expect(
        wrapper.findComponent({ name: 'AggregatedOverview' }).exists()
      ).toBe(true);
    });

    it('should hide AggregatedOverview when no synced child accounts', () => {
      const wrapper = createWrapperForAggregatedOverview({
        status: 'active',
        count_synced_child_accounts: 0,
      });

      expect(
        wrapper.findComponent({ name: 'AggregatedOverview' }).exists()
      ).toBe(false);
    });

    it('should hide AggregatedOverview when not HQ', () => {
      const wrapper = createWrapperForAggregatedOverview(
        {
          status: 'active',
          count_synced_child_accounts: 5,
        },
        {},
        { isHQ: false }
      );

      expect(
        wrapper.findComponent({ name: 'AggregatedOverview' }).exists()
      ).toBe(false);
    });

    it('should show AggregatedOverview when conditions are met', () => {
      const wrapper = createWrapperForAggregatedOverview({
        id: 12345,
        status: 'active',
        count_synced_child_accounts: 5,
      });

      const aggregatedOverview = wrapper.findComponent({
        name: 'AggregatedOverview',
      });
      expect(aggregatedOverview.exists()).toBe(true);
      expect(aggregatedOverview.props('campaignId')).toBe(12345);
      expect(aggregatedOverview.props('countOfSyncedChildAccounts')).toBe(5);
    });

    it('should hide AggregatedOverview but conditions are not met', () => {
      const wrapper = createWrapperForAggregatedOverview({
        status: 'active',
        count_synced_child_accounts: 0,
      });

      expect(
        wrapper.findComponent({ name: 'AggregatedOverview' }).exists()
      ).toBe(false);
    });

    it('should not show AggregatedOverview for child account', () => {
      const wrapper = createWrapperForAggregatedOverview(
        { status: 'active', franchise_campaign_id: 'franchise-uuid' },
        {},
        { isHQ: false }
      );

      expect(
        wrapper.findComponent({ name: 'AggregatedOverview' }).exists()
      ).toBe(false);
    });
  });

  describe('CampaignPerformanceV2 Visibility', () => {
    const createWrapperForPerformanceV2 = (
      campaignProp = {},
      featureFlagsOverrides = {},
      gettersOverrides = {}
    ) => {
      const defaultCampaign = {
        id: 88203,
        uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
        name: 'test campaign',
        franchise_campaign_id: null,
        enrollment_rule: { rule: [] },
        goals: [],
        ...campaignProp,
      };
      const mocksOpts = createDefaultMocks({
        featureFlags: { ...featureFlagsOverrides },
        getters: {
          isHQ: true,
          ...gettersOverrides,
        },
      });

      return mount(Campaign, {
        ...mocksOpts,
        propsData: {
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          campaign_prop: defaultCampaign,
        },
        stubs: createComponentStubs([
          'AggregatedOverview',
          'CampaignPerformanceV2',
          'CampaignOverviewButtons',
        ]),
      });
    };

    it('should show CampaignPerformanceV2 when all conditions are met', () => {
      const wrapper = createWrapperForPerformanceV2({
        status: 'active',
        count_synced_child_accounts: 0,
      });

      const performanceV2 = wrapper.findComponent({
        name: 'CampaignPerformanceV2',
      });
      expect(performanceV2.exists()).toBe(true);
      expect(performanceV2.props('campaign')).toEqual(
        expect.objectContaining({
          status: 'active',
          count_synced_child_accounts: 0,
        })
      );
    });

    it('should hide CampaignPerformanceV2 when campaign is not active', () => {
      const wrapper = createWrapperForPerformanceV2({
        status: 'draft',
        count_synced_child_accounts: 0,
      });

      expect(
        wrapper.findComponent({ name: 'CampaignPerformanceV2' }).exists()
      ).toBe(false);
    });

    it('should hide CampaignPerformanceV2 when has synced child accounts', () => {
      const wrapper = createWrapperForPerformanceV2({
        status: 'active',
        count_synced_child_accounts: 5,
      });

      expect(
        wrapper.findComponent({ name: 'CampaignPerformanceV2' }).exists()
      ).toBe(false);
    });
  });

  describe('Campaign Page V2 Styling', () => {
    const createWrapperForCampaignPageV2 = (
      campaignProp = {},
      featureFlagsOverrides = {},
      gettersOverrides = {}
    ) => {
      const defaultCampaign = {
        id: 88203,
        uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
        name: 'test campaign',
        paused_at: null,
        turned_on_at: '2023-01-01T00:00:00Z',
        enrollment_rule: {
          rule: [],
        },
        goals: [],
        ...campaignProp,
      };

      return mount(Campaign, {
        ...createDefaultMocks({
          featureFlags: { ...featureFlagsOverrides },
          getters: {
            isHQ: true,
            ...gettersOverrides,
          },
        }),
        propsData: {
          show_campaign_stats: false,
          campaign_prop: defaultCampaign,
          campaignIsArchived: false,
        },
        stubs: createComponentStubs(),
      });
    };

    it('should show v2 CSS classes when campaignPageV2 feature flag is enabled', async () => {
      const wrapper = createWrapperForCampaignPageV2(
        {},
        { campaignPageV2: true }
      );

      await nextTick();

      const card = wrapper.find('.card.settings');
      expect(card.exists()).toBe(true);
      expect(card.classes()).toContain('card-v2');
    });
  });
});
