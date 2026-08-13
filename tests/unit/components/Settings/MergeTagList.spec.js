import { mount } from '@vue/test-utils';
import MergeTagList from '@/components/Settings/MergeTagList.vue';
import Vuex from 'vuex';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/api');
describe('MergeTagList.vue', () => {
  let wrapper;
  let store;

  const mockMergeTags = [
    { id: 1, identifier: 'tag1', label: 'Tag 1', value: 'Value 1' },
    { id: 2, identifier: 'tag2', label: 'Tag 2', value: 'Value 2' },
    { id: 3, identifier: 'signature', label: 'Tag 3', value: 'Value 3' },
    { id: 4, identifier: 'business_name', label: 'Tag 4', value: 'Value 4' },
    {
      id: 5,
      identifier: 'friendly_sms_name',
      label: 'Tag 5',
      value: 'Value 5',
    },
    { id: 6, identifier: 'phone', label: 'Tag 6', value: 'Value 6' },
    { id: 7, identifier: 'facebook_url', label: 'Tag 7', value: 'Value 7' },
    { id: 8, identifier: 'instagram_url', label: 'Tag 8', value: 'Value 8' },
    { id: 9, identifier: 'youtube_url', label: 'Tag 9', value: 'Value 9' },
  ];

  const createWrapper = (isHQ = true, tab = 'account') => {
    store = new Vuex.Store({
      state: {
        user: {
          current_account: {
            franchise: isHQ,
          },
        },
      },
    });

    return mount(MergeTagList, {
      store,
      propsData: {
        mergeTags: mockMergeTags,
        shouldShowContent: true,
        tab,
      },
      ...createDefaultMocks({}, { $store: store }),
      stubs: {
        'confirm-delete-merge-tag-modal': true,
      },
    });
  };

  beforeEach(() => {
    wrapper = createWrapper();
  });

  afterEach(() => {
    wrapper.unmount();
    jest.clearAllMocks();
  });

  const findMergeTagLabel = (identifier) => {
    return wrapper.find(`[data-testid="merge-tag-label-${identifier}"]`);
  };

  const findMergeTagPencil = (identifier) => {
    return wrapper.find(`[data-testid="merge-tag-pencil-${identifier}"]`);
  };

  it('renders a form with merge tags', () => {
    const formItems = wrapper.findAll('#merge-tag-form-item');
    expect(formItems.length).toBe(mockMergeTags.length);
  });

  it('emits "edit-merge-tag" when calling trackEdit directly', async () => {
    const updatedMergeTag = {
      id: 1,
      identifier: 'tag1',
      label: 'Tag 1',
      value: 'Updated Value 1',
    };

    await wrapper.vm.trackEdit(updatedMergeTag);

    expect(wrapper.emitted('edit-merge-tag')).toBeTruthy();
    expect(wrapper.emitted('edit-merge-tag')[0][0]).toEqual(updatedMergeTag);
  });

  it('should not display the delete icon for excluded merge tags', () => {
    const excludedDeleteIconTags = [
      'signature',
      'business_name',
      'friendly_sms_name',
      'phone',
      'facebook_url',
      'instagram_url',
      'youtube_url',
    ];

    excludedDeleteIconTags.forEach((tag) => {
      const deleteButton = wrapper.find(`#merge-tags-delete-button-${tag}`);
      expect(deleteButton.exists()).toBe(false);
    });

    const nonExcludedDeleteIconTags = ['tag1', 'tag2'];
    nonExcludedDeleteIconTags.forEach((tag) => {
      const deleteButton = wrapper.find(`#merge-tags-delete-button-${tag}`);
      expect(deleteButton.exists()).toBe(true);
    });
  });

  it('shows edit pencil icon on hover for non-default tags', async () => {
    wrapper = createWrapper(true, 'account');
    await wrapper.setData({ hoveredTag: 'tag1' });

    const pencilIcon = findMergeTagPencil('tag1');
    expect(pencilIcon.exists()).toBe(true);

    await wrapper.setData({ hoveredTag: 'signature' });
    const defaultPencilIcon = findMergeTagPencil('signature');
    expect(defaultPencilIcon.exists()).toBe(false);
  });

  it('shows edit pencil only for account merge tags when user is not HQ', async () => {
    wrapper = createWrapper(false, 'account');
    await wrapper.setData({ hoveredTag: 'tag1' });
    expect(findMergeTagPencil('tag1').exists()).toBe(true);

    wrapper = createWrapper(false, 'franchise');
    await wrapper.setData({ hoveredTag: 'tag1' });
    expect(findMergeTagPencil('tag1').exists()).toBe(false);
  });

  it('shows edit pencil for both account and franchise tabs when user is HQ', async () => {
    wrapper = createWrapper(true, 'account');
    await wrapper.setData({ hoveredTag: 'tag1' });
    expect(findMergeTagPencil('tag1').exists()).toBe(true);

    wrapper = createWrapper(true, 'franchise');
    await wrapper.setData({ hoveredTag: 'tag1' });
    expect(findMergeTagPencil('tag1').exists()).toBe(true);
  });

  it('makes label editable when clicking pencil icon', async () => {
    wrapper = createWrapper(true, 'account');
    await wrapper.setData({ hoveredTag: 'tag1' });
    const pencilIcon = findMergeTagPencil('tag1');
    expect(pencilIcon.exists()).toBe(true);

    await pencilIcon.trigger('click');
    await nextTick();

    const labelElement = findMergeTagLabel('tag1');
    expect(labelElement.attributes('contenteditable')).toBe('true');
    expect(wrapper.vm.editingTag).toBe('tag1');
  });

  it('successfully saves edited label', async () => {
    const newLabel = 'Updated Label';

    await wrapper.vm.startEditing(mockMergeTags[0]);
    await nextTick();

    const labelElement = findMergeTagLabel('tag1');
    labelElement.element.textContent = newLabel;

    await wrapper.vm.handleLabelBlur(mockMergeTags[0]);
    await nextTick();

    expect(wrapper.emitted('edit-merge-tag')).toBeTruthy();

    const emittedEvent = wrapper.emitted('edit-merge-tag')[0][0];
    expect(emittedEvent).toMatchObject({
      id: 1,
      identifier: 'tag1',
      label: newLabel,
      value: 'Value 1',
    });
  });

  it('reverts input value when Escape key is pressed', async () => {
    wrapper = createWrapper(true, 'account');
    const originalValue = 'Original Value';
    const newValue = 'New Value';
    const mockTag = { ...mockMergeTags[0], value: originalValue };

    wrapper.vm.originalValues = {
      tag1: originalValue,
    };

    mockTag.value = newValue;

    await wrapper.vm.handleInputEsc(mockTag);
    await nextTick();

    expect(mockTag.value).toBe(originalValue);
    expect(wrapper.vm.originalValues['tag1']).toBeUndefined();
  });

  it('uses Apollo badge with inactive class for default merge tags', () => {
    const defaultTags = [
      'signature',
      'business_name',
      'friendly_sms_name',
      'phone',
      'facebook_url',
      'instagram_url',
      'youtube_url',
    ];

    // Check each default tag for Apollo badge
    defaultTags.forEach((tagIdentifier) => {
      const formItem = findWrapperMatching(
        wrapper.findAll('#merge-tag-form-item'),
        (item) =>
          item
            .text()
            .includes(
              mockMergeTags.find((tag) => tag.identifier === tagIdentifier)
                .label
            )
      );

      // Find the badge element
      const badge = formItem.find('.xpl-badge');

      expect(badge.exists()).toBe(true);
      expect(badge.classes()).toContain('xpl-badge--inactive');
      expect(badge.text()).toBe('Default');
    });
  });
});
