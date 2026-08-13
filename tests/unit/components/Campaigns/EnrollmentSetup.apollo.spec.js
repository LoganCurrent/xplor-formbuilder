import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import pluralize from 'pluralize';
import { createDefaultMocks } from 'tests/test-helpers';
import EnrollmentSetup from '@/components/Campaigns/Campaign/EnrollmentSetup.vue';

const PROPS_DATA = {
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
      rule: [],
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

describe('CampaignOverview.vue ApolloPopover states', () => {
  let wrapper;

  beforeEach(async () => {
    jest.clearAllMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  const renderComponent = ({
    featureFlagsOverrides = {},
    emptyEnrollmentRule = false,
  } = {}) => {
    const propsData = {
      ...PROPS_DATA,
    };

    if (emptyEnrollmentRule) {
      propsData.campaignProp.enrollment_rule.rule = [];
    } else {
      propsData.campaignProp.enrollment_rule.rule = [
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
      ];
    }

    const mocksOpts = createDefaultMocks({
      featureFlags: { ...featureFlagsOverrides },
    });
    mocksOpts.mocks.$filters.singularize = (word) => pluralize.singular(word);
    mocksOpts.mocks.$route.query = { name: 'campaign overview' };

    wrapper = render(EnrollmentSetup, {
      propsData,
      ...mocksOpts,
      stubs: ['router-link', 'router-view'],
    });
    return wrapper;
  };

  it('renders ApolloTooltip for Edit button when enrollment rule is not empty', async () => {
    renderComponent();

    await flushPromises();

    const editButton = await screen.findByText('Edit');
    expect(editButton).toBeInTheDocument();

    await waitFor(() => {
      const editTooltip = editButton.closest('.xpl-tooltip-container');
      expect(editTooltip).toBeTruthy();
    });
  });

  it('renders ApolloTooltip for Custom Rule button when enrollment rule is empty', async () => {
    renderComponent({
      emptyEnrollmentRule: true,
    });

    await flushPromises();

    const titleText = await screen.findByText('Custom Rule');
    expect(titleText).toBeInTheDocument();

    await waitFor(() => {
      const customRuleTooltip = titleText.closest('.xpl-tooltip-container');
      expect(customRuleTooltip).toBeTruthy();
    });
  });
});
