import { shallowMount } from '@vue/test-utils';
import MergeTagSelector from '@/components/lib/MergeTagSelector.vue';
import { createDefaultMocks } from 'tests/test-helpers';

const defaultMergeTags = [
  {
    label: 'Valid Tag',
    identifier: 'valid_tag',
    franchise: 1,
    value: 'test@example.com',
  },
  {
    label: 'Invalid Tag',
    identifier: 'invalid_tag',
    franchise: 1,
    value: 'invalid-email',
  },
  { label: 'Empty Tag', identifier: 'empty_tag', franchise: 1, value: '' },
];

const createWrapper = (props = {}) => {
  return shallowMount(MergeTagSelector, {
    propsData: { mergeTags: [], ...props },
    ...createDefaultMocks(
      {
        state: { user: { current_account: { merge_tags: defaultMergeTags } } },
        getters: { featureFlags: { enableMergeTagsInFormsAndWaivers: false } },
      },
      { $message: jest.fn() }
    ),
  });
};

describe('MergeTagSelector', () => {
  let wrapper;
  let mockError;

  beforeEach(() => {
    wrapper = createWrapper();
    mockError = wrapper.vm.$message;
    mockError.mockClear();
  });

  describe('Email Validation', () => {
    it('validates email formats correctly', () => {
      expect(wrapper.vm.isValidEmail('test@example.com')).toBe(true);
      expect(wrapper.vm.isValidEmail('invalid-email')).toBe(false);
      expect(wrapper.vm.isValidEmail('')).toBe(false);
    });

    it('allows empty content without validation', () => {
      wrapper.vm.selectMergeTag({
        label: 'Empty',
        value: 'empty',
        content: '',
      });
      expect(mockError).not.toHaveBeenCalled();
      expect(wrapper.vm.localMergeTags).toContain('empty');
    });

    it('blocks invalid email formats', () => {
      wrapper.vm.selectMergeTag({
        label: 'Bad',
        value: 'bad',
        content: 'bad-email',
      });
      expect(mockError).toHaveBeenCalledWith({
        type: 'error',
        message: 'Invalid email(s) in merge tag "Bad": bad-email',
      });
      expect(wrapper.vm.localMergeTags).toHaveLength(0);
    });

    it('allows valid single email', () => {
      wrapper.vm.selectMergeTag({
        label: 'Good',
        value: 'good',
        content: 'test@example.com',
      });
      expect(mockError).not.toHaveBeenCalled();
      expect(wrapper.vm.localMergeTags).toContain('good');
    });

    it('allows multiple valid emails', () => {
      wrapper.vm.selectMergeTag({
        label: 'Multi',
        value: 'multi',
        content: 'a@test.com, b@test.com',
      });
      expect(mockError).not.toHaveBeenCalled();
      expect(wrapper.vm.localMergeTags).toContain('multi');
    });
  });

  describe('Selection Logic', () => {
    const validTag = {
      label: 'Test',
      value: 'test',
      content: 'test@example.com',
    };

    it('adds and removes tags on selection', () => {
      wrapper.vm.selectMergeTag(validTag);
      expect(wrapper.vm.localMergeTags).toContain('test');

      wrapper.vm.selectMergeTag(validTag);
      expect(wrapper.vm.localMergeTags).not.toContain('test');
    });

    it('emits changes when selection changes', () => {
      wrapper.vm.selectMergeTag(validTag);
      expect(wrapper.emitted('merge-tags-change')).toBeTruthy();
      expect(wrapper.emitted('merge-tags-change')[0][0]).toContain('test');
    });

    it('clears all selected tags', () => {
      wrapper.setData({ localMergeTags: ['tag1', 'tag2'] });
      wrapper.vm.clearMergeTags();
      expect(wrapper.vm.localMergeTags).toHaveLength(0);
      expect(wrapper.emitted('merge-tags-change')).toBeTruthy();
    });
  });

  describe('Computed Properties', () => {
    it('provides available merge tags with correct format', () => {
      const tags = wrapper.vm.availableMergeTags;
      expect(tags).toHaveLength(3);
      expect(tags[0]).toMatchObject({
        label: 'Valid Tag',
        value: 'valid_tag',
        content: 'test@example.com',
      });
    });

    it('checks if tag is selected correctly', () => {
      wrapper.setData({ localMergeTags: ['selected_tag'] });
      expect(wrapper.vm.isTagChecked('selected_tag')).toBe(true);
      expect(wrapper.vm.isTagChecked('unselected_tag')).toBe(false);
    });

    it('filters merge tags by franchise when currentAccount.franchise is true', () => {
      const wrapperWithFranchise = shallowMount(MergeTagSelector, {
        propsData: { mergeTags: [] },
        ...createDefaultMocks(
          {
            state: {
              user: {
                current_account: {
                  franchise: true,
                  merge_tags: [
                    {
                      label: 'Franchise Tag',
                      identifier: 'franchise_tag',
                      franchise: true,
                      value: 'franchise@example.com',
                    },
                    {
                      label: 'Non-Franchise Tag',
                      identifier: 'non_franchise_tag',
                      franchise: false,
                      value: 'non-franchise@example.com',
                    },
                  ],
                },
              },
            },
            getters: {
              featureFlags: { enableMergeTagsInFormsAndWaivers: false },
            },
          },
          { $message: jest.fn() }
        ),
      });

      const tags = wrapperWithFranchise.vm.availableMergeTags;
      expect(tags).toHaveLength(1);
      expect(tags[0].value).toBe('franchise_tag');
    });

    it('includes all merge tags when currentAccount.franchise is false', () => {
      const wrapperWithoutFranchise = shallowMount(MergeTagSelector, {
        propsData: { mergeTags: [] },
        ...createDefaultMocks(
          {
            state: {
              user: {
                current_account: {
                  franchise: false,
                  merge_tags: [
                    {
                      label: 'Franchise Tag',
                      identifier: 'franchise_tag',
                      franchise: true,
                      value: 'franchise@example.com',
                    },
                    {
                      label: 'Non-Franchise Tag',
                      identifier: 'non_franchise_tag',
                      franchise: false,
                      value: 'non-franchise@example.com',
                    },
                  ],
                },
              },
            },
            getters: {
              featureFlags: { enableMergeTagsInFormsAndWaivers: false },
            },
          },
          { $message: jest.fn() }
        ),
      });

      const tags = wrapperWithoutFranchise.vm.availableMergeTags;
      expect(tags).toHaveLength(2);
      expect(tags[0].value).toBe('franchise_tag');
      expect(tags[1].value).toBe('non_franchise_tag');
    });
  });
});
