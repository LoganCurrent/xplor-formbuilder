import { shallowMount } from '@vue/test-utils';
import MergeTags from '@/components/Settings/MergeTags.vue';
import MergeTagsForm from '@/components/Settings/MergeTagsForm.vue';
import MergeTagList from '@/components/Settings/MergeTagList.vue';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('MergeTags.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosPost({
      'accounts/merge-tags': { message: 'Saved without value' },
      'accounts/merge-tags/sync': { message: 'Synced' },
    });
    setupIntegrationsAuthAxiosPut({
      'accounts/merge-tags/1': { message: 'Updated successfully' },
    });
    setupIntegrationsAuthAxiosDelete({
      'accounts/merge-tags/1': { message: 'Deleted' },
    });

    mocksOpts = createDefaultMocks();
    mocksOpts.mocks.$store.dispatch.mockResolvedValue();
    wrapper = shallowMount(MergeTags, {
      ...mocksOpts,
      props: {
        currentAccount: {
          merge_tags: [
            {
              id: 1,
              identifier: 'tag1',
              label: 'Tag 1',
              value: 'Value 1',
              franchise: false,
            },
            {
              id: 2,
              identifier: 'tag2',
              label: 'Tag 2',
              value: 'Value 2',
              franchise: true,
            },
          ],
          franchise: true,
          family: false,
        },
      },
      global: {
        ...mocksOpts.global,
        stubs: {
          // Global BbCard is shallow-stubbed without a slot; content must render for tests.
          BbCard: { template: '<div><slot /></div>' },
          MergeTagsForm,
          MergeTagList,
        },
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  test('renders tabs correctly', () => {
    // ApolloTabs is stubbed in shallow mount, so id="merge-tags-tabs" is not on the DOM.
    expect(wrapper.find('.merge-tags-tabs-wrapper').exists()).toBe(true);
  });

  test('filters merge tags for account tab', () => {
    wrapper.setData({ tab: 'account' });
    expect(wrapper.vm.filteredMergeTags).toEqual([
      {
        id: 1,
        identifier: 'tag1',
        label: 'Tag 1',
        value: 'Value 1',
        franchise: false,
      },
    ]);
  });

  test('filters merge tags for franchise tab', () => {
    wrapper.setData({ tab: 'franchise' });
    expect(wrapper.vm.filteredMergeTags).toEqual([
      {
        id: 2,
        identifier: 'tag2',
        label: 'Tag 2',
        value: 'Value 2',
        franchise: true,
      },
    ]);
  });

  test('handles edit merge tag', () => {
    const mergeTag = {
      id: 1,
      identifier: 'tag1',
      label: 'Updated Tag',
      value: 'Updated Value',
    };
    wrapper.vm.handleEditMergeTag(mergeTag);

    expect(wrapper.vm.editedTags).toEqual([mergeTag]);
  });

  test('saves all changes', async () => {
    wrapper.setData({
      editedTags: [
        {
          id: 1,
          identifier: 'tag1',
          label: 'Updated Tag',
          value: 'Updated Value',
        },
      ],
    });
    const updateMergeTagSpy = jest
      .spyOn(wrapper.vm, 'updateMergeTag')
      .mockResolvedValue();

    await wrapper.vm.saveAllChanges();

    expect(updateMergeTagSpy).toHaveBeenCalledTimes(1);
    expect(wrapper.vm.editedTags).toEqual([]);
  });

  test('saves merge tag without value', async () => {
    mocksOpts.mocks.$store.dispatch.mockResolvedValue();
    const data = {
      identifier: 'empty_value',
      label: 'Empty Value',
      value: null,
      type: 'url',
    };

    await wrapper.vm.newMergeTag(data);
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/merge-tags', {
      identifier: 'empty_value',
      label: 'Empty Value',
      value: null,
      franchise: false,
    });

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Saved without value' },
    });
    expect(data.identifier).toBeNull();
    expect(data.label).toBeNull();
    expect(data.value).toBeNull();
  });

  it('should show error if label is missing', async () => {
    const data = { value: 'example.com', label: '', type: 'url' };
    wrapper.vm.newMergeTag(data);
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: 'Please provide a label.',
    });
    expect(authAxios.post).not.toHaveBeenCalled();
  });

  it('should show error if identifier is invalid', async () => {
    const data = {
      value: 'example.com',
      label: 'My Label',
      identifier: 'bad@id',
      type: 'url',
    };
    wrapper.vm.newMergeTag(data);
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: 'Only alphanumeric characters, "-" and "_" are allowed.',
    });
  });

  it('should show error on API failure', async () => {
    const data = {
      value: 'example.com',
      label: 'Label',
      identifier: 'label',
      type: 'url',
    };
    jest
      .mocked(authAxios.post)
      .mockRejectedValueOnce({ message: 'Something went wrong' });

    await wrapper.vm.newMergeTag(data);
    await flushPromises();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: { message: 'Something went wrong' },
    });
    expect(wrapper.vm.loading).toBe(false);
  });

  test('opens new merge tag dialog', () => {
    const form = wrapper.findComponent(MergeTagsForm);
    expect(form.exists()).toBe(true);
    const openModalSpy = jest.spyOn(form.vm, 'openModal');

    wrapper.vm.openNewMergeTagDialog();

    expect(openModalSpy).toHaveBeenCalled();
  });

  test('shows sync modal when saving HQ merge tags', async () => {
    // Set up franchise tab and edited tags
    wrapper.setData({
      tab: 'franchise',
      editedTags: [
        {
          id: 2,
          identifier: 'tag2',
          label: 'Updated HQ Tag',
          value: 'Updated Value',
          franchise: true,
        },
      ],
    });

    // Call saveAllChanges
    await wrapper.vm.saveAllChanges();

    // Verify sync modal is shown
    expect(wrapper.vm.syncModalVisible).toBe(true);
    expect(wrapper.vm.currentEditingTag).toBe(null);
  });

  test('handles saving multiple tags with sync choice', async () => {
    // Setup multiple edited tags
    const editedTags = [
      {
        id: 2,
        identifier: 'tag2',
        label: 'Tag 2',
        value: 'Updated Value 2',
        franchise: true,
      },
      {
        id: 3,
        identifier: 'tag3',
        label: 'Tag 3',
        value: 'Updated Value 3',
        franchise: true,
      },
    ];

    wrapper.setData({
      tab: 'franchise',
      editedTags: [...editedTags],
      syncModalVisible: true,
      currentEditingTag: null,
    });

    // Mock the updateMergeTag method to return resolved promises
    const updateMergeTagSpy = jest
      .spyOn(wrapper.vm, 'updateMergeTag')
      .mockResolvedValue();

    // Simulate sync modal save with syncToChildAccounts = true
    await wrapper.vm.handleSyncModalSave({
      mergeTag: null,
      syncToChildAccounts: true,
    });

    // Verify each tag was updated with syncWithChildAccounts = true
    expect(updateMergeTagSpy).toHaveBeenCalledTimes(editedTags.length);
    editedTags.forEach((tag) => {
      expect(updateMergeTagSpy).toHaveBeenCalledWith(tag, true);
    });

    // Verify modal is closed
    expect(wrapper.vm.syncModalVisible).toBe(false);
    expect(wrapper.vm.currentEditingTag).toBe(null);

    // Wait for Promise.all to complete by flushing all pending promises
    await Promise.resolve();

    // Now verify editedTags are cleared
    expect(wrapper.vm.editedTags).toEqual([]);
  });

  describe('Original Merge Tags Tracking', () => {
    test('calls storeOriginalMergeTags on mount', () => {
      const storeOriginalSpy = jest.spyOn(
        MergeTags.methods,
        'storeOriginalMergeTags'
      );

      const mocksOpts = createDefaultMocks();
      const mountedWrapper = shallowMount(MergeTags, {
        ...mocksOpts,
        props: {
          currentAccount: {
            merge_tags: [
              {
                id: 1,
                identifier: 'tag1',
                label: 'Tag 1',
                value: 'Value 1',
                franchise: false,
              },
            ],
            franchise: false,
            family: false,
          },
        },
        global: {
          ...mocksOpts.global,
          stubs: {
            BbCard: { template: '<div><slot /></div>' },
            MergeTagsForm,
            MergeTagList,
          },
        },
      });

      expect(storeOriginalSpy).toHaveBeenCalled();

      storeOriginalSpy.mockRestore();
      mountedWrapper.unmount();
    });
  });

  describe('Updated Merge Tag Payload', () => {
    test('updateMergeTag sends only changed fields for existing merge tags', async () => {
      wrapper.vm.originalMergeTags = {
        tag1: {
          identifier: 'tag1',
          label: 'Original Label',
          value: 'Original Value',
        },
      };

      const mergeTag = {
        id: 1,
        identifier: 'tag1',
        label: 'Updated Label',
        value: 'Original Value',
        franchise: false,
      };

      await wrapper.vm.updateMergeTag(mergeTag);

      expect(authAxios.put).toHaveBeenCalledWith('accounts/merge-tags/1', {
        identifier: 'tag1',
        label: 'Updated Label',
      });
    });
  });

  describe('delete and sync merge tags', () => {
    test('deleteMergeTag calls authAxios.delete with child account flag', async () => {
      await wrapper.vm.deleteMergeTag({ id: 1 }, true);
      await flushPromises();

      expect(authAxios.delete).toHaveBeenCalledWith('accounts/merge-tags/1', {
        data: { delete_in_associated_child_accounts: true },
      });
    });

    test('applySyncMergeTags calls authAxios.post', async () => {
      await wrapper.vm.applySyncMergeTags();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/merge-tags/sync');
    });
  });
});
