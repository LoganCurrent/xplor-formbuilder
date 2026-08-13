import { mount } from '@vue/test-utils';
import SyncSegmentModal from '@/components/Contacts/SyncSegmentModal.vue';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import authAxios from '@/api/AuthAxios';
import {
  setupIntegrationsAuthAxiosPost,
  resetIntegrationsAuthAxiosMocks,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('SyncSegmentModal.vue', () => {
  let wrapper;
  let mocksOpts;
  const mockSegmentGroup = {
    id: 1,
    name: 'Test Segment Group',
  };
  const createWrapper = (propsData = {}) => {
    return mount(SyncSegmentModal, {
      propsData: {
        syncType: 'segment_group',
        segmentGroup: mockSegmentGroup,
        ...propsData,
      },
      ...mocksOpts,
    });
  };
  beforeEach(() => {
    jest.clearAllMocks();
    mocksOpts = createDefaultMocks();
    
    // Setup authAxios routes
    setupIntegrationsAuthAxiosPost({
      'segment-groups/1/sync': { message: 'Success' },
    });
  });

  afterEach(() => {
    wrapper.unmount();
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders correctly with required props', () => {
    wrapper = createWrapper();
    expect(wrapper.find('.modal-overlay').exists()).toBe(true);
    expect(wrapper.find('.modal-content').exists()).toBe(true);
    expect(wrapper.find('h3').text()).toBe('Sync to All Child Accounts');
    expect(wrapper.vm.selectedSyncType).toBe('sync_new_only');
  });

  it('calls correct API method when sync button is clicked', async () => {
    wrapper = createWrapper({ syncType: 'segment_group' });
    wrapper.setData({ selectedSyncType: 'update_existing' });
    const syncButton = wrapper.find('.sync-button');
    await syncButton.trigger('click');
    expect(authAxios.post).toHaveBeenCalledWith('segment-groups/1/sync', {
      sync_type: 'update_existing',
      sync_scope: 'group_only',
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Success',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('sync-segment-modal.close');
  });

  it('closes modal when cancel button is clicked', async () => {
    wrapper = createWrapper();
    const cancelButton = wrapper.find('.cancel-button');
    await cancelButton.trigger('click');
    expect(EventBus.$emit).toHaveBeenCalledWith('sync-segment-modal.close');
  });

  it('updates selectedSyncType when radio button is selected', async () => {
    wrapper = createWrapper();
    const updateRadio = wrapper.find('input[value="update_existing"]');
    await updateRadio.setChecked();
    expect(wrapper.vm.selectedSyncType).toBe('update_existing');
  });

  it('handles API errors gracefully', async () => {
    const error = new Error('Network error');
    jest.mocked(authAxios.post).mockRejectedValueOnce(error);
    wrapper = createWrapper();
    wrapper.setData({ selectedSyncType: 'update_existing' });
    await wrapper.vm.handleSync();
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      caption: 'An error occurred during sync',
      message: error,
    });
    expect(wrapper.vm.isLoading).toBe(false);
  });
});
