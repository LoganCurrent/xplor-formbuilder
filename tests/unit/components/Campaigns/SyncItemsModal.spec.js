import { shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import { getCampaignAutoItemsV2 } from '@/api';
import EventBus from '@/event-bus';
import SyncItemsModal from '@/components/Campaigns/Campaign/SyncItemsModal.vue';
import Vuex from 'vuex';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCampaignAutoItemsV2: jest.fn().mockResolvedValue({
    content_items: [],
  }),
}));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('SyncItemsModal.vue', () => {
  const mockItems = [
    { id: 1, title: 'Email 1', type: 'email', synced_account_ids: [1, 2, 3] },
    {
      id: 2,
      title: 'Task 1',
      type: 'task',
      synced_account_ids: [1, 2, 3, 4, 5],
    },
  ];

  const createStore = (selectedAccounts = { 1: true, 2: true, 3: true }) => {
    return new Vuex.Store({
      modules: {
        campaigns: {
          namespaced: true,
          state: {
            selectedAccounts,
          },
          getters: {
            selectedAccounts: (state) => state.selectedAccounts,
          },
        },
      },
    });
  };

  const stubs = {
    'xpl-icon': true,
    'xpl-list': {
      template: '<div class="content-item"><slot /></div>',
    },
    'xpl-badge': true,
    'xpl-button': {
      template: '<button><slot/></button>',
    },
    'xpl-checkbox': true,
  };

  const mountComponent = (
    props = {},
    selectedAccounts = { 1: true, 2: true, 3: true }
  ) => {
    const store = createStore(selectedAccounts);
    return shallowMount(SyncItemsModal, {
      store, // Vue 2
      propsData: {
        campaignId: 123,
        ...props,
      },
      stubs, // Vue 2
      global: { plugins: [store], stubs }, // Vue 3
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    getCampaignAutoItemsV2.mockResolvedValue({
      content_items: [],
    });
  });

  it('shows default sync text and button when actionType is not provided', async () => {
    const wrapper = mountComponent();

    await nextTick();
    const description = wrapper.find('.description');

    expect(description.text()).toBe(
      'Sync the following items to the selected child accounts.'
    );
    expect(wrapper.vm.buttonText).toBe('Sync');
  });

  it('shows set live text and button when actionType is live', async () => {
    const wrapper = mountComponent({ actionType: 'live' });

    await nextTick();
    const description = wrapper.find('.description');

    expect(description.text()).toBe(
      'Set live the following items to the selected child accounts.'
    );
    expect(wrapper.vm.buttonText).toBe('Set live');
  });

  it('shows pause text and button when actionType is pause', async () => {
    const wrapper = mountComponent({ actionType: 'pause' });

    await nextTick();
    const description = wrapper.find('.description');

    expect(description.text()).toBe(
      'Pause the following items to the selected child accounts.'
    );
    expect(wrapper.vm.buttonText).toBe('Pause');
  });

  it('updates text and button when actionType prop changes', async () => {
    const wrapper = mountComponent();

    await nextTick();
    expect(wrapper.find('.description').text()).toBe(
      'Sync the following items to the selected child accounts.'
    );
    expect(wrapper.vm.buttonText).toBe('Sync');

    await wrapper.setProps({ actionType: 'live' });
    expect(wrapper.find('.description').text()).toBe(
      'Set live the following items to the selected child accounts.'
    );
    expect(wrapper.vm.buttonText).toBe('Set live');

    await wrapper.setProps({ actionType: 'pause' });
    expect(wrapper.find('.description').text()).toBe(
      'Pause the following items to the selected child accounts.'
    );
    expect(wrapper.vm.buttonText).toBe('Pause');

    await wrapper.setProps({ actionType: null });
    expect(wrapper.find('.description').text()).toBe(
      'Sync the following items to the selected child accounts.'
    );
    expect(wrapper.vm.buttonText).toBe('Sync');
  });

  it('fetches content items on created and sets them as selected', async () => {
    getCampaignAutoItemsV2.mockResolvedValue({
      content_items: mockItems,
    });

    const wrapper = mountComponent({ campaignId: 123 });

    expect(wrapper.vm.loading).toBe(true);

    await nextTick();
    await nextTick();

    expect(wrapper.vm.loading).toBe(false);
    expect(wrapper.vm.contentItems.length).toBe(2);
    expect(wrapper.vm.contentItems.every((item) => item.isSelected)).toBe(true);
  });

  it('toggles selectedAll and updates all checkboxes when selectAll is clicked', async () => {
    const wrapper = mountComponent({ campaignId: 123 });

    await nextTick();
    wrapper.setData({
      contentItems: mockItems.map((i) => ({ ...i, isSelected: true })),
      selectedAll: true,
    });

    await wrapper.find('.select-all').trigger('click');
    expect(wrapper.vm.selectedAll).toBe(false);
    expect(
      wrapper.vm.contentItems.every((item) => item.isSelected === false)
    ).toBe(true);

    await wrapper.find('.select-all').trigger('click');
    expect(wrapper.vm.selectedAll).toBe(true);
    expect(
      wrapper.vm.contentItems.every((item) => item.isSelected === true)
    ).toBe(true);
  });

  it('updates item isSelected state on onSelect()', async () => {
    const wrapper = mountComponent({ campaignId: 123 });

    await nextTick();
    wrapper.setData({
      contentItems: [{ id: 1, isSelected: true }],
    });

    wrapper.vm.onSelect(0, false);
    expect(wrapper.vm.contentItems[0].isSelected).toBe(false);
  });

  it('emits sync_items_modal.sync with selected item IDs on syncItems()', async () => {
    const wrapper = mountComponent({
      campaignId: 123,
      type: 'content_only',
    });

    await nextTick();
    wrapper.setData({
      contentItems: [
        { id: 1, isSelected: true },
        { id: 2, isSelected: true },
        { id: 3, isSelected: true },
      ],
    });

    wrapper.vm.syncItems();
    expect(EventBus.$emit).toHaveBeenCalledWith('sync_items_modal.sync', {
      forSync: [1, 2, 3],
      type: 'content_only',
      selectedAll: true,
    });
  });

  it('emits sync_items_modal.close when closeModal is called', async () => {
    const wrapper = mountComponent({ campaignId: 123 });

    await nextTick();
    wrapper.vm.closeModal();
    expect(EventBus.$emit).toHaveBeenCalledWith('sync_items_modal.close');
  });

  it('calls getTypeLabel and returns correct label', async () => {
    const wrapper = mountComponent({ campaignId: 123 });

    await nextTick();
    expect(wrapper.vm.getTypeLabel('task')).toBe('Task');
    expect(wrapper.vm.getTypeLabel('phone_call')).toBe('Call Reminder');
    expect(wrapper.vm.getTypeLabel('tag')).toBe('Tag');
    expect(wrapper.vm.getTypeLabel('email')).toBe('Email');
    expect(wrapper.vm.getTypeLabel('unknown')).toBe('unknown');
  });

  it('renders title and description correctly', async () => {
    const wrapper = mountComponent({
      campaignId: 123,
      type: 'content_only',
    });

    await nextTick();
    const title = wrapper.find('[data-test-modal-title]');
    expect(title.exists()).toBe(true);
    expect(title.text()).toBe('Select Content');

    const description = wrapper.find('.description');
    expect(description.exists()).toBe(true);
    expect(description.text()).toBe(
      'Sync the following items to the selected child accounts.'
    );
  });

  it('shows the selected numbers correctly', async () => {
    const wrapper = mountComponent({ campaignId: 123 });

    await nextTick();
    wrapper.setData({
      contentItems: [
        { isSelected: true },
        { isSelected: false },
        { isSelected: true },
      ],
    });

    await nextTick();
    const selectedItems = wrapper.find('.selected-number');
    expect(selectedItems.exists()).toBe(true);
    expect(selectedItems.text()).toBe('2 Selected');
  });

  it('renders classes', async () => {
    const wrapper = mountComponent({ campaignId: 123 });

    await nextTick();
    expect(wrapper.find('.description').exists()).toBe(true);
    expect(wrapper.find('.selected-group').exists()).toBe(true);
    expect(wrapper.find('.selected-number').exists()).toBe(true);
    expect(wrapper.find('.content-item-group').exists()).toBe(true);
  });

  it('renders xpl-list correctly', async () => {
    const wrapper = mountComponent({ campaignId: 123, actionType: 'live' });

    await nextTick();
    wrapper.setData({
      contentItems: [
        {
          id: 1,
          isSelected: true,
          type: 'email',
          title: 'Email',
          synced_account_ids: [1, 2],
        },
        {
          id: 2,
          isSelected: false,
          type: 'sms',
          title: 'SMS',
          synced_account_ids: [],
        },
        {
          id: 3,
          isSelected: true,
          type: 'tag',
          title: 'Tag',
          synced_account_ids: [1, 3],
        },
      ],
    });

    await nextTick();
    const listItem = wrapper.findAll('.content-item');
    expect(listItem.length).toBe(3);
    const listItemTitle = wrapper.findAll('.item-title');
    expect(listItemTitle.at(0).text()).toBe('Email');
    expect(listItemTitle.at(1).text()).toBe('SMS');
    expect(listItemTitle.at(2).text()).toBe('Tag');
  });

  it('displays synced accounts count when available', async () => {
    const wrapper = mountComponent({ campaignId: 123, actionType: 'live' });

    await nextTick();
    wrapper.setData({
      contentItems: [
        {
          id: 1,
          title: 'Email 1',
          type: 'email',
          synced_account_ids: [1, 2],
          isSelected: true,
        },
        {
          id: 2,
          title: 'Task 1',
          type: 'task',
          synced_account_ids: [1, 2, 3],
          isSelected: true,
        },
      ],
    });

    await nextTick();
    const syncedAccountsElements = wrapper.findAll('.synced-accounts-count');
    expect(syncedAccountsElements.length).toBe(2);
    expect(
      syncedAccountsElements.at(0).text().replace(/\s+/g, ' ').trim()
    ).toBe('2 Selected Accounts');
    expect(
      syncedAccountsElements.at(1).text().replace(/\s+/g, ' ').trim()
    ).toBe('3 Selected Accounts');
  });

  it('does not display synced accounts count when not available', async () => {
    const wrapper = mountComponent({ campaignId: 123 });

    await nextTick();
    wrapper.setData({
      contentItems: [
        { id: 1, title: 'Email 1', type: 'email', isSelected: true },
        {
          id: 2,
          title: 'Task 1',
          type: 'task',
          synced_account_ids: [],
          isSelected: true,
        },
      ],
    });

    await nextTick();
    const syncedAccountsElements = wrapper.findAll('.synced-accounts-count');
    expect(syncedAccountsElements.length).toBe(0);
  });

  it('displays synced accounts count with correct styling', async () => {
    const wrapper = mountComponent({ campaignId: 123, actionType: 'live' });

    await nextTick();
    wrapper.setData({
      contentItems: [
        {
          id: 1,
          title: 'Email 1',
          type: 'email',
          synced_account_ids: [1],
          isSelected: true,
        },
      ],
    });

    await nextTick();
    const syncedAccountsElement = wrapper.find('.synced-accounts-count');
    expect(syncedAccountsElement.exists()).toBe(true);
    expect(syncedAccountsElement.text().replace(/\s+/g, ' ').trim()).toBe(
      '1 Selected Account'
    );
    expect(syncedAccountsElement.classes()).toContain('synced-accounts-count');
  });

  it('renders item info container with title and synced accounts count', async () => {
    const wrapper = mountComponent({ campaignId: 123, actionType: 'live' });

    await nextTick();
    wrapper.setData({
      contentItems: [
        {
          id: 1,
          title: 'Test Item',
          type: 'email',
          synced_account_ids: [1],
          isSelected: true,
        },
      ],
    });

    await nextTick();
    const itemInfo = wrapper.find('.item-info');
    expect(itemInfo.exists()).toBe(true);

    const itemTitle = itemInfo.find('.item-title');
    expect(itemTitle.exists()).toBe(true);
    expect(itemTitle.text()).toBe('Test Item');

    const syncedAccountsCount = itemInfo.find('.synced-accounts-count');
    expect(syncedAccountsCount.exists()).toBe(true);
    expect(syncedAccountsCount.text().replace(/\s+/g, ' ').trim()).toBe(
      '1 Selected Account'
    );
  });

  it('handles zero synced accounts count', async () => {
    const wrapper = mountComponent({ campaignId: 123, actionType: 'live' });

    await nextTick();
    wrapper.setData({
      contentItems: [
        {
          id: 1,
          title: 'Email 1',
          type: 'email',
          synced_account_ids: [],
          isSelected: true,
        },
      ],
    });

    await nextTick();
    const syncedAccountsElements = wrapper.findAll('.synced-accounts-count');
    expect(syncedAccountsElements.length).toBe(0);
  });

  describe('getCampaignAutoItemsV2 via authAxios', () => {
  const authAxiosItems = [
    { id: 1, title: 'Email 1', type: 'email', synced_account_ids: [1, 2, 3] },
    {
      id: 2,
      title: 'Task 1',
      type: 'task',
      synced_account_ids: [1, 2, 3, 4, 5],
    },
  ];

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'v2/campaigns/*/content-items': { content_items: authAxiosItems },
    });
    getCampaignAutoItemsV2.mockImplementation(
      jest.requireActual('@/api').getCampaignAutoItemsV2
    );
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads content items via authAxios when modal is created', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('v2/campaigns/123/content-items');
    expect(wrapper.vm.contentItems).toEqual(
      authAxiosItems.map((item) => ({
        ...item,
        isSelected: true,
      }))
    );
  });
  });
});
