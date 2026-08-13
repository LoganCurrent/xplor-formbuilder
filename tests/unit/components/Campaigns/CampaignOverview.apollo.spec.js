import { render, screen, waitFor, fireEvent } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import * as api from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';
import CampaignOverview from '@/components/Campaigns/Campaign/CampaignOverview.vue';

jest.mock('@/api', () => ({
  getCampaign: jest.fn(),
  getCampaignItems: jest.fn(),
}));

const campaign = {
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

const PROPS_DATA = {
  uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251',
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

describe('CampaignOverview.vue ApolloPopover states', () => {
  let wrapper;

  beforeEach(async () => {
    jest.clearAllMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }

    // default API mocks can be overridden per test if needed
    api.getCampaign.mockResolvedValue({
      campaign,
    });
    api.getCampaignItems.mockResolvedValue({ campaign_items: [] });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  const renderComponent = ({ campaignOverrides = {} } = {}) => {
    wrapper = render(CampaignOverview, {
      propsData: {
        ...PROPS_DATA,
        campaign: { ...campaign, ...campaignOverrides },
      },
      data() {
        return {
          campaign: { ...campaign, ...campaignOverrides },
          show_options: false,
        };
      },
      ...createDefaultMocks(),
      stubs: ['router-link', 'router-view'],
    });
    return wrapper;
  };

  it('renders ApolloPopover for Start button', async () => {
    renderComponent();

    await flushPromises();

    const startButton = await screen.findByText('Start');
    expect(startButton).toBeInTheDocument();

    const titleText = await screen.findByText('Heads up');
    expect(titleText).toBeInTheDocument();

    await waitFor(() => {
      const popover = titleText.closest('.xpl-popover');
      expect(popover).toBeTruthy();
    });
  });
  it('renders ApolloTooltip for Options and Sync Child Accounts buttons when campaign is archived', async () => {
    api.getCampaign.mockResolvedValue({
      campaign: { ...campaign, is_archived: 1 },
    });
    renderComponent({
      campaignOverrides: { is_archived: 1 },
    });

    await flushPromises();

    const optionsButton = await screen.findByText('Options');
    expect(optionsButton).toBeInTheDocument();

    const syncChildAccountsButton = await screen.findByText(
      'Sync Child Accounts'
    );
    expect(syncChildAccountsButton).toBeInTheDocument();

    await waitFor(() => {
      const tooltipContainer = optionsButton.closest('.xpl-tooltip-container');
      expect(tooltipContainer).toBeTruthy();

      const syncChildAccountsTooltip = syncChildAccountsButton.closest(
        '.xpl-tooltip-container'
      );
      expect(syncChildAccountsTooltip).toBeTruthy();
    });
  });

  it('shows ApolloPopover when Start button is clicked', async () => {
    renderComponent();

    await flushPromises();

    const startButton = await screen.findByText('Start');
    expect(startButton).toBeInTheDocument();

    fireEvent.click(startButton);
    await flushPromises();

    // Verify the popover content is visible
    const popoverHeader = await screen.findByText('Heads up');
    expect(popoverHeader).toBeInTheDocument();

    await waitFor(() => {
      expect(popoverHeader).toBeVisible();
    });

    const popoverText = await screen.findByText(
      'You have automated items that are not set live.'
    );
    expect(popoverText).toBeInTheDocument();

    const startAutomationButton = await screen.findByText('Start Automation');
    expect(startAutomationButton).toBeInTheDocument();
  });
});
