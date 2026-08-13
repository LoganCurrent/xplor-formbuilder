import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import Campaigns from '@/components/Campaigns/Campaigns';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import * as api from '@/api';
import { createComponentStubs, createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCampaignFolder: jest.fn(),
  linkCampaignToGroup: jest.fn(),
  updateCampaignOrderInCampaignFolder: jest.fn(),
  updateCampaignOrder: jest.fn(),
  fetchCampaignGroups: jest.fn(),
}));

describe('Campaigns.vue', () => {
  let mockCampaignsResponse;
  let mockArchivedCampaignsResponse;
  let wrapper;

  const renderComponent = () => {
    wrapper = render(Campaigns, {
      ...createDefaultMocks(),
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();

    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }

    mockCampaignsResponse = {
      campaigns: [
        {
          id: 134273,
          uuid: '5d4f282f-1f75-4c67-8a45-cfb18e1e97b9',
          name: 'test',
          no_goals: 1,
          turned_on_at: null,
          paused_at: null,
          created_at: '2023-05-18 20:44:10',
          updated_at: '2023-05-18 20:44:10',
          order: null,
          deleted_at: null,
          description: null,
          is_archived: 0,
          sync_type: null,
          total: 0,
          current: 0,
          goal: 0,
        },
        {
          id: 134201,
          uuid: '3210e2a2-76f4-4bc3-9fee-adc75d01573c',
          name: 'prod tag test',
          no_goals: 1,
          turned_on_at: null,
          paused_at: '2023-05-18 16:49:16',
          created_at: '2023-05-18 14:30:45',
          updated_at: '2023-05-18 16:52:45',
          order: null,
          deleted_at: null,
          description: null,
          is_archived: 0,
          sync_type: 'standard',
          total: 0,
          current: 0,
          goal: 0,
        },
        {
          id: 133983,
          uuid: '610bbff7-d5cd-468e-bd87-798a77328f3f',
          name: 'Single Class Campaign',
          no_goals: 0,
          turned_on_at: null,
          paused_at: null,
          created_at: '2023-05-16 22:28:57',
          updated_at: '2023-05-16 22:28:57',
          order: null,
          deleted_at: null,
          description: null,
          is_archived: 0,
          sync_type: 'sync_lock',
          total: 0,
          current: 0,
          goal: 0,
        },
        {
          id: 133958,
          uuid: '44618bc5-1c9a-49f0-9cf4-e257bd1eabd5',
          name: "Steph's Syncing Test",
          no_goals: 0,
          turned_on_at: '2023-05-16 19:41:28',
          paused_at: null,
          created_at: '2023-05-16 19:41:28',
          updated_at: '2023-05-16 19:42:41',
          order: null,
          deleted_at: '2023-05-16 19:42:41',
          description: 'andy &nbsp; andy &nbsp; &nbsp; andy',
          is_archived: 1,
          sync_type: 'sync_unlock',
          total: 0,
          current: 0,
          goal: 0,
        },
      ],
      pagination: { total: 3, last_page: 1 },
    };

    mockArchivedCampaignsResponse = {
      campaigns: [
        {
          id: 999,
          uuid: 'archived-campaign-uuid',
          name: 'Archived Campaign',
          is_archived: 1,
        },
      ],
      pagination: { total: 1, last_page: 1 },
    };

    setupIntegrationsAuthAxiosGet({
      campaigns: (url) => {
        if (url.includes('get_archives=true')) {
          return mockArchivedCampaignsResponse;
        }
        return mockCampaignsResponse;
      },
      'campaign-folders': {
        folders: [
          { id: 1, name: 'group1', count: 2 },
          { id: 2, name: 'group2', count: 3 },
        ],
      },
    });
    setupIntegrationsAuthAxiosPost({
      'campaign-folders': { message: 'Automation group created' },
      'campaigns/unarchive': { message: 'Campaigns restored' },
    });

    api.getCampaignFolder.mockResolvedValue({
      campaigns: [
        {
          id: 134273,
          uuid: '5d4f282f-1f75-4c67-8a45-cfb18e1e97b9',
          name: 'test',
          no_goals: 1,
          turned_on_at: null,
          paused_at: null,
          created_at: '2023-05-18 20:44:10',
          updated_at: '2023-05-18 20:44:10',
          order: null,
          deleted_at: null,
          description: null,
          is_archived: 0,
          folder_order: null,
          sync_type: null,
          total: 0,
          current: 0,
          goal: 0,
        },
      ],
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component initialization', () => {
    it('loads campaigns via authAxios on mount', async () => {
      renderComponent();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        expect.stringMatching(/^campaigns\?/)
      );
      expect(
        authAxios.get.mock.calls.find(([url]) =>
          url.startsWith('campaigns?')
        )[0]
      ).toEqual(expect.stringContaining('page=1'));
    });

    it('loads automation groups via getCampaignFolders on mount', async () => {
      renderComponent();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('campaign-folders');
      expect((await screen.findAllByText('group1')).length).toBeGreaterThan(0);
      expect((await screen.findAllByText('group2')).length).toBeGreaterThan(0);
    });

    it('should render the xpl-modal', async () => {
      renderComponent();

      const [modalTitle] = await screen.findAllByText('New');
      expect(modalTitle).toBeInTheDocument();

      await flushPromises();

      await waitFor(() => {
        const header = modalTitle.closest('.xpl-modal__header');
        expect(header).toHaveClass('xpl-modal__header');
      });

      const addGroupButton = await screen.findByText('+ Add Automation Group');
      fireEvent.click(addGroupButton);

      await flushPromises();

      const groupNameInput = await screen.findByLabelText(
        'Automation Group Name'
      );
      fireEvent.update(groupNameInput, 'Test ApolloModal Dialog');
      const syncChildAccountsCheckbox = await screen.findByLabelText(
        'Sync all child accounts'
      );
      fireEvent.click(syncChildAccountsCheckbox);

      const createButton = await screen.findByText('Create');
      fireEvent.click(createButton);

      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('campaign-folders', {
        name: 'Test ApolloModal Dialog',
        sync_all_child_accounts: true,
      });
    });

    it('shows empty slot in Move To when there are no automation groups', async () => {
      setupIntegrationsAuthAxiosGet({
        campaigns: (url) => {
          if (url.includes('get_archives=true')) {
            return mockArchivedCampaignsResponse;
          }
          return mockCampaignsResponse;
        },
        'campaign-folders': { folders: [] },
      });

      renderComponent();

      await flushPromises();

      const moveToButton = await screen.findByText('Move To');
      fireEvent.click(moveToButton);

      await flushPromises();

      expect(
        await screen.findByText('Create a new group first to move automations.')
      ).toBeInTheDocument();
    });

    it('loads archived campaigns via authAxios when Archived tab is clicked', async () => {
      const { container } = renderComponent();
      await flushPromises();

      const archivedButton = container.querySelector(
        '[data-test-archived-campaigns-button]'
      );
      fireEvent.click(archivedButton);
      await flushPromises();

      const archivedCall = authAxios.get.mock.calls.find(([url]) =>
        url.includes('get_archives=true')
      );
      expect(archivedCall).toBeDefined();
      expect(archivedCall[0]).toEqual(
        expect.stringContaining('get_archives=true')
      );
      expect(await screen.findByText('Archived Campaign')).toBeInTheDocument();
    });
  });
});
