import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import CampaignSettings from '@/components/Campaigns/Campaign/CampaignSettings.vue';
import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getMemberships: jest.fn().mockResolvedValue({
    memberships: [],
  }),
  templatePurposes: jest.fn().mockResolvedValue({
    purposes: [{ id: 1, name: 'Marketing' }],
  }),
  templateSuites: jest.fn().mockResolvedValue({
    suites: [{ id: 2, name: 'Basic' }],
  }),
}));

const CAMPAIGN_CHANGE_EVENT = {
  full_name: 'Jane Doe',
  email: 'jane@test.com',
  event_type: 'enrolled',
  event_date: { date: '2025-01-01 12:00:00' },
};

describe('CampaignSettings.vue Apollo tests', () => {
  let mocksOpts;
  let wrapper;
  let campaignData = {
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
      rule: [],
      id: 1156583,
      count: 0,
      enrolled: null,
    },
    goals: [],
    total_goal: 0,
    skipped: 0,
    sync_type: null,
    autoItems: [],
    runAutoItemsLoading: false,
    currentAutoItemsType: '',
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/children': {
        children: [{ id: 99, name: 'Target Account' }],
      },
      'bridge/campaign-event-history': { data: [CAMPAIGN_CHANGE_EVENT] },
      'access-group': {
        current_access_groups: [{ group_id: 5, group_name: 'QA Group' }],
        available_groups: [],
      },
      'campaigns/*': { campaign: campaignData },
    });
    setupIntegrationsAuthAxiosPost({
      '/campaigns/templates': { message: 'Template saved' },
      'campaigns/debug': {
        buffer: {
          data: [
            {
              uuid: 'bdfaeea4-898f-11f0-9ae6-0e969b09e329',
              email: 'test+samra@gmail.com',
              created_at: '2025-09-04 14:01:11',
              id_buffer: 2505935897,
              dev_condition_version: 0,
              dev_condition_total: 0,
            },
          ],
          total: 1,
          per_page: 10,
        },
      },
      'campaigns/debug/clear-buffer': { message: 'Buffer cleared' },
      'campaigns/replicate': { message: 'Campaign copied' },
    });
  });

  const renderComponent = ({
    gettersOverrides = {},
    stateOverrides = {},
  } = {}) => {
    mocksOpts = createDefaultMocks({
      getters: { isStaff: true, ...gettersOverrides },
      state: { ...stateOverrides },
    });
    wrapper = render(CampaignSettings, {
      propsData: {
        uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
      },
      ...mocksOpts,
      stubs: ['router-link'],
    });
    return wrapper;
  };

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component initialization', () => {
    it('loads campaign via authAxios on mount and displays campaign name', async () => {
      renderComponent();

      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        `campaigns/${campaignData.uuid}`,
        expect.objectContaining({
          params: expect.objectContaining({ include: 1 }),
        })
      );
      expect(await screen.findByText('bt test 2')).toBeInTheDocument();
    });

    it('loads buffer list via campaignDebug when staff user views settings', async () => {
      renderComponent();

      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'campaigns/debug',
        { campaign_id: campaignData.id },
        { params: { page: 1 } }
      );
      expect(await screen.findByText('test+samra@gmail.com')).toBeInTheDocument();
      expect(await screen.findByText('Buffer List (1)')).toBeInTheDocument();
    });

    it('clears buffer list via campaignDebugClearBuffer when Clear is clicked', async () => {
      const mocksOpts = createDefaultMocks({
        getters: { isStaff: true },
      });
      render(CampaignSettings, {
        propsData: { uuid: campaignData.uuid },
        ...mocksOpts,
        stubs: ['router-link'],
      });

      await flushPromises();

      fireEvent.click(await screen.findByText('Clear the buffer list'));
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'campaigns/debug/clear-buffer',
        { campaign_id: campaignData.id }
      );
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Buffer cleared' },
      });
    });

    it('should render the xpl-pagination', async () => {
      renderComponent();

      await flushPromises();

      const clearButton = await screen.findByText('Clear the buffer list');
      expect(clearButton).toBeInTheDocument();

      await waitFor(() => {
        const container = clearButton.closest('.bb-card__body');
        expect(container).toBeTruthy();

        const pagination = container.querySelector('.xpl-pagination__pager');
        expect(pagination).toBeTruthy();
      });
    });

    it('loads campaign change events via authAxios when campaign settings mount', async () => {
      renderComponent({
        gettersOverrides: {
          isBrandBotAdmin: true,
        },
      });

      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'bridge/campaign-event-history',
        {
          params: {
            campaign_id: campaignData.id,
            page_size: 6,
            pull_items: 0,
          },
        }
      );
      expect(await screen.findByText('Campaign Events')).toBeInTheDocument();
      expect(await screen.findByText('Jane Doe')).toBeInTheDocument();
      expect(await screen.findByText('jane@test.com')).toBeInTheDocument();
      expect(await screen.findByText('enrolled')).toBeInTheDocument();
    });
  });

  describe('Copy Campaigns section visibility', () => {
    it('shows Copy Campaigns section when user is super admin', async () => {
      renderComponent({
        gettersOverrides: {
          isBrandBotAdmin: true,
          isStaff: false,
        },
        stateOverrides: {
          user: {
            current_account: {
              franchise: false,
            },
          },
        },
      });

      await flushPromises();

      const copyCampaignsHeading = await screen.findByText('Copy Campaigns');
      expect(copyCampaignsHeading).toBeInTheDocument();

      const copyButton = await screen.findByText('Copy Campaign Over');
      expect(copyButton).toBeInTheDocument();
    });

    it('hides Copy Campaigns section when user is not super admin', async () => {
      renderComponent({
        gettersOverrides: {
          isBrandBotAdmin: false,
          isStaff: true,
        },
        stateOverrides: {
          user: {
            current_account: {
              franchise: true,
            },
          },
        },
      });

      await flushPromises();

      const copyCampaignsHeading = screen.queryByText('Copy Campaigns');
      expect(copyCampaignsHeading).not.toBeInTheDocument();

      const copyButton = screen.queryByText('Copy Campaign Over');
      expect(copyButton).not.toBeInTheDocument();
    });

    it('replicates campaign via authAxios when Copy Campaign Over is clicked', async () => {
      const mocksOpts = createDefaultMocks({
        getters: { isBrandBotAdmin: true, isStaff: false },
      });
      const wrapper = mount(CampaignSettings, {
        propsData: { uuid: campaignData.uuid },
        ...mocksOpts,
        stubs: ['router-link'],
      });

      await flushPromises();

      await wrapper.setData({ target_account_id: 99 });

      await wrapper
        .findAllComponents({ name: 'ApolloButton' })
        .find((button) => button.text() === 'Copy Campaign Over')
        .trigger('click');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('campaigns/replicate', {
        campaign_id: campaignData.id,
        target_account_id: 99,
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Campaign copied' },
      });
    });
  });

  describe('campaign template access', () => {
    it('loads template access groups via authAxios on mount', async () => {
      const mocksOpts = createDefaultMocks({
        getters: { isBrandBotAdmin: true, isStaff: false },
      });
      const wrapper = mount(CampaignSettings, {
        propsData: { uuid: campaignData.uuid },
        ...mocksOpts,
        stubs: ['router-link'],
      });

      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('access-group');
      expect(wrapper.vm.template_access_groups).toEqual([
        { group_id: 5, group_name: 'QA Group' },
      ]);
    });

    it('saves campaign template via authAxios when Create is clicked', async () => {
      const mocksOpts = createDefaultMocks({
        getters: { isBrandBotAdmin: true, isStaff: false },
      });
      const wrapper = mount(CampaignSettings, {
        propsData: { uuid: campaignData.uuid },
        ...mocksOpts,
        stubs: ['router-link'],
      });

      await flushPromises();

      await wrapper.setData({
        template_group_save_data: {
          name: 'Summer Promo',
          campaign_description: 'Seasonal automation template',
          template_group_id: 5,
          email_purpose_id: 1,
          email_suite_id: 2,
        },
      });

      await wrapper
        .findAllComponents({ name: 'ApolloButton' })
        .find((button) => button.text() === 'Create')
        .trigger('click');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('/campaigns/templates', {
        campaign_id: campaignData.id.toString(),
        email_purpose_id: 1,
        email_suite_id: 2,
        name: 'Summer Promo',
        description: 'Seasonal automation template',
        group_id: 5,
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Template saved' },
      });
    });
  });

  describe('Campaign tools', () => {
    beforeEach(() => {
      setupIntegrationsAuthAxiosPost({
        '/campaigns/templates': { message: 'Template saved' },
        'campaigns/debug': {
          buffer: {
            data: [],
            total: 0,
            per_page: 10,
          },
        },
        'campaigns/debug/clear-buffer': { message: 'Buffer cleared' },
        'campaigns/debug/run-goals': { message: 'Goals run successfully' },
        'campaigns/debug/run-entry': { message: 'Enrollment run successfully' },
        'campaigns/debug/run-auto-emails': { message: 'Auto-emails run successfully' },
        'campaigns/replicate': { message: 'Campaign copied' },
        'campaigns/export': { message: 'Export initiated' },
      });
    });

    it('runs campaign goals via authAxios when Run Goals is clicked', async () => {
      const mocksOpts = createDefaultMocks({
        getters: { isStaff: true },
      });
      const wrapper = mount(CampaignSettings, {
        propsData: { uuid: campaignData.uuid },
        ...mocksOpts,
        stubs: ['router-link'],
      });

      await flushPromises();

      const runGoalsButton = wrapper
        .findAllComponents({ name: 'ApolloButton' })
        .find((button) => button.text() === 'Run Goals');
      await runGoalsButton.trigger('click');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'campaigns/debug/run-goals',
        { campaign_id: campaignData.id }
      );
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Goals run successfully' },
      });
    });

    it('runs campaign enrollment via authAxios when Run Enrollment is clicked', async () => {
      const mocksOpts = createDefaultMocks({
        getters: { isStaff: true },
      });
      const wrapper = mount(CampaignSettings, {
        propsData: { uuid: campaignData.uuid },
        ...mocksOpts,
        stubs: ['router-link'],
      });

      await flushPromises();

      const runEnrollmentButton = wrapper
        .findAllComponents({ name: 'ApolloButton' })
        .find((button) => button.text() === 'Run Enrollment');
      await runEnrollmentButton.trigger('click');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'campaigns/debug/run-entry',
        { campaign_id: campaignData.id }
      );
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Enrollment run successfully' },
      });
    });

    it('runs auto-items via authAxios when Run Auto-Item button is clicked', async () => {
      const mocksOpts = createDefaultMocks({
        getters: { isStaff: true, featureFlags: { abilityToRunAutoItems: true } },
      });
      const wrapper = mount(CampaignSettings, {
        propsData: { uuid: campaignData.uuid },
        ...mocksOpts,
        stubs: ['router-link'],
      });

      await flushPromises();

      await wrapper.setData({
        autoItems: [{ type: 'auto-emails', label: 'Run Auto-Emails', text: 'Run Campaign Emails' }],
      });
      await flushPromises();

      const runAutoItemButton = wrapper.find('[data-test="run-auto-item-auto-emails"]');
      const apolloButton = runAutoItemButton.findComponent({ name: 'ApolloButton' });
      await apolloButton.trigger('click');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'campaigns/debug/run-auto-emails',
        { campaign_id: campaignData.id }
      );
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Auto-emails run successfully' },
      });
    });

    it('exports campaign data via authAxios when Export is clicked', async () => {
      const mocksOpts = createDefaultMocks({
        getters: { isStaff: true },
      });
      const wrapper = mount(CampaignSettings, {
        propsData: { uuid: campaignData.uuid },
        ...mocksOpts,
        stubs: ['router-link'],
      });

      await flushPromises();

      await wrapper.setData({ export_type: 'enrolled' });
      await flushPromises();

      const exportButton = wrapper
        .findAllComponents({ name: 'ApolloButton' })
        .find((button) => button.text() === 'Export');
      await exportButton.trigger('click');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('campaigns/export', {
        campaign_id: campaignData.id,
        export_type: 'enrolled',
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Downloading...',
      });
    });
  });
});
