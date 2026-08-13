import { mount } from '@vue/test-utils';
import { render, screen } from '@testing-library/vue';
import CampaignSettings from '@/components/Campaigns/Campaign/CampaignSettings.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

describe('CampaignSettings.vue', () => {
  let campaignData;
  let props;
  let mocksOpts;

  const createWrapper = (dataOverrides = {}) => {
    return mount(CampaignSettings, {
      ...mocksOpts,
      propsData: props,
      data() {
        return {
          campaign: { ...campaignData, ...dataOverrides },
        };
      },
    });
  };

  beforeEach(() => {
    campaignData = {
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
        reentry: true,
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
      autoItems: [
        {
          label: 'Click below to run all items of this campaign manually',
          type: 'campaign-items',
          text: 'Run Campaign Items',
        },
        {
          label: 'Click below to run SMS of this campaign manually',
          type: 'auto-sms',
          text: 'Run Campaign SMS',
        },
        {
          label: 'Click below to run Emails of this campaign manually',
          type: 'auto-emails',
          text: 'Run Campaign Emails',
        },
        {
          label: 'Click below to run behavior of this campaign manually',
          type: 'items-behavior',
          text: 'Run Campaign Behavior',
        },
      ],
      runAutoItemsLoading: false,
      currentAutoItemsType: '',
    };

    props = {
      uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
    };

    mocksOpts = createDefaultMocks({
      getters: {
        isBrandBotAdmin: true,
        isCampaignSuperUser: true,
        isStaff: false,
      },
    });
  });

  it('Renders properly with archived campaign', async () => {
    const wrapper = createWrapper();

    expect(wrapper.find('.campaign-container').text()).toContain(
      'Auto-Campaign Settings'
    );
    expect(wrapper.find('[campaign-reentry]').text()).toContain(
      'Campaign Re-Entry'
    );
  });

  it('Does not render reentry if campaign metadata.reentry is false and campaignReentryEnabled is false', async () => {
    const wrapper = createWrapper({ metadata: { reentry: false } });

    expect(wrapper.find('.campaign-container').text()).toContain(
      'Auto-Campaign Settings'
    );
    expect(wrapper.find('[campaign-reentry]').exists()).toBe(false);
  });

  it('Renders reentry if campaignReentryEnabled is true', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.campaignReentryEnabled = true;

    const wrapper = createWrapper({ metadata: { reentry: false } });

    expect(wrapper.find('.campaign-container').text()).toContain(
      'Auto-Campaign Settings'
    );
    expect(wrapper.find('[campaign-reentry]').exists()).toBe(true);
  });

  it('should rename Campaign to Automation', async () => {
    render(CampaignSettings, {
      ...mocksOpts,
      propsData: props,
      data() {
        return {
          campaign: campaignData,
        };
      },
    });

    const inAutomationChoice = await screen.findByLabelText('In Automation');
    expect(inAutomationChoice).toBeInTheDocument();
  });

  it('renders autoItems and triggers campaignRunAutoItems correctly', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.abilityToRunAutoItems = true;
    mocksOpts.mocks.$store.getters.isStaff = true;

    const wrapper = createWrapper();

    // Find one specific auto item
    const emailButton = wrapper.find('[data-test="run-auto-item-auto-emails"]');
    expect(emailButton.exists()).toBe(true);
    expect(emailButton.text()).toBe('Run Campaign Emails');

    const spy = jest.spyOn(wrapper.vm, 'campaignRunAutoItems');
    await emailButton.trigger('click');

    expect(spy).toHaveBeenCalledWith('auto-emails');
  });

  describe('Copy Campaigns section visibility', () => {
    const createWrapperWithAdminStatus = (
      isBrandBotAdmin,
      isStaff = false,
      isFranchise = false
    ) => {
      return mount(CampaignSettings, {
        ...createDefaultMocks({
          state: {
            user: {
              current_account: {
                active_vendors: ['marianatek'],
                franchise: isFranchise,
              },
              is_super: isBrandBotAdmin,
            },
          },
          getters: {
            isBrandBotAdmin,
            isCampaignSuperUser: false,
            isStaff,
            featureFlags: {
              campaignReentryEnabled: false,
              abilityToRunAutoItems: false,
            },
          },
        }),
        propsData: props,
        data() {
          return {
            campaign: campaignData,
          };
        },
      });
    };

    it('shows Copy Campaigns section when user is super admin', async () => {
      const wrapper = createWrapperWithAdminStatus(true);
      await nextTick();

      const html = wrapper.html();
      expect(html).toContain('Copy Campaigns');
      expect(html).toContain('Copy Campaign Over');
    });

    it('hides Copy Campaigns section when user is not super admin but is staff', async () => {
      const wrapper = createWrapperWithAdminStatus(false, true);
      await nextTick();

      const html = wrapper.html();
      expect(html).not.toContain('Copy Campaigns');
      expect(html).not.toContain('Copy Campaign Over');
    });

    it('hides Copy Campaigns section when user is not super admin but has franchise account', async () => {
      const wrapper = createWrapperWithAdminStatus(false, false, true);
      await nextTick();

      const html = wrapper.html();
      expect(html).not.toContain('Copy Campaigns');
      expect(html).not.toContain('Copy Campaign Over');
    });

    it('hides Copy Campaigns section when user is not super admin, not staff, and not franchise', async () => {
      const wrapper = createWrapperWithAdminStatus(false, false, false);
      await nextTick();

      const html = wrapper.html();
      expect(html).not.toContain('Copy Campaigns');
      expect(html).not.toContain('Copy Campaign Over');
    });
  });
});
