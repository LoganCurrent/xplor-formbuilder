import { mount } from '@vue/test-utils';
import SyncCampaignFolderModal from '@/components/Campaigns/SyncCampaignFolderModal.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('SyncCampaignFolderModal.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      'campaign-folders/*/sync': { message: 'Folder sync initiated' },
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const createWrapper = (props = {}) =>
    mount(SyncCampaignFolderModal, {
      props: {
        modelValue: true,
        folderId: 42,
        ...props,
      },
      ...mocksOpts,
    });

  it('renders confirmation copy when open', () => {
    const wrapper = createWrapper();

    expect(
      wrapper.find('[data-test="sync-campaign-folder-modal-title"]').text()
    ).toBe('Sync this automation group?');
    expect(
      wrapper.find('[data-test="sync-campaign-folder-modal-body"]').text()
    ).toContain('Create the group in child accounts');
  });

  it('does not call API when cancel is clicked', async () => {
    const wrapper = createWrapper();

    await wrapper
      .find('[data-test="sync-campaign-folder-modal-cancel"]')
      .trigger('click');

    expect(authAxios.post).not.toHaveBeenCalled();
    expect(wrapper.emitted('update:modelValue')).toContainEqual([false]);
  });

  it('syncs folder via authAxios when sync is confirmed', async () => {
    const wrapper = createWrapper();

    await wrapper
      .find('[data-test="sync-campaign-folder-modal-confirm"]')
      .trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('campaign-folders/42/sync', {
      reconcile_assignments: true,
    });
    expect(wrapper.emitted('synced')).toHaveLength(1);
    expect(wrapper.emitted('update:modelValue')).toContainEqual([false]);
  });

  it('does not render the reconcile assignments checkbox', () => {
    const wrapper = createWrapper();

    expect(
      wrapper.find('[data-test="reconcile-assignments-checkbox"]').exists()
    ).toBe(false);
  });

  it('does not emit synced when sync API fails', async () => {
    setupIntegrationsAuthAxiosPost({
      'campaign-folders/*/sync': () => {
        throw new Error('Sync failed');
      },
    });
    const wrapper = createWrapper();

    await wrapper.vm.handleSync();
    await flushPromises();

    expect(wrapper.emitted('synced')).toBeUndefined();
    expect(wrapper.vm.isLoading).toBe(false);
  });
});
