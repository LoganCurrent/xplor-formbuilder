import { mount } from '@vue/test-utils';
import AssetBrowser from '@/components/Account/Assets/AssetBrowser.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

const mediaAssets = {
  folders: ['Archive'],
  current_files: [
    {
      uuid: 'img-uuid-1',
      name: 'hero.jpg',
      url: 'hero.jpg',
      created_at: '2024-01-01',
      selected: false,
    },
  ],
};

describe('Account/Assets/AssetBrowser.vue', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/assets': (_url, config) => {
        if (config?.params?.type === 'media') {
          return mediaAssets;
        }
        return { images: [], folders: [] };
      },
    });
    jest.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.restoreAllMocks();
  });

  it('deletes selected images via authAxios when Delete is clicked', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/assets/delete': { message: 'Images deleted' },
    });

    const mocksOpts = createDefaultMocks();
    const wrapper = mount(AssetBrowser, {
      ...mocksOpts,
      stubs: ['NewFolderModal'],
    });

    await flushPromises();
    wrapper.vm.current_files[0].selected = true;
    await flushPromises();

    await wrapper
      .findAll('button')
      .filter((btn) => btn.text() === 'Delete')
      .at(0)
      .trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/assets/delete', {
      type: 'image',
      images: ['img-uuid-1'],
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Images deleted',
    });
  });

  it('moves selected images via authAxios when a folder is chosen', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/assets/move': { message: 'Images moved' },
    });

    const mocksOpts = createDefaultMocks();
    const wrapper = mount(AssetBrowser, {
      ...mocksOpts,
      stubs: ['NewFolderModal'],
    });

    await flushPromises();
    wrapper.vm.current_files[0].selected = true;
    await wrapper.setData({ moving_dropdown: true });
    await flushPromises();

    await wrapper.find('.dropdown-item').trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/assets/move', {
      images: ['img-uuid-1'],
      target: 'Archive',
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Images moved',
    });
  });
});
