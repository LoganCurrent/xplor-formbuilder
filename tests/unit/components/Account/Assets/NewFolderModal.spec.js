import { mount } from '@vue/test-utils';
import NewFolderModal from '@/components/Account/Assets/NewFolderModal.vue';
import authAxios from '@/api/AuthAxios';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('Account/Assets/NewFolderModal.vue', () => {
  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('creates a folder via authAxios when Save is clicked', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/assets': { message: 'Folder created' },
    });

    const mocksOpts = createDefaultMocks();
    const wrapper = mount(NewFolderModal, {
      ...mocksOpts,
    });

    const input = wrapper.find('input[placeholder="Folder Name"]');
    await input.setValue('campaign-assets');
    await flushPromises();

    await wrapper.find('button').trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/assets', {
      type: 'folder',
      folder_name: 'campaign-assets',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('assets.refresh');
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Folder created',
    });
  });
});
