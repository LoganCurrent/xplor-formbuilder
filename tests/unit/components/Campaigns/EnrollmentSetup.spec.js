import { mount, shallowMount } from '@vue/test-utils';
import EnrollmentSetup from '@/components/Campaigns/Campaign/EnrollmentSetup';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import pluralize from 'pluralize';
import { createComponentStubs, createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

const propsData = {
  allLiveCheck: false,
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
  },
  total_goal: 0,
  skipped: 0,
  sync_type: null,
};

const mocksOverrides = {
  $filters: {
    singularize: (word) => pluralize.singular(word),
  },
  $route: {
    query: { name: 'campaign overview' },
  },
};

describe('EnrollmentSetup.vue', () => {
  it('Renders properly with archived campaign', async () => {
    const mocksOpts = createDefaultMocks(
      { featureFlags: { newCustomAutomationSegment: true } },
      mocksOverrides
    );
    const wrapper = shallowMount(EnrollmentSetup, {
      props: propsData,
      global: {
        ...mocksOpts.global,
        stubs: createComponentStubs(),
      },
    });

    const tooltip = wrapper.findComponent(ApolloTooltip);
    expect(tooltip.exists()).toBe(true);
  });

  describe('Test new custom automation segment', () => {
    const renderEnrollmentSetup = ({
      featureFlagsOverrides = {
        newCustomAutomationSegment: true,
      },
      stateOverrides = {},
      useEmptyRules = true,
    } = {}) => {
      return mount(EnrollmentSetup, {
        stubs: createComponentStubs(),
        ...createDefaultMocks(
          {
            featureFlags: featureFlagsOverrides,
            state: stateOverrides,
          },
          mocksOverrides
        ),
        propsData: {
          ...propsData,
          campaignProp: {
            ...propsData.campaignProp,
            is_archived: 0,
            enrollment_rule: {
              ...propsData.campaignProp.enrollment_rule,
              ...(useEmptyRules && { rule: [] }),
            },
          },
        },
        selectedOption: null,
        conditions_sidebar: false,
        advanced_rule: false,
        contacts_warning_show: false,
      });
    };
    it('Renders new automation segment component for opening sidebar when feature flag is enabled', async () => {
      const wrapper = renderEnrollmentSetup();

      expect(
        wrapper.find('[data-testid="create-automation-segment"]').exists()
      ).toBe(true);

      expect(wrapper.find('.conditions-sidebar').exists()).toBe(false);

      const button = wrapper.find(
        '[data-testid="create-automation-segment-button"]'
      );
      expect(button.exists()).toBe(true);
      button.trigger('click');
      await nextTick();

      expect(wrapper.find('.conditions-sidebar').exists()).toBe(true);
    });

    it('Does not render new automation segment component when feature flag is disabled', async () => {
      const wrapper = renderEnrollmentSetup({
        featureFlagsOverrides: {
          newCustomAutomationSegment: false,
        },
      });

      expect(
        wrapper.find('[data-testid="create-automation-segment"]').exists()
      ).toBe(false);
    });

    it('Opens Conditions Sidebar on first Edit button click', async () => {
      const wrapper = renderEnrollmentSetup({ useEmptyRules: false });

      expect(wrapper.find('.conditions-sidebar').exists()).toBe(false);

      const editEnrollmentButton = wrapper.find(
        '[data-testid="edit-enrollment-rule-button"]'
      );
      expect(editEnrollmentButton.exists()).toBe(true);
      editEnrollmentButton.trigger('click');

      expect(wrapper.find('.conditions-sidebar').exists()).toBe(false);
      expect(
        wrapper
          .find('[data-testid="advanced-rule-additional-edit-button"]')
          .exists()
      ).toBe(false);
    });

    it('Opens Conditions Sidebar on first Edit button click', async () => {
      const wrapper = renderEnrollmentSetup({ useEmptyRules: false });

      expect(wrapper.find('.conditions-sidebar').exists()).toBe(false);

      const editEnrollmentButton = wrapper.find(
        '[data-testid="edit-enrollment-rule-button"]'
      );
      expect(editEnrollmentButton.exists()).toBe(true);
      editEnrollmentButton.trigger('click');

      expect(wrapper.find('.conditions-sidebar').exists()).toBe(false);
      expect(
        wrapper
          .find('[data-testid="advanced-rule-additional-edit-button"]')
          .exists()
      ).toBe(false);
    });

    it('Renders edit button when sync option is rules_only and user is not super user or hq admin', async () => {
      const wrapper = renderEnrollmentSetup({
        featureFlagsOverrides: {
          newCustomAutomationSegment: false,
        },
        stateOverrides: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
            },
            is_super: false,
            is_hq_admin: false,
          },
        },
        useEmptyRules: false,
      });

      wrapper.setProps({
        ...propsData,
        campaignProp: {
          ...propsData.campaignProp,
          is_archived: 0,
          sync_type: 'rules_only',
        },
      });

      await nextTick();

      const editEnrollmentButton = wrapper.find(
        '[data-testid="edit-enrollment-rule-button"]'
      );
      expect(editEnrollmentButton.exists()).toBe(true);
    });

    it('Renders new automation enrollment rule component when feature flag is enabled', async () => {
      const wrapper = renderEnrollmentSetup();

      expect(wrapper.find('[data-testid="enrollment-rule"]').exists()).toBe(
        true
      );

      expect(
        wrapper
          .find('[data-testid="enrollment-rule"]')
          .text()
          .replace(/\s+/g, ' ')
          .trim()
      ).toBe('Learn more about automation enrollment rule');
    });
  });
});
