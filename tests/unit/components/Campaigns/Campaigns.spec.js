import * as api from '@/api';
import Campaigns from '@/components/Campaigns/Campaigns';
import HqManagedFolderBadge from '@/components/Campaigns/HqManagedFolderBadge.vue';
import { screen } from '@testing-library/vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks, createComponentStubs } from 'tests/test-helpers';
import { nextTick } from 'vue';

jest.mock('@/api', () => ({
  getAllCampaigns: jest.fn(),
  getCampaignFolders: jest.fn(),
  getCampaignFolder: jest.fn(),
  linkCampaignToGroup: jest.fn(),
  unlinkCampaignToGroup: jest.fn(),
  getAllArchivedCampaigns: jest.fn(),
  updateCampaignOrderInCampaignFolder: jest
    .fn()
    .mockResolvedValue({ message: 'Order saved' }),
  updateCampaignOrder: jest.fn(),
  deleteCampaignGroup: jest
    .fn()
    .mockResolvedValue({ message: 'Group archived' }),
  updateCampaignFolder: jest.fn(),
  createCampaignFolder: jest.fn(),
  syncCampaignFolder: jest.fn(),
  switchMembership: jest.fn(),
}));

// Shared sessionStorage backing store; getItem implementation is reapplied in beforeEach
// after jest.resetAllMocks() so per-test mockReturnValue overrides cannot leak.
const sessionStoreRef = { store: {} };
const sessionStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn((key, value) => {
    sessionStoreRef.store[key] = value.toString();
  }),
  removeItem: jest.fn((key) => {
    delete sessionStoreRef.store[key];
  }),
  clear: jest.fn(() => {
    sessionStoreRef.store = {};
  }),
};

function resetSessionStorageGetItem() {
  sessionStorageMock.getItem.mockImplementation(
    (key) => sessionStoreRef.store[key] ?? null
  );
}
resetSessionStorageGetItem();

function applyDefaultApiCampaignMocks({
  mockCampaignsResponse,
  mockFoldersResponse,
  mockCampaignFolderResponse,
}) {
  api.getAllCampaigns.mockReturnValue(mockCampaignsResponse);
  api.getCampaignFolders.mockResolvedValue(mockFoldersResponse);
  api.getCampaignFolder.mockResolvedValue(mockCampaignFolderResponse);
  api.deleteCampaignGroup.mockResolvedValue({ message: 'Group archived' });
  api.updateCampaignOrder.mockResolvedValue({ message: 'Order saved' });
  api.updateCampaignOrderInCampaignFolder.mockResolvedValue({
    message: 'Order saved',
  });
}

Object.defineProperty(window, 'sessionStorage', {
  value: sessionStorageMock,
});

