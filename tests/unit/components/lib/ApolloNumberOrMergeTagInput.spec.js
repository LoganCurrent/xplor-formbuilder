import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloNumberOrMergeTagInput from '@/components/lib/ApolloNumberOrMergeTagInput.vue';

describe('ApolloNumberOrMergeTagInput.vue', () => {
  const mockMergeTags = [
    { identifier: 'firstname', label: 'First Name', value: 'John' },
    { identifier: 'lastname', label: 'Last Name', value: 'Doe' },
    { identifier: 'age', label: 'Age', value: '25' },
  ];

  describe('Basic Rendering', () => {
    it('renders with a numeric value and displays it correctly', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          label: 'Test Number Input',
          mergeTags: mockMergeTags,
        },
      });

      expect(wrapper.exists()).toBeTruthy();
      expect(wrapper.props('modelValue')).toBe('42');
    });

    it('renders with custom placeholder when provided', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '',
          placeholder: 'Custom placeholder',
          mergeTags: mockMergeTags,
        },
      });

      expect(wrapper.props('placeholder')).toBe('Custom placeholder');
    });

    it('displays label when provided', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          label: 'Test Label',
          mergeTags: mockMergeTags,
        },
      });

      const html = wrapper.html();
      expect(html).toContain('Test Label');
    });

    it('displays description when provided', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          description: 'This is a helpful description',
          mergeTags: mockMergeTags,
        },
      });

      const description = wrapper.find('.input-description');
      expect(description.exists()).toBe(true);
      expect(description.text()).toBe('This is a helpful description');
    });

    it('passes error prop to ApolloInput', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          error: 'This field is required',
          mergeTags: mockMergeTags,
        },
      });

      expect(wrapper.props('error')).toBe('This field is required');
    });
  });

  describe('Merge Tag Display', () => {
    it('displays selected merge tag information when merge tag is selected', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: 'firstname',
          label: 'Test Merge Tag Input',
          mergeTags: mockMergeTags,
        },
      });

      const selectedTag = wrapper.find('.selected-tag');
      expect(selectedTag.exists()).toBe(true);
      expect(selectedTag.text()).toContain('Using merge tag:');
      expect(selectedTag.text()).toContain('[%firstname%]');
    });

    it('displays merge tag identifier in input when merge tag is selected', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: 'firstname',
          mergeTags: mockMergeTags,
          type: 'string',
        },
      });

      const apolloInput = wrapper.findComponent(ApolloInput);
      expect(apolloInput.props('modelValue')).toBe('firstname');
    });
  });

  describe('Dropdown Rendering', () => {
    it('renders dropdown when showDropdown is true and input is enabled without exclusive selected tag', async () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '',
          mergeTags: mockMergeTags,
        },
      });

      wrapper.vm.showDropdown = true;
      await nextTick();

      const dropdown = wrapper.findComponent(ApolloDropdown);
      expect(dropdown.exists()).toBe(true);
    });
  });

  describe('Input Events', () => {
    it('emits input and change events when valid number is entered', async () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '',
          mergeTags: mockMergeTags,
        },
      });

      const apolloInput = wrapper.findComponent(ApolloInput);
      await apolloInput.vm.$emit('update:modelValue', '42');
      await apolloInput.vm.$emit('input', '42');

      expect(wrapper.emitted('input')).toBeTruthy();
      expect(wrapper.emitted('input')[0]).toEqual(['42']);
      expect(wrapper.emitted('change')).toBeTruthy();
      expect(wrapper.emitted('change')[0]).toEqual(['42']);
    });

    it('emits events for zero value', async () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '',
          mergeTags: mockMergeTags,
        },
      });

      const apolloInput = wrapper.findComponent(ApolloInput);
      await apolloInput.vm.$emit('update:modelValue', '0');
      await apolloInput.vm.$emit('input', '0');

      expect(wrapper.emitted('input')).toBeTruthy();
      expect(wrapper.emitted('input')[0]).toEqual(['0']);
    });

    it('accepts empty string as valid input', async () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          mergeTags: mockMergeTags,
        },
      });

      const apolloInput = wrapper.findComponent(ApolloInput);
      await apolloInput.vm.$emit('update:modelValue', '');
      await apolloInput.vm.$emit('input', '');

      expect(wrapper.emitted('input')).toBeTruthy();
      expect(wrapper.emitted('input')[0]).toEqual(['']);
    });

    it('emits when negative number is entered', async () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '',
          mergeTags: mockMergeTags,
        },
      });

      const apolloInput = wrapper.findComponent(ApolloInput);
      await apolloInput.vm.$emit('update:modelValue', '-42');
      await apolloInput.vm.$emit('input', '-42');

      expect(wrapper.emitted('input')).toBeTruthy();
    });

    it('does not emit letters when type is number', async () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '',
          mergeTags: mockMergeTags,
        },
      });

      const apolloInput = wrapper.findComponent(ApolloInput);
      await apolloInput.vm.$emit('update:modelValue', 'a');
      await apolloInput.vm.$emit('input', 'a');

      expect(wrapper.emitted('input')).toBeFalsy();
      expect(wrapper.emitted('change')).toBeFalsy();
    });
  });

  describe('Disabled State', () => {
    it('passes disabled prop to ApolloInput', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          disabled: true,
          mergeTags: mockMergeTags,
        },
      });

      const apolloInput = wrapper.findComponent(ApolloInput);
      expect(apolloInput.vm.$attrs.disabled).toBe(true);
    });

    it('is not disabled by default', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          mergeTags: mockMergeTags,
        },
      });

      const apolloInput = wrapper.findComponent(ApolloInput);
      expect(apolloInput.vm.$attrs.disabled).toBeFalsy();
    });
  });

  describe('String Type Merge Tag Matching', () => {
    it('does not auto-match plain text to merge tag identifiers for string type', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: 'firstname',
          type: 'string',
          mergeTags: mockMergeTags,
        },
      });

      expect(wrapper.vm.selectedTag).toBeNull();

      const selectedTag = wrapper.find('.selected-tag');
      expect(selectedTag.exists()).toBe(false);
    });
  });

  describe('Clearable Button', () => {
    it('does not show clearable button when value is null', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: null,
          mergeTags: mockMergeTags,
        },
      });

      const clearButton = wrapper.findComponent(ApolloButton);
      expect(clearButton.exists()).toBe(false);
    });

    it('shows clearable button when there is a numeric value', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          mergeTags: mockMergeTags,
        },
      });

      const clearButton = wrapper.findComponent(ApolloButton);
      expect(clearButton.exists()).toBe(true);
    });

    it('shows clearable button when there is a string value', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: 'test value',
          type: 'string',
          mergeTags: mockMergeTags,
        },
      });

      const clearButton = wrapper.findComponent(ApolloButton);
      expect(clearButton.exists()).toBe(true);
    });

    it('shows clearable button when clearable is true and there is a merge tag selected (number type)', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: 'firstname',
          mergeTags: mockMergeTags,
        },
      });

      const clearButton = wrapper.findComponent(ApolloButton);
      expect(clearButton.exists()).toBe(true);
    });

    it('shows clearable button when clearable is true and there is a merge tag selected (string type)', () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '[%firstname%]',
          type: 'string',
          mergeTags: mockMergeTags,
        },
      });

      const clearButton = wrapper.findComponent(ApolloButton);
      expect(clearButton.exists()).toBe(true);
    });

    it('emits clear event when clearable button is clicked', async () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          mergeTags: mockMergeTags,
        },
      });

      const clearButton = wrapper.findComponent(ApolloButton);
      await clearButton.trigger('click');

      expect(wrapper.emitted('clear')).toBeTruthy();
    });

    it('hides clearable button when value changes from non-empty to empty', async () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '42',
          mergeTags: mockMergeTags,
        },
      });

      let clearButton = wrapper.findComponent(ApolloButton);
      expect(clearButton.exists()).toBe(true);

      await wrapper.setProps({ modelValue: '' });
      await nextTick();

      clearButton = wrapper.findComponent(ApolloButton);
      expect(clearButton.exists()).toBe(false);
    });

    it('shows clearable button when value changes from empty to non-empty', async () => {
      const wrapper = mount(ApolloNumberOrMergeTagInput, {
        props: {
          modelValue: '',
          mergeTags: mockMergeTags,
        },
      });

      let clearButton = wrapper.findComponent(ApolloButton);
      expect(clearButton.exists()).toBe(false);

      await wrapper.setProps({ modelValue: '42' });
      await nextTick();

      clearButton = wrapper.findComponent(ApolloButton);
      expect(clearButton.exists()).toBe(true);
    });
  });
});