describe('Campaigns.vue', function () {
  let mockCampaignsResponse;
  let mocksOpts;

  beforeEach(() => {
    // Reset implementations and call counts so per-test mockReturnValue / mockResolvedValue
    // on @/api (and other jest.fn mocks) cannot leak between tests. Recreate mocksOpts
    // immediately so $confirm and friends keep mockResolvedValue(true).
    jest.resetAllMocks();
    mocksOpts = createDefaultMocks();
    sessionStorageMock.clear();
    resetSessionStorageGetItem();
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
    };

    let mockFoldersResponse = {
      folders: [
        { id: 1, name: 'group1', count: 2 },
        { id: 2, name: 'group2', count: 3 },
      ],
    };

    let mockCampaignFolderResponse = {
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
    };
    applyDefaultApiCampaignMocks({
      mockCampaignsResponse,
      mockFoldersResponse,
      mockCampaignFolderResponse,
    });
  });

  it('Renders properly campaigns and the proper indicator icon for sync lock', async () => {
    sessionStorage.getItem.mockReturnValueOnce(null);
    const mockRoute = {
      params: {
        id: 1,
      },
    };
    const mockRouter = {
      push: jest.fn(),
    };
    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      $route: mockRoute,
      $router: mockRouter,
      ...mocksOpts,
      propsData: {
        loadingPause: false,
        show_create_modal: false,
        show_scratch_modal: false,
        show_template_modal: false,
        campaigns: [],
        folders: [],
        query: '',
        loaded: false,
        currentFolder: 'a',
        show_options: false,
      },
    });
    await flushPromises();
    await nextTick();
    // console.log(wrapper.html())
    expect(
      wrapper.find('[data-test-sync-standard-icon="134201"]').exists()
    ).toBe(true);
    expect(wrapper.find('[data-test-sync-standard-icon="134201"]').text()).toBe(
      'HQ - Full Edit Access'
    );
    expect(wrapper.find('[data-test-sync-lock-icon="133983"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test-sync-lock-icon="133983"]').text()).toBe(
      'HQ - View Only'
    );
  });

  it('Properly renders the campaign badge for access permission.', async () => {
    sessionStorage.getItem.mockReturnValueOnce(null);
    const mockRoute = {
      params: {
        id: 1,
      },
    };
    const mockRouter = {
      push: jest.fn(),
    };
    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      $route: mockRoute,
      $router: mockRouter,
      ...mocksOpts,
      propsData: {
        loadingPause: false,
        show_create_modal: false,
        show_scratch_modal: false,
        show_template_modal: false,
        campaigns: [],
        folders: [],
        query: '',
        loaded: false,
        currentFolder: 'a',
        show_options: false,
      },
    });
    await flushPromises();
    await nextTick();
    expect(
      wrapper.find('[data-test-sync-standard-icon="134201"]').exists()
    ).toBe(true);
    expect(wrapper.find('[data-test-sync-standard-icon="134201"]').text()).toBe(
      'HQ - Full Edit Access'
    );
    expect(wrapper.find('[data-test-sync-lock-icon="133983"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test-sync-lock-icon="133983"]').text()).toBe(
      'HQ - View Only'
    );
  });

  it('should update the campaign order', async () => {
    const mockCampaignFolderResponse = {
      campaigns: [
        {
          id: 3,
          uuid: 'bd4e7bb7-9318-46a5-a5e4-834bb5ba036e',
          name: 'amila',
          no_goals: 1,
          turned_on_at: null,
          paused_at: null,
          created_at: '2025-03-06 11:13:40',
          updated_at: '2025-03-06 11:13:40',
          folder_order: 0,
          order: '3',
          total: 0,
          current: 0,
          goal: 0,
        },
      ],
    };

    const mockedCampaigns = [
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
        folder_order: '0',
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
        folder_order: '1',
        deleted_at: null,
        description: null,
        is_archived: 0,
        sync_type: 'standard',
        total: 0,
        current: 0,
        goal: 0,
      },
    ];

    api.getCampaignFolder.mockResolvedValue(mockCampaignFolderResponse);
    api.updateCampaignOrder.mockResolvedValue({ message: 'Order saved' });

    mocksOpts.mocks.computed = { filteredCampaigns: () => mockedCampaigns };

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(['SortableList']), // Vue 2
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ...mocksOpts.global.stubs,
          SortableList: true,
        },
      },
    });

    await flushPromises();
    await nextTick();

    const draggableComponent = wrapper.find('[data-test-draggable]');
    expect(draggableComponent.exists()).toBe(true);

    wrapper.vm.updatedOrder({
      item: {
        dataset: { id: '134201', uuid: '3210e2a2-76f4-4bc3-9fee-adc75d01573c' },
      },
    });
    expect(api.updateCampaignOrder).toHaveBeenCalled();
  });

  describe('XPL-1773 folder automation reorder', () => {
    it('preserves API folder order on reload when selected_sort is cleared for folder view', async () => {
      const mockFolderCampaigns = {
        campaigns: [
          {
            id: 1,
            name: 'First by folder order',
            created_at: '2023-12-31 12:00:00',
            order: 0,
            is_archived: 0,
          },
          {
            id: 2,
            name: 'Second by folder order',
            created_at: '2023-01-01 10:00:00',
            order: 1,
            is_archived: 0,
          },
        ],
      };

      api.getCampaignFolder.mockResolvedValue(mockFolderCampaigns);

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await wrapper.setData({ currentFolder: 1, selected_sort: null });
      await wrapper.vm.fetchCampaignsInGroup(1);
      await flushPromises();

      expect(wrapper.vm.campaigns[0].name).toBe('First by folder order');
      expect(wrapper.vm.campaigns[1].name).toBe('Second by folder order');
    });

    it('calls updateCampaignOrderInCampaignFolder when reordering inside a folder', async () => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(['SortableList']),
        ...mocksOpts,
        global: {
          ...mocksOpts.global,
          stubs: {
            ...mocksOpts.global.stubs,
            SortableList: true,
          },
        },
      });

      await flushPromises();

      await wrapper.setData({
        currentFolder: 42,
        campaigns: [
          {
            id: 134201,
            uuid: '3210e2a2-76f4-4bc3-9fee-adc75d01573c',
            name: 'prod tag test',
          },
          {
            id: 134273,
            uuid: '5d4f282f-1f75-4c67-8a45-cfb18e1e97b9',
            name: 'test',
          },
        ],
      });
      await nextTick();

      wrapper.vm.updatedOrder({
        item: {
          dataset: {
            id: '134201',
            uuid: '3210e2a2-76f4-4bc3-9fee-adc75d01573c',
          },
        },
        newIndex: 0,
        oldIndex: 1,
      });

      expect(api.updateCampaignOrderInCampaignFolder).toHaveBeenCalledWith({
        folderId: 42,
        order: {
          134273: '1',
          134201: '0',
        },
      });
      expect(api.updateCampaignOrder).not.toHaveBeenCalled();
    });

    it('clears selected_sort when entering a folder via handleFetchAndDeleteQuery', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await wrapper.setData({ selected_sort: 'newest' });
      const fetchSpy = jest
        .spyOn(wrapper.vm, 'fetchCampaignsInGroup')
        .mockResolvedValue();

      wrapper.vm.handleFetchAndDeleteQuery(wrapper.vm.fetchCampaignsInGroup, 1);

      expect(wrapper.vm.selected_sort).toBeNull();
      expect(fetchSpy).toHaveBeenCalledWith(1);
    });

    it('does not pass sort on initial fetch when default is custom order', async () => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);
      api.getAllCampaigns.mockClear();

      mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await flushPromises();

      expect(api.getAllCampaigns).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, limit: 10 })
      );
      expect(api.getAllCampaigns).toHaveBeenCalledWith(
        expect.not.objectContaining({ sort: expect.anything() })
      );
    });

    it('sends global order indices when reordering on page 2', async () => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);
      api.getAllCampaigns.mockResolvedValue({
        campaigns: [],
        pagination: { total: 20, last_page: 2 },
      });

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(['SortableList']),
        ...mocksOpts,
        global: {
          ...mocksOpts.global,
          stubs: {
            ...mocksOpts.global.stubs,
            SortableList: true,
          },
        },
      });

      await flushPromises();

      wrapper.vm.withSuppressedRefetch(() => {
        wrapper.vm.currentFolder = null;
        wrapper.vm.currentPage = 2;
        wrapper.vm.perPage = 10;
        wrapper.vm.campaigns = [
          {
            id: 1,
            uuid: 'uuid-page2-first',
            name: 'Page 2 First',
          },
          {
            id: 2,
            uuid: 'uuid-page2-second',
            name: 'Page 2 Second',
          },
        ];
      });
      await nextTick();

      api.updateCampaignOrder.mockClear();
      wrapper.vm.updatedOrder({
        item: {
          dataset: {
            id: '1',
            uuid: 'uuid-page2-first',
          },
        },
        newIndex: 1,
        oldIndex: 0,
      });

      expect(api.updateCampaignOrder).toHaveBeenCalledWith({
        page: 2,
        order: {
          'uuid-page2-first': 10,
          'uuid-page2-second': 11,
        },
      });
    });

    it('disables reorder when newest sort is selected', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(['SortableList']),
        ...mocksOpts,
        global: {
          ...mocksOpts.global,
          stubs: {
            ...mocksOpts.global.stubs,
            SortableList: true,
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.isReorderEnabled).toBe(true);

      await wrapper.setData({ selected_sort: 'newest' });
      expect(wrapper.vm.isReorderEnabled).toBe(false);
    });
  });

  it('Renders properly campaigns and routes', async () => {
    sessionStorageMock.getItem.mockReturnValueOnce(null);
    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(), // Vue 2
      ...mocksOpts,
      propsData: {
        loadingPause: false,
        show_create_modal: false,
        show_scratch_modal: false,
        show_template_modal: false,
        campaigns: [],
        folders: [],
        query: '',
        loaded: false,
        currentFolder: 'a',
        show_options: false,
      },
    });
    await flushPromises();
    await nextTick();
    expect(
      wrapper
        .find(
          '[data-test-campaign-link="5d4f282f-1f75-4c67-8a45-cfb18e1e97b9"]'
        )
        .exists()
    ).toBe(true);
  });

  it('Renders properly campaigns archived', async () => {
    sessionStorageMock.getItem.mockReturnValueOnce(null);
    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(), // Vue 2
      ...mocksOpts,
      propsData: {
        loadingPause: false,
        show_create_modal: false,
        show_scratch_modal: false,
        show_template_modal: false,
        campaigns: [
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
        folders: [],
        query: '',
        loaded: false,
        currentFolder: 'a',
        show_options: false,
        archived_campaigns: true,
      },
    });
    await wrapper.setData({ archived_campaigns: true });
    await nextTick();
    const archivedBtn = wrapper.find('[data-test-archived-campaigns-button]');
    await archivedBtn.trigger('click');
    await nextTick();
    await wrapper.setData({ archived_campaigns: true });
    await wrapper.setData({
      campaigns: [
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
          selected: true,
        },
      ],
    });
    await wrapper.setData({ loaded: true });
    await nextTick();
    expect(
      wrapper.find('[data-test-archived-campaigns-button]').attributes('class')
    ).toBe('item active');
  });

  it('selectAll method toggles campaign selection', async () => {
    sessionStorageMock.getItem.mockReturnValueOnce(null);
    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...mocksOpts,
    });

    await wrapper.setData({
      campaigns: [
        {
          selected: false,
        },
        {
          selected: false,
        },
        {
          selected: false,
        },
      ],
    });

    await flushPromises();

    // Call selectAll to select all campaigns
    await wrapper.vm.selectAll();
    expect(wrapper.vm.campaigns.every((c) => c.selected)).toBe(true);

    // Call selectAll to deselect all campaigns
    await wrapper.vm.selectAll();
    expect(wrapper.vm.campaigns.every((c) => c.selected)).toBe(false);
  });

  it('enables the Move To dropdown after selectAll is called', async () => {
    sessionStorageMock.getItem.mockReturnValueOnce(null);

    const mockRoute = {
      params: {
        id: 1,
      },
    };
    const mockRouter = {
      push: jest.fn(),
    };

    const wrapper = mount(Campaigns, {
      attachTo: document.body,
      stubs: createComponentStubs(),
      $route: mockRoute,
      $router: mockRouter,
      ...mocksOpts,
      propsData: {
        loadingPause: false,
        show_create_modal: false,
        show_scratch_modal: false,
        show_template_modal: false,
        campaigns: [],
        folders: [],
        query: '',
        loaded: false,
        currentFolder: 'a',
        show_options: false,
      },
    });

    await flushPromises();
    await nextTick();

    const campaign = await screen.findByText('Single Class Campaign');
    expect(campaign).toBeInTheDocument();

    expect(await screen.findByText('Select All')).toBeInTheDocument();

    await wrapper.vm.selectAll();
    await nextTick();

    const moveToButtons = screen.getAllByRole('button', { name: /Move To/i });
    expect(moveToButtons.some((btn) => !btn.disabled)).toBe(true);

    wrapper.unmount();
  });

  it('selects only campaigns matching the query filter', async () => {
    sessionStorageMock.getItem.mockReturnValueOnce(null);
    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(), // Vue 2
      ...mocksOpts,
      propsData: {
        loadingPause: false,
        show_create_modal: false,
        show_scratch_modal: false,
        show_template_modal: false,
        campaigns: [],
        folders: [],
        query: '',
        loaded: false,
        currentFolder: 'a',
        show_options: false,
      },
    });

    // Set campaigns data (aggregate overview: selectAll selects all campaigns)
    const campaignsList = [
      { id: 133983, name: 'Single Class Campaign', selected: false },
      { id: 133984, name: 'Other', selected: false },
      { id: 133985, name: 'Another', selected: false },
    ];
    await wrapper.setData({ campaigns: campaignsList });

    await flushPromises();
    await wrapper.vm.selectAll();

    const selectedCampaigns = wrapper.vm.campaigns.filter((c) => c.selected);
    expect(selectedCampaigns.length).toBe(3);
  });

  it('mocks the api call in moveToGroup method', async () => {
    sessionStorageMock.getItem.mockReturnValueOnce(null);

    const mockFolderResponse = {
      folders: [
        { id: 1, name: 'Test', count: '0' },
        { id: 2, name: 'test 2', count: '0' },
      ],
    };
    const mockGetAllResponse = {
      campaigns: [
        { id: 1, is_archived: 0, order: 1, selected: false },
        { id: 2, is_archived: 0, order: 2, selected: false },
      ],
    };
    api.getCampaignFolders.mockResolvedValue(mockFolderResponse);
    api.getAllCampaigns.mockResolvedValue(mockGetAllResponse);
    api.linkCampaignToGroup.mockResolvedValue({
      type: 'success',
      message: 'Campaign linked successfully',
    });

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...mocksOpts,
    });

    await flushPromises();

    // Set selected campaigns after initial fetch completes
    await wrapper.setData({
      campaigns: [
        { id: 1, selected: true },
        { id: 2, selected: true },
      ],
    });

    await wrapper.vm.moveToGroup(1);
    await flushPromises();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Campaign linked successfully',
    });

    expect(api.linkCampaignToGroup).toHaveBeenCalledWith({
      campaign_ids: [1, 2],
      campaign_folder_id: 1,
    });
    expect(api.linkCampaignToGroup.mock.calls[0][0]).not.toHaveProperty(
      'sync_to_children'
    );

    expect(api.getAllCampaigns).toHaveBeenCalled();
    expect(
      wrapper.vm.campaigns.every((campaign) => campaign.selected === false)
    ).toBe(true);
    expect(wrapper.vm.loaded).toBe(true);
  });

  it('includes sync_to_children on link when folderAssignmentSync is enabled', async () => {
    sessionStorageMock.getItem.mockReturnValueOnce(null);

    api.getCampaignFolders.mockResolvedValue({
      folders: [{ id: 1, name: 'Test', count: '0' }],
    });
    api.getAllCampaigns.mockResolvedValue({
      campaigns: [{ id: 1, is_archived: 0, order: 1, selected: false }],
    });
    api.linkCampaignToGroup.mockResolvedValue({
      type: 'success',
      message: 'Campaign linked successfully',
    });

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...createDefaultMocks({ featureFlags: { folderAssignmentSync: true } }),
    });

    await flushPromises();
    await wrapper.setData({
      campaigns: [{ id: 1, selected: true }],
    });

    await wrapper.vm.moveToGroup(1);
    await flushPromises();

    expect(api.linkCampaignToGroup).toHaveBeenCalledWith({
      campaign_ids: [1],
      campaign_folder_id: 1,
      sync_to_children: true,
    });
  });

  describe('synced move to group notice', () => {
    const syncedMoveNotice =
      'This automation is synced. Moving it into this group will also update the synced child accounts.';
    const partialSyncedMoveNotice =
      'Some of the selected automations are synced. Moving them into this group will also update the corresponding synced child accounts.';

    const hqFolderAssignmentSyncMocks = createDefaultMocks({
      getters: { isHQ: true },
      featureFlags: { folderAssignmentSync: true },
    });

    beforeEach(() => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);
      api.getCampaignFolders.mockResolvedValue({
        folders: [
          { id: 1, name: 'Synced Group', count: '1', synced_child_count: 1 },
          { id: 2, name: 'Unsynced Group', count: '0', synced_child_count: 0 },
        ],
      });
      api.getAllCampaigns.mockResolvedValue({
        campaigns: [{ id: 1, is_archived: 0, order: 1, selected: false }],
      });
      api.linkCampaignToGroup.mockResolvedValue({
        message: 'Campaign linked successfully',
      });
    });

    it('shows informational notice and still moves when automation and group are synced', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqFolderAssignmentSyncMocks,
      });

      await flushPromises();
      await wrapper.setData({
        folders: [
          { id: 1, name: 'Synced Group', count: '1', synced_child_count: 1 },
          { id: 2, name: 'Unsynced Group', count: '0', synced_child_count: 0 },
        ],
        campaigns: [
          { id: 1, selected: true, count_synced_child_accounts: 2 },
        ],
      });

      await wrapper.vm.moveToGroup(1);
      await flushPromises();

      expect(hqFolderAssignmentSyncMocks.mocks.$message).toHaveBeenCalledWith({
        type: 'info',
        message: syncedMoveNotice,
      });
      expect(api.linkCampaignToGroup).toHaveBeenCalledWith({
        campaign_ids: [1],
        campaign_folder_id: 1,
        sync_to_children: true,
      });
    });

    it('shows partial-sync notice when selection includes synced and unsynced automations', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqFolderAssignmentSyncMocks,
      });

      await flushPromises();
      await wrapper.setData({
        folders: [
          { id: 1, name: 'Synced Group', count: '1', synced_child_count: 1 },
        ],
        campaigns: [
          { id: 1, selected: true, count_synced_child_accounts: 1 },
          { id: 2, selected: true, count_synced_child_accounts: 0 },
        ],
      });

      await wrapper.vm.moveToGroup(1);
      await flushPromises();

      expect(hqFolderAssignmentSyncMocks.mocks.$message).toHaveBeenCalledWith({
        type: 'info',
        message: partialSyncedMoveNotice,
      });
    });

    it('does not show notice when target group is not synced', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqFolderAssignmentSyncMocks,
      });

      await flushPromises();
      await wrapper.setData({
        folders: [
          { id: 1, name: 'Synced Group', count: '1', synced_child_count: 1 },
          { id: 2, name: 'Unsynced Group', count: '0', synced_child_count: 0 },
        ],
        campaigns: [
          { id: 1, selected: true, count_synced_child_accounts: 1 },
        ],
      });

      await wrapper.vm.moveToGroup(2);
      await flushPromises();

      expect(hqFolderAssignmentSyncMocks.mocks.$message).not.toHaveBeenCalledWith({
        type: 'info',
        message: syncedMoveNotice,
      });
    });

    it('does not show notice when no selected automation is synced', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqFolderAssignmentSyncMocks,
      });

      await flushPromises();
      await wrapper.setData({
        folders: [
          { id: 1, name: 'Synced Group', count: '1', synced_child_count: 1 },
        ],
        campaigns: [
          { id: 1, selected: true, count_synced_child_accounts: 0 },
        ],
      });

      await wrapper.vm.moveToGroup(1);
      await flushPromises();

      expect(hqFolderAssignmentSyncMocks.mocks.$message).not.toHaveBeenCalledWith({
        type: 'info',
        message: syncedMoveNotice,
      });
    });

    it('does not show notice when folderAssignmentSync is disabled', async () => {
      const nonSyncMocks = createDefaultMocks({
        getters: { isHQ: true },
        featureFlags: { folderAssignmentSync: false },
      });
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...nonSyncMocks,
      });

      await flushPromises();
      await wrapper.setData({
        folders: [
          { id: 1, name: 'Synced Group', count: '1', synced_child_count: 1 },
        ],
        campaigns: [
          { id: 1, selected: true, count_synced_child_accounts: 1 },
        ],
      });

      await wrapper.vm.moveToGroup(1);
      await flushPromises();

      expect(nonSyncMocks.mocks.$message).not.toHaveBeenCalledWith({
        type: 'info',
        message: syncedMoveNotice,
      });
    });

    it('does not show notice for non-HQ accounts', async () => {
      const childAccountMocks = createDefaultMocks({
        getters: { isHQ: false },
        featureFlags: { folderAssignmentSync: true },
      });
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...childAccountMocks,
      });

      await flushPromises();
      await wrapper.setData({
        folders: [
          { id: 1, name: 'Synced Group', count: '1', synced_child_count: 1 },
        ],
        campaigns: [
          { id: 1, selected: true, count_synced_child_accounts: 1 },
        ],
      });

      await wrapper.vm.moveToGroup(1);
      await flushPromises();

      expect(childAccountMocks.mocks.$message).not.toHaveBeenCalledWith({
        type: 'info',
        message: syncedMoveNotice,
      });
    });
  });

  it('includes sync_to_children on unlink when folderAssignmentSync is enabled', async () => {
    api.getCampaignFolders.mockResolvedValue({
      folders: [{ id: 1, name: 'Test', count: '0' }],
    });
    api.getCampaignFolder.mockResolvedValue({
      campaigns: [{ id: 1, is_archived: 0, order: 1, selected: false }],
    });
    api.unlinkCampaignToGroup.mockResolvedValue({
      message: 'Campaign unlinked successfully',
    });

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...createDefaultMocks({ featureFlags: { folderAssignmentSync: true } }),
    });

    await flushPromises();
    await wrapper.setData({
      currentFolder: 1,
      campaigns: [{ id: 1, selected: true }],
    });

    await wrapper.vm.removeFromGroup();
    await flushPromises();

    expect(api.unlinkCampaignToGroup).toHaveBeenCalledWith({
      campaign_folder_id: 1,
      campaign_ids: [1],
      sync_to_children: true,
    });
  });

  it('shows loading overlay during archiveGroup after confirm', async () => {
    api.getCampaignFolders.mockResolvedValue({
      folders: [{ id: 1, name: 'Test', count: '0' }],
    });

    const loadingClose = jest.fn();
    const archiveMocks = createDefaultMocks(
      {},
      {
        $loading: jest.fn().mockReturnValue({ close: loadingClose }),
      }
    );

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...archiveMocks,
    });

    await flushPromises();
    await wrapper.setData({ currentFolder: 1 });
    await nextTick();

    await wrapper.vm.archiveGroup();
    await flushPromises();

    expect(archiveMocks.mocks.$confirm).toHaveBeenCalled();
    expect(archiveMocks.mocks.$loading).toHaveBeenCalledWith({
      lock: true,
      text: 'Loading',
      spinner: 'xpl-skeleton',
    });
    expect(loadingClose).toHaveBeenCalled();
  });

  it('resets show_options after successful archiveGroup', async () => {
    api.getCampaignFolders.mockResolvedValue({
      folders: [
        { id: 1, name: 'Group A', count: '0' },
        { id: 2, name: 'Group B', count: '0' },
      ],
    });

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...createDefaultMocks(),
    });

    await flushPromises();
    await wrapper.setData({ currentFolder: 1 });
    await nextTick();
    await wrapper.setData({ show_options: true });
    await nextTick();

    expect(wrapper.vm.show_options).toBe(true);
    expect(wrapper.find('.dropdown-menu.show').exists()).toBe(true);

    await wrapper.vm.archiveGroup();
    await flushPromises();

    expect(wrapper.vm.show_options).toBe(false);
  });

  it('resets show_options when navigating to a different group', async () => {
    api.getCampaignFolders.mockResolvedValue({
      folders: [
        { id: 1, name: 'Group A', count: '0' },
        { id: 2, name: 'Group B', count: '0' },
      ],
    });
    api.getCampaignFolder.mockResolvedValue({ campaigns: [] });

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...createDefaultMocks(),
    });

    await flushPromises();
    await wrapper.setData({ currentFolder: 1 });
    await nextTick();
    await wrapper.setData({ show_options: true });
    await nextTick();

    await wrapper.vm.fetchCampaignsInGroup(2);
    await flushPromises();

    expect(wrapper.vm.show_options).toBe(false);
    expect(wrapper.vm.currentFolder).toBe(2);
  });

  it('shows loading overlay during removeFromGroup after confirm', async () => {
    api.getCampaignFolders.mockResolvedValue({
      folders: [{ id: 1, name: 'Test', count: '0' }],
    });
    api.getCampaignFolder.mockResolvedValue({
      campaigns: [{ id: 1, is_archived: 0, order: 1, selected: false }],
    });
    api.unlinkCampaignToGroup.mockResolvedValue({
      message: 'Campaign unlinked successfully',
    });

    const loadingClose = jest.fn();
    const removeMocks = createDefaultMocks(
      {},
      {
        $loading: jest.fn().mockReturnValue({ close: loadingClose }),
      }
    );

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...removeMocks,
    });

    await flushPromises();
    await wrapper.setData({
      currentFolder: 1,
      campaigns: [{ id: 1, selected: true }],
    });

    await wrapper.vm.removeFromGroup();
    await flushPromises();

    expect(removeMocks.mocks.$confirm).toHaveBeenCalled();
    expect(removeMocks.mocks.$loading).toHaveBeenCalledWith({
      lock: true,
      text: 'Loading',
      spinner: 'xpl-skeleton',
    });
    expect(loadingClose).toHaveBeenCalled();
  });

  it('includes sync_to_children on rename when folderAssignmentSync is enabled', async () => {
    api.getCampaignFolders.mockResolvedValue({
      folders: [{ id: 1, name: 'Test', count: '0' }],
    });
    api.updateCampaignFolder.mockResolvedValue({
      message: 'Group renamed successfully',
    });

    const renameMocks = createDefaultMocks(
      { featureFlags: { folderAssignmentSync: true } },
      { $prompt: jest.fn().mockResolvedValue({ value: 'Renamed' }) }
    );

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...renameMocks,
    });

    await flushPromises();
    await wrapper.setData({
      currentFolder: 1,
      currentFolderName: 'Test',
    });

    await wrapper.vm.renameGroup();
    await flushPromises();

    expect(renameMocks.mocks.$prompt).toHaveBeenCalled();
    expect(api.updateCampaignFolder).toHaveBeenCalledWith(1, {
      name: 'Renamed',
      sync_to_children: true,
    });
  });

  describe('sync to all child accounts', () => {
    const hqMocks = createDefaultMocks({
      getters: { isHQ: true },
      featureFlags: { folderAssignmentSync: true },
    });

    beforeEach(() => {
      api.getCampaignFolders.mockResolvedValue({
        folders: [{ id: 5, name: 'HQ Group', count: '2' }],
      });
      api.getCampaignFolder.mockResolvedValue({
        campaigns: [],
      });
    });

    it('opens confirmation modal when folderAssignmentSync flag is enabled', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqMocks,
      });

      await flushPromises();
      await wrapper.setData({ currentFolder: 5, show_options: true });

      const syncLink = wrapper.find('[data-test="sync-to-all-child-accounts"]');
      expect(syncLink.exists()).toBe(true);

      await syncLink.trigger('click');
      await nextTick();

      expect(wrapper.vm.show_sync_folder_modal).toBe(true);
      expect(api.createCampaignFolder).not.toHaveBeenCalled();
      expect(api.syncCampaignFolder).not.toHaveBeenCalled();
    });

    it('uses legacy create flow when folderAssignmentSync flag is disabled', async () => {
      api.createCampaignFolder.mockResolvedValue({ message: 'Synced' });

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...createDefaultMocks({
          getters: { isHQ: true },
          featureFlags: { folderAssignmentSync: false },
        }),
      });

      await flushPromises();
      await wrapper.setData({ currentFolder: 5, show_options: true });

      await wrapper
        .find('[data-test="sync-to-all-child-accounts"]')
        .trigger('click');
      await flushPromises();

      expect(api.createCampaignFolder).toHaveBeenCalledWith({
        name: 'HQ Group',
        sync_all_child_accounts: true,
        exist_in_parent: true,
      });
      expect(wrapper.vm.show_sync_folder_modal).toBe(false);
    });

    it('hides sync option for non-HQ accounts', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...createDefaultMocks({
          getters: { isHQ: false },
          featureFlags: { folderAssignmentSync: true },
        }),
      });

      await flushPromises();
      await wrapper.setData({ currentFolder: 5, show_options: true });

      expect(
        wrapper.find('[data-test="sync-to-all-child-accounts"]').exists()
      ).toBe(false);
    });
  });

  describe('HQ sync badges', () => {
    const hqMocks = createDefaultMocks({
      getters: { isHQ: true },
    });

    beforeEach(() => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);
      api.getCampaignFolders.mockResolvedValue({
        folders: [{ id: 1, name: 'Synced Group', count: '2', synced_child_count: 3 }],
      });
      api.getCampaignFolder.mockResolvedValue({ campaigns: [] });
      api.getAllCampaigns.mockResolvedValue({ campaigns: [] });
    });

    it('shows group header badge with synced child count for HQ accounts', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqMocks,
      });

      await flushPromises();
      await wrapper.setData({
        currentFolder: 1,
        folders: [
          { id: 1, name: 'Synced Group', count: '2', synced_child_count: 3 },
        ],
      });
      await nextTick();

      const badge = wrapper.find('[data-test="synced-folder-badge"]');
      expect(badge.exists()).toBe(true);
      expect(badge.text()).toContain('Synced to 3 Child Accounts');
    });

    it('renders folder badges in sidebar for each automation group', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqMocks,
      });

      await flushPromises();
      await wrapper.setData({
        folders: [
          { id: 1, name: 'Synced Group', count: '2', synced_child_count: 3 },
          { id: 2, name: 'Local Group', count: '1', synced_child_count: 0 },
        ],
      });
      await nextTick();

      expect(wrapper.findAllComponents(HqManagedFolderBadge)).toHaveLength(2);
    });

    it('uses singular child account copy in group header when count is one', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqMocks,
      });

      await flushPromises();
      await wrapper.setData({
        currentFolder: 1,
        folders: [
          { id: 1, name: 'Synced Group', count: '2', synced_child_count: 1 },
        ],
      });
      await nextTick();

      expect(wrapper.find('[data-test="synced-folder-badge"]').text()).toContain(
        'Synced to 1 Child Account'
      );
    });

    it('hides group header badge for non-HQ accounts', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...createDefaultMocks({
          getters: { isHQ: false },
        }),
      });

      await flushPromises();
      await wrapper.setData({
        currentFolder: 1,
        folders: [
          { id: 1, name: 'Synced Group', count: '2', synced_child_count: 3 },
        ],
      });
      await nextTick();

      expect(wrapper.find('[data-test="synced-folder-badge"]').exists()).toBe(
        false
      );
    });

    it('polls for updated sync counts after folder sync is initiated', async () => {
      jest.useFakeTimers();

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqMocks,
      });

      await flushPromises();

      const fetchCampaignGroupsSpy = jest.spyOn(wrapper.vm, 'fetchCampaignGroups');
      const fetchCampaignsInGroupSpy = jest.spyOn(
        wrapper.vm,
        'fetchCampaignsInGroup'
      );

      await wrapper.setData({ currentFolder: 1 });
      await wrapper.vm.handleFolderSyncComplete();

      expect(fetchCampaignGroupsSpy).not.toHaveBeenCalled();
      expect(fetchCampaignsInGroupSpy).not.toHaveBeenCalled();

      jest.advanceTimersByTime(3000);
      await flushPromises();

      expect(fetchCampaignGroupsSpy).toHaveBeenCalledTimes(1);
      expect(fetchCampaignGroupsSpy).toHaveBeenCalledWith({ silent: true });
      expect(fetchCampaignsInGroupSpy).toHaveBeenCalledWith(1, { silent: true });

      wrapper.unmount();
      jest.useRealTimers();
    });

    it('stops polling when user leaves the synced group', async () => {
      jest.useFakeTimers();

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqMocks,
      });

      await flushPromises();
      await wrapper.setData({ currentFolder: 1 });
      await wrapper.vm.handleFolderSyncComplete();

      const fetchCampaignsInGroupSpy = jest.spyOn(
        wrapper.vm,
        'fetchCampaignsInGroup'
      );

      await wrapper.setData({ currentFolder: null });
      fetchCampaignsInGroupSpy.mockClear();

      jest.advanceTimersByTime(3000);
      await flushPromises();

      expect(fetchCampaignsInGroupSpy).not.toHaveBeenCalled();
      expect(wrapper.vm.currentFolder).toBe(null);
      expect(wrapper.vm.folderSyncPollFolderId).toBe(null);

      wrapper.unmount();
      jest.useRealTimers();
    });

    it('does not show error toasts during silent folder refresh failures', async () => {
      api.getCampaignFolder.mockRejectedValueOnce('Sync refresh failed');

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...hqMocks,
      });

      await flushPromises();
      await wrapper.setData({ currentFolder: 1 });
      await wrapper.vm.fetchCampaignsInGroup(1, { silent: true });
      await flushPromises();

      expect(hqMocks.mocks.$message).not.toHaveBeenCalled();
    });
  });

  it('does not include sync_to_children on rename when folderAssignmentSync is disabled', async () => {
    api.getCampaignFolders.mockResolvedValue({
      folders: [{ id: 1, name: 'Test', count: '0' }],
    });
    api.updateCampaignFolder.mockResolvedValue({
      message: 'Group renamed successfully',
    });

    const renameMocks = createDefaultMocks(
      {},
      { $prompt: jest.fn().mockResolvedValue({ value: 'Renamed' }) }
    );

    const wrapper = mount(Campaigns, {
      stubs: createComponentStubs(),
      ...renameMocks,
    });

    await flushPromises();
    await wrapper.setData({
      currentFolder: 1,
      currentFolderName: 'Test',
    });

    await wrapper.vm.renameGroup();
    await flushPromises();

    expect(renameMocks.mocks.$prompt).toHaveBeenCalled();
    expect(api.updateCampaignFolder).toHaveBeenCalledWith(1, {
      name: 'Renamed',
    });
    expect(api.updateCampaignFolder.mock.calls[0][1]).not.toHaveProperty(
      'sync_to_children'
    );
  });

  describe('State Management', () => {
    beforeEach(() => {
      sessionStorageMock.removeItem.mockClear();
    });
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should preserve currentFolder before navigation', async () => {
      const statePreservationWrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
        propsData: {
          archived: '',
        },
      });

      await flushPromises();
      await nextTick();
      await statePreservationWrapper.setData({
        currentFolder: '1',
        tab: '',
      });

      expect(statePreservationWrapper.vm.currentFolder).toBe('1');

      const to = { path: '/new-route' };
      const from = { path: '/current-route' };
      const next = jest.fn();

      statePreservationWrapper.vm.$options.beforeRouteLeave.call(
        statePreservationWrapper.vm,
        to,
        from,
        next
      );

      expect(sessionStorage.setItem).toHaveBeenCalledWith(
        'campaignsState',
        JSON.stringify({ tab: '', currentFolder: '1' })
      );

      expect(next).toHaveBeenCalled();
    });

    it('should restore currentFolder from sessionStorage on mount', async () => {
      const savedState = { tab: '', currentFolder: 1 };
      sessionStorageMock.getItem.mockReturnValue(JSON.stringify(savedState));

      const fetchCampaignsInGroupSpy = jest.spyOn(
        Campaigns.methods,
        'fetchCampaignsInGroup'
      );

      const restoreWrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
        propsData: {
          archived: '',
        },
      });

      await flushPromises();
      await nextTick();

      expect(fetchCampaignsInGroupSpy).toHaveBeenCalledWith(1);
      expect(restoreWrapper.vm.currentFolder).toBe(1);
      expect(restoreWrapper.vm.tab).toBe('');
      expect(api.getCampaignFolder).toHaveBeenCalledWith(1);
    });

    it('should preserve "archived" tab state before navigation', async () => {
      const mockArchivedCampaignsResponse = {
        campaigns: [
          {
            id: 1,
            uuid: 'archived-uuid-1',
            name: 'Archived Campaign 1',
            is_archived: 1,
          },
        ],
      };

      api.getAllArchivedCampaigns.mockResolvedValue(
        mockArchivedCampaignsResponse
      );

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
        propsData: {
          archived: '',
        },
      });

      await flushPromises();
      await nextTick();

      const archivedTab = wrapper.find('[data-test-archived-campaigns-button]');
      expect(archivedTab.exists()).toBe(true);

      await archivedTab.trigger('click');

      await flushPromises();
      await nextTick();

      expect(api.getAllArchivedCampaigns).toHaveBeenCalled();

      expect(wrapper.vm.tab).toBe('archived');
      expect(wrapper.vm.currentFolder).toBeNull();
      expect(wrapper.vm.archived_campaigns).toBe(true);
      expect(wrapper.vm.loaded).toBe(true);
      expect(wrapper.vm.campaigns).toEqual(
        mockArchivedCampaignsResponse.campaigns.map((campaign) => ({
          ...campaign,
          selected: false,
        }))
      );

      const to = { path: '/new-route' };
      const from = { path: '/current-route' };
      const next = jest.fn();

      wrapper.vm.$options.beforeRouteLeave.call(wrapper.vm, to, from, next);

      expect(sessionStorage.setItem).toHaveBeenCalledWith(
        'campaignsState',
        JSON.stringify({ tab: 'archived', currentFolder: null })
      );

      expect(next).toHaveBeenCalled();
    });

    it('should restore "archived" tab state from sessionStorage on mount', async () => {
      const savedState = { tab: 'archived', currentFolder: null };
      sessionStorageMock.getItem.mockReturnValue(JSON.stringify(savedState));

      const fetchArchivedCampaignsMock = jest
        .spyOn(Campaigns.methods, 'fetchArchivedCampaigns')
        .mockResolvedValue();

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
        propsData: {
          archived: '',
        },
      });

      await flushPromises();
      await nextTick();

      expect(wrapper.vm.tab).toBe('archived');
      expect(wrapper.vm.currentFolder).toBeNull();

      expect(fetchArchivedCampaignsMock).toHaveBeenCalled();

      expect(sessionStorage.removeItem).toHaveBeenCalledWith('campaignsState');
    });

    it('should handle invalid sessionStorage data', async () => {
      sessionStorageMock.getItem.mockReturnValue('invalid-json');

      const fetchCampaignsSpy = jest
        .spyOn(Campaigns.methods, 'fetchCampaigns')
        .mockResolvedValue();

      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
        propsData: {
          archived: '',
        },
      });

      await flushPromises();
      await nextTick();

      expect(wrapper.vm.tab).toBe('');
      expect(wrapper.vm.currentFolder).toBeNull();
      expect(fetchCampaignsSpy).toHaveBeenCalled();
      expect(sessionStorage.removeItem).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalled();
    });
  });

  describe('Add New Group Link', () => {
    let wrapper;
    let originalUrl;

    beforeEach(async () => {
      originalUrl = window.location.href;

      wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await nextTick();
    });

    afterEach(() => {
      document.body.innerHTML = '';
      window.history.replaceState({}, '', originalUrl);
      jest.restoreAllMocks();
    });

    it('should prevent default action when "Add a new Automations Group" link is clicked', async () => {
      const addGroupLink = wrapper.find('[data-test="add-new-group-link"]');
      expect(addGroupLink.exists()).toBe(true);

      const mockEvent = {
        preventDefault: jest.fn(),
        stopPropagation: jest.fn(),
      };

      await addGroupLink.trigger('click', mockEvent);
      await nextTick();

      expect(mockEvent.preventDefault).toHaveBeenCalled();

      expect(window.location.href).toBe(originalUrl);
    });
  });

  describe('Group Options Actions', () => {
    let wrapper;

    beforeEach(async () => {
      wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await flushPromises();
      await wrapper.setData({
        loaded: true,
        folders: [
          {
            id: 1,
            name: 'Sample Group',
            count: 5,
          },
          {
            id: 2,
            name: 'Sample Group 2',
            count: 5,
          },
        ],
        currentFolder: 1,
        show_options: false,
      });

      await nextTick();
    });

    afterEach(() => {
      document.body.innerHTML = '';
      window.history.replaceState({}, '', '');
      jest.restoreAllMocks();
    });

    it('should call archiveGroup when "Archive" is clicked', async () => {
      const archiveGroupMock = jest.spyOn(wrapper.vm, 'archiveGroup');
      const optionsButton = wrapper.find('[data-test="group-options-button"]');
      expect(optionsButton.exists()).toBe(true);

      await optionsButton.trigger('click');
      await nextTick();

      const archiveLink = wrapper.find('[data-test="archive-group-link"]');
      expect(archiveLink.exists()).toBe(true);

      await archiveLink.trigger('click');
      await nextTick();

      expect(archiveGroupMock).toHaveBeenCalled();
    });

    it('should call renameGroup when "Rename" is clicked', async () => {
      const renameGroupMock = jest.spyOn(wrapper.vm, 'renameGroup');

      const optionsButton = wrapper.find('[data-test="group-options-button"]');
      expect(optionsButton.exists()).toBe(true);

      await optionsButton.trigger('click');
      await nextTick();

      const renameLink = wrapper.find('[data-test="rename-group-link"]');
      expect(renameLink.exists()).toBe(true);

      await renameLink.trigger('click');
      await nextTick();

      expect(renameGroupMock).toHaveBeenCalled();
    });

    it('clears searchQuery when switching from "All Campaigns" to "Archived Campaigns" and vice versa', async () => {
      const allCampaignsButton = wrapper.findAll('.item').at(0);
      const archivedCampaignsButton = wrapper.find(
        '[data-test-archived-campaigns-button]'
      );
      const groupedCampaignsButton = wrapper.findAll('.item').at(1);

      await wrapper.setData({ searchQuery: 'test' });
      expect(wrapper.vm.searchQuery).toBe('test');

      await archivedCampaignsButton.trigger('click');
      expect(wrapper.vm.searchQuery).toBe('');

      await wrapper.setData({ searchQuery: 'archived' });
      expect(wrapper.vm.searchQuery).toBe('archived');

      await allCampaignsButton.trigger('click');
      expect(wrapper.vm.searchQuery).toBe('');

      await wrapper.setData({ searchQuery: 'grouped' });
      expect(wrapper.vm.searchQuery).toBe('grouped');

      await groupedCampaignsButton.trigger('click');
      expect(wrapper.vm.searchQuery).toBe('');
    });

    it('should highlight the correct folder in the sidebar', async () => {
      const folders = wrapper.findAll('.folder');

      await folders.at(0).trigger('click');
      expect(folders.at(0).classes()).toContain('active');

      await folders.at(1).trigger('click');
      expect(folders.at(1).classes()).toContain('active');
    });
  });

  describe('isFolderHqManaged', () => {
    const mountCampaigns = (featureFlags) =>
      mount(Campaigns, {
        stubs: createComponentStubs(),
        ...createDefaultMocks({
          getters: { isHQ: false },
          featureFlags,
        }),
      });

    it('uses is_created_by_hq only when folderAssignmentSync is disabled', async () => {
      const wrapper = mountCampaigns({ folderAssignmentSync: false });
      await flushPromises();

      expect(wrapper.vm.isFolderHqManaged({ is_created_by_hq: true })).toBe(
        true
      );
      expect(wrapper.vm.isFolderHqManaged({ hq_folder_id: 42 })).toBe(false);
    });

    it('uses is_created_by_hq or hq_folder_id when folderAssignmentSync is enabled', async () => {
      const wrapper = mountCampaigns({ folderAssignmentSync: true });
      await flushPromises();

      expect(wrapper.vm.isFolderHqManaged({ is_created_by_hq: true })).toBe(
        true
      );
      expect(wrapper.vm.isFolderHqManaged({ hq_folder_id: 42 })).toBe(true);
      expect(
        wrapper.vm.isFolderHqManaged({
          is_created_by_hq: false,
          hq_folder_id: null,
        })
      ).toBe(false);
    });
  });

  describe('HQ-managed folder options', () => {
    const folderAssignmentSyncMocks = createDefaultMocks({
      getters: { isHQ: false },
      featureFlags: { folderAssignmentSync: true },
    });

    it('replaces Options dropdown with disabled button and tooltip for HQ-managed folders', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...folderAssignmentSyncMocks,
      });

      await flushPromises();
      await wrapper.setData({
        loaded: true,
        folders: [
          {
            id: 1,
            name: 'HQ Group',
            count: 2,
            is_created_by_hq: true,
          },
        ],
        currentFolder: 1,
        show_options: false,
      });
      await nextTick();

      expect(wrapper.find('[data-test="group-options-button"]').exists()).toBe(
        false
      );
      expect(
        wrapper.find('[data-test="hq-managed-options-button"]').exists()
      ).toBe(true);
      expect(
        wrapper.find('[data-test="hq-managed-options-tooltip"]').exists()
      ).toBe(true);

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.props('text')).toBe(
        'This automation group is managed by HQ'
      );
    });

    it('shows HQ folder modification message when archive returns 403', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...folderAssignmentSyncMocks,
      });

      await flushPromises();
      await wrapper.setData({ currentFolder: 1 });
      await nextTick();

      const hqFolderError = {
        response: {
          status: 403,
          data: {
            error: {
              code: 'HQ_FOLDER_MODIFICATION_BLOCKED',
              message:
                'This automation group is managed by HQ and cannot be modified from this account',
            },
          },
        },
      };
      api.deleteCampaignGroup.mockRejectedValueOnce(hqFolderError);
      folderAssignmentSyncMocks.mocks.$confirm.mockResolvedValueOnce(true);

      await wrapper.vm.archiveGroup();
      await flushPromises();

      expect(folderAssignmentSyncMocks.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message:
          'This automation group is managed by HQ and cannot be modified from this account',
      });
    });
  });

  describe('Go back to HQ Group', () => {
    const childAccountMocks = createDefaultMocks({
      getters: { isHQ: false, isBrandBotAdmin: true },
      state: {
        user: {
          current_account: {
            family: { account_id: 999 },
          },
        },
      },
      featureFlags: { folderAssignmentSync: true },
    });

    beforeEach(() => {
      api.switchMembership.mockResolvedValue({
        redirect_url: '/campaigns',
      });
      childAccountMocks.mocks.$store.dispatch.mockResolvedValue(undefined);
    });

    it('shows go back link for synced groups on child accounts', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...childAccountMocks,
      });

      await flushPromises();
      await wrapper.setData({
        currentFolder: 1,
        folders: [
          {
            id: 1,
            name: 'Synced Group',
            count: '2',
            hq_folder_id: 42,
          },
        ],
      });
      await nextTick();

      const backLink = wrapper.find('[data-test="go-back-to-hq-group"]');
      expect(backLink.exists()).toBe(true);
      expect(backLink.text()).toBe('Go back to HQ Group');
    });

    it('hides go back link on HQ accounts', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...createDefaultMocks({
          getters: { isHQ: true, isBrandBotAdmin: true },
          state: {
            user: {
              current_account: {
                family: { account_id: 999 },
              },
            },
          },
        }),
      });

      await flushPromises();
      await wrapper.setData({
        currentFolder: 1,
        folders: [{ id: 1, name: 'HQ Group', count: '2', hq_folder_id: 42 }],
      });
      await nextTick();

      expect(wrapper.find('[data-test="go-back-to-hq-group"]').exists()).toBe(
        false
      );
    });

    it('hides go back link when folder is not synced to HQ', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...childAccountMocks,
      });

      await flushPromises();
      await wrapper.setData({
        currentFolder: 1,
        folders: [
          {
            id: 1,
            name: 'Local Group',
            count: '2',
            hq_folder_id: null,
          },
        ],
      });
      await nextTick();

      expect(wrapper.find('[data-test="go-back-to-hq-group"]').exists()).toBe(
        false
      );
    });

    it('hides go back link for users without HQ admin permissions', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...createDefaultMocks({
          getters: { isHQ: false, isBrandBotAdmin: false },
          state: {
            user: {
              is_hq_admin: false,
              current_account: {
                family: { account_id: 999 },
              },
            },
          },
          featureFlags: { folderAssignmentSync: true },
        }),
      });

      await flushPromises();
      await wrapper.setData({
        currentFolder: 1,
        folders: [
          {
            id: 1,
            name: 'Synced Group',
            count: '2',
            hq_folder_id: 42,
          },
        ],
      });
      await nextTick();

      expect(wrapper.find('[data-test="go-back-to-hq-group"]').exists()).toBe(
        false
      );
    });

    it('switches to HQ account and opens the mapped group', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...childAccountMocks,
      });

      await flushPromises();
      await wrapper.setData({
        currentFolder: 1,
        folders: [
          {
            id: 1,
            name: 'Synced Group',
            count: '2',
            hq_folder_id: 42,
          },
        ],
      });
      await wrapper.vm.handleGoBackToHqAutomationGroup();
      await flushPromises();

      expect(sessionStorageMock.setItem).toHaveBeenCalledWith(
        'campaignsState',
        JSON.stringify({ tab: '', currentFolder: 42 })
      );
      expect(api.switchMembership).toHaveBeenCalledWith({
        account_id: 999,
        redirect_url: '/campaigns',
      });
      expect(childAccountMocks.mocks.$store.dispatch).toHaveBeenCalledWith(
        'refreshUser'
      );
    });

    it('does not persist campaignsState when account switch fails', async () => {
      api.switchMembership.mockRejectedValueOnce('Switch failed');

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...childAccountMocks,
      });

      await flushPromises();
      await wrapper.setData({
        currentFolder: 1,
        folders: [
          {
            id: 1,
            name: 'Synced Group',
            count: '2',
            hq_folder_id: 42,
          },
        ],
      });
      sessionStorageMock.setItem.mockClear();

      await wrapper.vm.handleGoBackToHqAutomationGroup();
      await flushPromises();

      expect(sessionStorageMock.setItem).not.toHaveBeenCalledWith(
        'campaignsState',
        expect.any(String)
      );
      expect(childAccountMocks.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: 'Switch failed',
      });
    });
  });

  describe('Test sort and filter functionality', () => {
    const campaignsMockData = {
      campaigns: [
        {
          id: 133958,
          uuid: '44618bc5-1c9a-49f0-9cf4-e257bd1eabd5',
          name: 'Campaign 1',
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
          selected: false,
        },
        {
          id: 133983,
          uuid: '610bbff7-d5cd-468e-bd87-798a77328f3f',
          name: 'Campaign 2',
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
          selected: false,
        },
        {
          id: 134201,
          uuid: '3210e2a2-76f4-4bc3-9fee-adc75d01573c',
          name: 'Campaign 3',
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
          selected: false,
        },
        {
          id: 134273,
          uuid: '5d4f282f-1f75-4c67-8a45-cfb18e1e97b9',
          name: 'Campaign 4',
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
          selected: false,
        },
      ],
    };

    beforeEach(() => {
      api.getAllCampaigns.mockResolvedValue(campaignsMockData);
    });

    [
      { value: 'oldest', label: 'Oldest' },
      { value: 'newest', label: 'Newest' },
    ].forEach((sort) => {
      it(`should sort campaigns by ${sort.label} when "${sort.value}" is selected`, async () => {
        const wrapper = mount(Campaigns, {
          stubs: createComponentStubs(),
          ...mocksOpts,
        });

        await wrapper.vm.fetchCampaigns();
        await flushPromises();

        wrapper.vm.selectSort({ value: sort.value, label: sort.label });
        await flushPromises();

        expect(api.getAllCampaigns).toHaveBeenCalledWith(
          expect.objectContaining({ sort: sort.value })
        );
      });
    });

    it('should reset All Automations view to custom order (no sort)', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await flushPromises();

      api.getAllCampaigns.mockClear();
      await wrapper.setData({
        searchQuery: 'welcome flow',
        selectedFilters: { Status: 'active' },
        selected_sort: 'oldest',
      });

      wrapper.vm.handleFetchAndDeleteQuery(wrapper.vm.fetchCampaigns);
      await flushPromises();

      expect(wrapper.vm.searchQuery).toBe('');
      expect(wrapper.vm.selectedFilters).toEqual({});
      expect(wrapper.vm.selected_sort).toBeNull();
      expect(api.getAllCampaigns).toHaveBeenCalledWith(
        expect.objectContaining({
          page: 1,
          limit: 10,
        })
      );
      expect(api.getAllCampaigns).toHaveBeenCalledWith(
        expect.not.objectContaining({ sort: expect.anything() })
      );
    });

    [
      {
        value: 'active',
        label: 'Active',
        section: 'Status',
        apiParam: 'status',
      },
      { value: 'draft', label: 'Draft', section: 'Status', apiParam: 'status' },
      {
        value: 'paused',
        label: 'Paused',
        section: 'Status',
        apiParam: 'status',
      },
      {
        value: 'hq',
        label: 'HQ Automations',
        section: 'Source',
        apiParam: 'filter',
      },
      {
        value: 'non_hq',
        label: 'Non-HQ Automations',
        section: 'Source',
        apiParam: 'filter',
      },
    ].forEach((filter) => {
      it(`should filter campaigns by ${filter.label} when "${filter.value}" is selected`, async () => {
        const wrapper = mount(Campaigns, {
          stubs: createComponentStubs(),
          ...mocksOpts,
        });

        await wrapper.vm.fetchCampaigns();
        await flushPromises();

        wrapper.vm.handleFilterSelection(filter.section, filter.value);
        await flushPromises();

        expect(api.getAllCampaigns).toHaveBeenCalledWith(
          expect.objectContaining({
            [filter.apiParam]: filter.value,
          })
        );
      });
    });

    it('should hide filter by HQ when it is non-HQ account selected', async () => {
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await wrapper.vm.fetchCampaigns();
      await flushPromises();

      const filterOptions = wrapper.vm.filterOptions;
      const sourceSection = filterOptions.find((f) => f.title === 'Source');
      expect(sourceSection).toBeUndefined();
    });

    it('should display campaigns in API response order', async () => {
      const mockCampaigns = [
        {
          id: 1,
          name: 'Older Campaign',
          created_at: '2023-01-01 10:00:00',
          is_archived: 0,
          order: null,
        },
        {
          id: 2,
          name: 'Newer Campaign',
          created_at: '2023-12-31 12:00:00',
          is_archived: 0,
          order: null,
        },
        {
          id: 3,
          name: 'Campaign with order 1',
          created_at: '2023-12-31 12:00:00',
          is_archived: 0,
          order: '1',
        },
        {
          id: 4,
          name: 'Campaign with order 0',
          created_at: '2023-12-31 12:00:00',
          is_archived: 0,
          order: '0',
        },
      ];

      api.getAllCampaigns.mockResolvedValue({ campaigns: mockCampaigns });

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await wrapper.vm.fetchCampaigns();
      await flushPromises();

      // Campaigns are in API response order (no client-side sort)
      const campaigns = wrapper.vm.campaigns;

      expect(campaigns[0].name).toBe('Older Campaign');
      expect(campaigns[1].name).toBe('Newer Campaign');
      expect(campaigns[2].name).toBe('Campaign with order 1');
      expect(campaigns[3].name).toBe('Campaign with order 0');
    });

    it('should maintain folder context when filtering campaigns', async () => {
      const mockFolderCampaigns = {
        campaigns: [
          {
            id: 1,
            name: 'Active Campaign',
            turned_on_at: '2023-12-31 12:00:00',
            paused_at: null,
            is_archived: 0,
            created_at: '2023-12-31 12:00:00',
          },
          {
            id: 2,
            name: 'Draft Campaign',
            turned_on_at: null,
            paused_at: null,
            is_archived: 0,
            created_at: '2023-12-31 12:00:00',
          },
          {
            id: 3,
            name: 'Paused Campaign',
            turned_on_at: null,
            paused_at: '2023-12-31 12:00:00',
            is_archived: 0,
            created_at: '2023-12-31 12:00:00',
          },
        ],
      };

      api.getCampaignFolder.mockResolvedValue(mockFolderCampaigns);

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await wrapper.setData({ currentFolder: 1 });
      await wrapper.vm.fetchCampaignsInGroup(1);
      await flushPromises();

      await wrapper.setData({ selectedFilters: { Status: 'active' } });
      await wrapper.vm.filterCampaigns();
      await flushPromises();

      expect(wrapper.vm.currentFolder).toBe(1);
      expect(wrapper.vm.campaigns.length).toBe(1);
      expect(wrapper.vm.campaigns[0].name).toBe('Active Campaign');
    });

    it('should maintain folder context when sorting campaigns', async () => {
      const mockFolderCampaigns = {
        campaigns: [
          {
            id: 1,
            name: 'Old Campaign',
            created_at: '2023-01-01 10:00:00',
            is_archived: 0,
          },
          {
            id: 2,
            name: 'New Campaign',
            created_at: '2023-12-31 12:00:00',
            is_archived: 0,
          },
        ],
      };

      api.getCampaignFolder.mockResolvedValue(mockFolderCampaigns);

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await wrapper.setData({ currentFolder: 1 });
      await wrapper.vm.fetchCampaignsInGroup(1);
      await flushPromises();

      await wrapper.setData({ selected_sort: 'newest' });
      await wrapper.vm.filterCampaigns();
      await flushPromises();

      expect(wrapper.vm.currentFolder).toBe(1);
      expect(wrapper.vm.campaigns[0].name).toBe('New Campaign');
      expect(wrapper.vm.campaigns[1].name).toBe('Old Campaign');

      await wrapper.setData({ selected_sort: 'oldest' });
      await wrapper.vm.filterCampaigns();
      await flushPromises();

      expect(wrapper.vm.currentFolder).toBe(1);
      expect(wrapper.vm.campaigns[0].name).toBe('Old Campaign');
      expect(wrapper.vm.campaigns[1].name).toBe('New Campaign');
    });

    it('should handle both filtering and sorting in folder context', async () => {
      const mockFolderCampaigns = {
        campaigns: [
          {
            id: 1,
            name: 'Old Active Campaign',
            turned_on_at: '2023-01-01 10:00:00',
            paused_at: null,
            created_at: '2023-01-01 10:00:00',
            is_archived: 0,
          },
          {
            id: 2,
            name: 'New Active Campaign',
            turned_on_at: '2023-12-31 12:00:00',
            paused_at: null,
            created_at: '2023-12-31 12:00:00',
            is_archived: 0,
          },
          {
            id: 3,
            name: 'New Draft Campaign',
            turned_on_at: null,
            paused_at: null,
            created_at: '2023-12-31 12:00:00',
            is_archived: 0,
          },
        ],
      };

      api.getCampaignFolder.mockResolvedValue(mockFolderCampaigns);

      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await wrapper.setData({ currentFolder: 1 });
      await wrapper.vm.fetchCampaignsInGroup(1);
      await flushPromises();

      await wrapper.setData({
        selectedFilters: { Status: 'active' },
        selected_sort: 'newest',
      });
      await wrapper.vm.filterCampaigns();
      await flushPromises();

      expect(wrapper.vm.currentFolder).toBe(1);
      expect(wrapper.vm.campaigns.length).toBe(2);
      expect(wrapper.vm.campaigns[0].name).toBe('New Active Campaign');
      expect(wrapper.vm.campaigns[1].name).toBe('Old Active Campaign');
    });
  });

  describe('Pagination', () => {
    let wrapper;

    it('should show pagination when totalItems is greater than perPage', async () => {
      api.getAllCampaigns.mockResolvedValue({
        campaigns: mockCampaignsResponse.campaigns,
        pagination: {
          total: 18,
          page_size: 10,
        },
      });

      wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await flushPromises();
      await nextTick();

      const paginationContainer = wrapper.find('[data-test-pagination]');
      expect(paginationContainer.exists()).toBe(true);
    });

    it('should call /campaigns with query param when searchQuery is not empty', async () => {
      const xplSearch = wrapper.find('[data-test-xpl-search]');
      expect(xplSearch.exists()).toBe(true);

      const searchInput = xplSearch.find('input');
      await searchInput.setValue('test');

      // Wait for debounce to complete (300ms + buffer)
      await new Promise((resolve) => setTimeout(resolve, 400));
      await nextTick();

      expect(api.getAllCampaigns).toHaveBeenCalledWith({
        query: 'test',
        page: 1,
        limit: 10,
      });
    });
  });

  // Regression tests for XG-4844: archived view leaked active pagination state
  // and routed a "next page" click back into the active campaigns list. Fixed
  // by passing pagination params through to /campaigns?get_archives=true and
  // reading the pagination block from its response.
  describe('Archived view pagination (XG-4844)', () => {
    beforeEach(() => {
      api.getAllCampaigns.mockResolvedValue({
        campaigns: mockCampaignsResponse.campaigns,
        pagination: {
          total: 417,
          last_page: 42,
          page_size: 10,
        },
      });
      api.getAllArchivedCampaigns.mockResolvedValue({
        campaigns: [
          {
            id: 133958,
            uuid: '44618bc5-1c9a-49f0-9cf4-e257bd1eabd5',
            name: "Steph's Syncing Test",
            is_archived: 1,
            deleted_at: '2023-05-16 19:42:41',
          },
        ],
        pagination: {
          total: 25,
          last_page: 3,
          page_size: 10,
        },
      });
    });

    it('renders pagination based on the archived response, not the active list state', async () => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await flushPromises();
      await nextTick();

      // Active list came back with 417 items → 42-page pager.
      expect(wrapper.vm.totalItems).toBe(417);
      expect(wrapper.vm.lastPage).toBe(42);

      const archivedBtn = wrapper.find('[data-test-archived-campaigns-button]');
      await archivedBtn.trigger('click');
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.tab).toBe('archived');
      expect(wrapper.vm.archived_campaigns).toBe(true);
      // Now reflects the archived endpoint's pagination, not the leftover
      // 417 / 42 from the active list.
      expect(wrapper.vm.totalItems).toBe(25);
      expect(wrapper.vm.lastPage).toBe(3);
      expect(wrapper.find('[data-test-pagination]').exists()).toBe(true);
    });

    it('fetches the archived list exactly once when switching from an active page > 1', async () => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await flushPromises();
      await nextTick();

      // Simulate the user having paginated forward in the active list.
      await wrapper.setData({ currentPage: 3 });
      await flushPromises();
      await nextTick();

      api.getAllArchivedCampaigns.mockClear();

      const archivedBtn = wrapper.find('[data-test-archived-campaigns-button]');
      await archivedBtn.trigger('click');
      await flushPromises();
      await nextTick();

      // handleFetchAndDeleteQuery resets currentPage via resetPagination(),
      // which suppresses the currentPage watcher so only the fetch we issue
      // ourselves runs — no duplicate getAllArchivedCampaigns request.
      expect(api.getAllArchivedCampaigns).toHaveBeenCalledTimes(1);
      expect(api.getAllArchivedCampaigns).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, limit: 10 })
      );
      expect(wrapper.vm.currentPage).toBe(1);
    });

    it('requests the next page from the archived endpoint without flipping back to active', async () => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await flushPromises();
      await nextTick();

      const archivedBtn = wrapper.find('[data-test-archived-campaigns-button]');
      await archivedBtn.trigger('click');
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.tab).toBe('archived');
      expect(wrapper.vm.archived_campaigns).toBe(true);

      api.getAllCampaigns.mockClear();
      api.getAllArchivedCampaigns.mockClear();

      wrapper.vm.handlePageChange({ detail: 2 });
      await flushPromises();
      await nextTick();

      expect(api.getAllCampaigns).not.toHaveBeenCalled();
      expect(api.getAllArchivedCampaigns).toHaveBeenCalledTimes(1);
      expect(api.getAllArchivedCampaigns).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2, limit: 10 })
      );
      expect(wrapper.vm.tab).toBe('archived');
      expect(wrapper.vm.archived_campaigns).toBe(true);
    });

    it('does not double-fetch when switching tabs while a search query is active', async () => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await flushPromises();
      await nextTick();

      // Land on Archived with a non-empty search query.
      const archivedBtn = wrapper.find('[data-test-archived-campaigns-button]');
      await archivedBtn.trigger('click');
      await flushPromises();
      await nextTick();

      await wrapper.setData({ searchQuery: 'welcome' });
      await flushPromises();
      await nextTick();

      api.getAllArchivedCampaigns.mockClear();
      api.getAllCampaigns.mockClear();

      // Switch back to the active tab. handleFetchAndDeleteQuery clears
      // searchQuery from 'welcome' → '' which schedules the searchQuery
      // watcher; the synchronous fetchCampaigns call should be the only
      // active-list request issued.
      await wrapper.find('.bb-aside .item').trigger('click');
      await flushPromises();
      await nextTick();

      expect(api.getAllArchivedCampaigns).not.toHaveBeenCalled();
      expect(api.getAllCampaigns).toHaveBeenCalledTimes(1);
    });

    it('forwards the search query to the archived endpoint and resets to page 1', async () => {
      sessionStorageMock.getItem.mockReturnValueOnce(null);
      const wrapper = mount(Campaigns, {
        stubs: createComponentStubs(),
        ...mocksOpts,
      });

      await flushPromises();
      await nextTick();

      const archivedBtn = wrapper.find('[data-test-archived-campaigns-button]');
      await archivedBtn.trigger('click');
      await flushPromises();
      await nextTick();

      // Land on a later page first to exercise resetPagination in the
      // searchQuery watcher path.
      await wrapper.setData({ currentPage: 2 });
      await flushPromises();
      await nextTick();

      api.getAllArchivedCampaigns.mockClear();
      api.getAllCampaigns.mockClear();

      await wrapper.setData({ searchQuery: 'welcome' });
      await flushPromises();
      await nextTick();

      expect(api.getAllCampaigns).not.toHaveBeenCalled();
      expect(api.getAllArchivedCampaigns).toHaveBeenCalledTimes(1);
      expect(api.getAllArchivedCampaigns).toHaveBeenCalledWith(
        expect.objectContaining({ query: 'welcome', page: 1, limit: 10 })
      );
      expect(wrapper.vm.currentPage).toBe(1);
    });
  });
});
