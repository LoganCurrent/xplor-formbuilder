import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import ApolloInfiniteSelect from '@/components/lib/ApolloInfiniteSelect.vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloDropdownOption from '@/components/lib/ApolloDropdownOption.vue';

const mockApolloInput = {
  template: `
    <input
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      data-testid="apollo-input-stub"
      @input="$emit('input', $event.target.value)"
      @focus="$emit('focus', $event)"
      @keydown="$emit('keydown', $event)"
    />
  `,
  props: ['modelValue', 'placeholder', 'disabled', 'readonly'],
};

describe('ApolloInfiniteSelect.vue', () => {
  const defaultProps = {
    options: [
      { id: 1, name: 'Option 1', price: 10 },
      { id: 2, name: 'Option 2', price: 20 },
      { id: 3, name: 'Option 3', price: 30 },
    ],
    valueKey: 'id',
    labelKey: 'name',
    placeholder: 'Select an option',
  };

  const createWrapper = (props = {}, options = {}) => {
    const stubs = {
      ApolloDropdown,
      ApolloDropdownOption,
      ApolloInput: mockApolloInput,
      'xpl-icon': true,
    };
    return mount(ApolloInfiniteSelect, {
      propsData: {
        ...defaultProps,
        ...props,
      },
      stubs, // Vue 2
      global: { stubs }, // Vue 3
      ...options,
    });
  };

  it('renders with label and placeholder', () => {
    const wrapper = createWrapper({
      label: 'Test Label',
      placeholder: 'Test Placeholder',
    });

    expect(wrapper.find('.xpl-input-label').text()).toBe('Test Label');
    const input = wrapper.find('input');
    expect(input.exists()).toBe(true);
    const placeholder = input.attributes('placeholder');
    expect(placeholder).toBe('Test Placeholder');
  });

  it('displays selected value when closed', () => {
    const wrapper = createWrapper({
      modelValue: { id: 1, name: 'Option 1', price: 10 },
    });

    const input = wrapper.find('input');
    expect(input.exists()).toBe(true);
    expect(input.element.value).toBe('Option 1');
  });

  it('opens dropdown when clicking wrapper', async () => {
    const wrapper = createWrapper();

    expect(wrapper.vm.isOpen).toBe(false);

    await wrapper.find('.select-input-wrapper').trigger('click');

    expect(wrapper.vm.isOpen).toBe(true);
  });

  it('closes dropdown when clicking wrapper again', async () => {
    const wrapper = createWrapper();

    await wrapper.find('.select-input-wrapper').trigger('click');
    expect(wrapper.vm.isOpen).toBe(true);

    await wrapper.find('.select-input-wrapper').trigger('click');
    expect(wrapper.vm.isOpen).toBe(false);
  });

  it('closes dropdown when clicking input while open', async () => {
    const wrapper = createWrapper();

    await wrapper.find('.select-input-wrapper').trigger('click');
    expect(wrapper.vm.isOpen).toBe(true);

    await wrapper.find('.input-click-handler').trigger('click');
    await nextTick();
    expect(wrapper.vm.isOpen).toBe(false);
  });

  it('emits input event when item is selected', async () => {
    const wrapper = createWrapper();

    wrapper.setData({ isOpen: true });
    await nextTick();
    // Select an item
    wrapper.vm.selectItem({ id: 2, name: 'Option 2', price: 20 });

    expect(wrapper.emitted('input')).toBeTruthy();
    expect(wrapper.emitted('input')[0][0]).toEqual({
      id: 2,
      name: 'Option 2',
      price: 20,
    });
  });

  it('emits change event when item is selected', async () => {
    const wrapper = createWrapper();

    wrapper.setData({ isOpen: true });
    await nextTick();
    wrapper.vm.selectItem({ id: 2, name: 'Option 2', price: 20 });

    expect(wrapper.emitted('change')).toBeTruthy();
    expect(wrapper.emitted('change')[0][0]).toEqual({
      id: 2,
      name: 'Option 2',
      price: 20,
    });
  });

  it('closes dropdown after selecting an item', async () => {
    const wrapper = createWrapper();

    wrapper.setData({ isOpen: true });
    await nextTick();

    wrapper.vm.selectItem({ id: 1, name: 'Option 1', price: 10 });
    await nextTick();

    expect(wrapper.vm.isOpen).toBe(false);
  });

  it('calls remoteMethod when typing in search', async () => {
    const remoteMethod = jest.fn();
    const wrapper = createWrapper({
      remoteMethod,
    });

    wrapper.setData({ isOpen: true });
    await nextTick();
    // Simulate typing
    wrapper.vm.handleInput('test query');

    // Wait for debounce
    await new Promise((resolve) => setTimeout(resolve, 350));

    expect(remoteMethod).toHaveBeenCalledWith('test query');
  });

  it('debounces remote search calls', async () => {
    const remoteMethod = jest.fn();
    const wrapper = createWrapper({
      remoteMethod,
    });

    wrapper.setData({ isOpen: true });
    await nextTick();
    wrapper.vm.handleInput('t');
    wrapper.vm.handleInput('te');
    wrapper.vm.handleInput('tes');
    wrapper.vm.handleInput('test');

    // Should only call once after debounce
    await new Promise((resolve) => setTimeout(resolve, 350));

    expect(remoteMethod).toHaveBeenCalledTimes(1);
    expect(remoteMethod).toHaveBeenCalledWith('test');
  });

  it('emits visible-change event when opening', async () => {
    const wrapper = createWrapper();

    wrapper.vm.openDropdown();
    await nextTick();
    expect(wrapper.emitted('visible-change')).toBeTruthy();
    expect(wrapper.emitted('visible-change')[0][0]).toBe(true);
  });

  it('emits visible-change event when closing', async () => {
    const wrapper = createWrapper();

    wrapper.setData({ isOpen: true });
    wrapper.vm.closeDropdown();
    await nextTick();
    expect(wrapper.emitted('visible-change')).toBeTruthy();
    const events = wrapper.emitted('visible-change');
    const lastEvent = events[events.length - 1];
    expect(lastEvent[0]).toBe(false);
  });

  it('emits scroll-to-bottom event when scrolling near bottom', () => {
    const wrapper = createWrapper();

    const mockEvent = {
      target: {
        scrollTop: 200,
        scrollHeight: 300,
        clientHeight: 100,
      },
    };

    wrapper.vm.handleScroll(mockEvent);

    expect(wrapper.emitted('scroll-to-bottom')).toBeTruthy();
  });

  it('does not emit scroll-to-bottom when not near bottom', () => {
    const wrapper = createWrapper();

    const mockEvent = {
      target: {
        scrollTop: 50,
        scrollHeight: 300,
        clientHeight: 100,
      },
    };

    wrapper.vm.handleScroll(mockEvent);

    expect(wrapper.emitted('scroll-to-bottom')).toBeFalsy();
  });

  it('shows loading option when loading', async () => {
    const wrapper = createWrapper({
      loading: true,
      showLoadingOption: true,
    });

    wrapper.setData({ isOpen: true });
    await nextTick();
    expect(wrapper.find('.loading-option').exists()).toBe(true);
  });

  it('shows empty message when no results and search query exists', async () => {
    const wrapper = createWrapper({
      options: [],
    });

    wrapper.setData({ isOpen: true, searchQuery: 'test' });
    await nextTick();
    expect(wrapper.find('.empty-option').exists()).toBe(true);
    expect(wrapper.find('.empty-option').text()).toContain('No results found');
  });

  it('is disabled when disabled prop is true', () => {
    const wrapper = createWrapper({
      disabled: true,
    });

    expect(wrapper.find('.is-disabled').exists()).toBe(true);
    const input = wrapper.find('input');
    expect(input.exists()).toBe(true);
    expect(input.attributes('disabled')).toBeDefined();
  });

  it('handles keyboard escape to close', async () => {
    const wrapper = createWrapper();

    wrapper.setData({ isOpen: true });
    await nextTick();

    wrapper.vm.handleKeydown({ key: 'Escape' });
    await nextTick();

    expect(wrapper.vm.isOpen).toBe(false);
  });

  it('handles keyboard enter to select first item', async () => {
    const wrapper = createWrapper();

    wrapper.setData({ isOpen: true });
    await nextTick();
    const preventDefault = jest.fn();
    wrapper.vm.handleKeydown({ key: 'Enter', preventDefault });

    expect(preventDefault).toHaveBeenCalled();
    expect(wrapper.emitted('input')).toBeTruthy();
  });

  it('prevents reopening when preventReopen flag is set', async () => {
    const wrapper = createWrapper();

    wrapper.setData({ preventReopen: true });
    wrapper.vm.openDropdown();
    await nextTick();
    expect(wrapper.vm.isOpen).toBe(false);
  });

  it('clears search query when closing', async () => {
    const wrapper = createWrapper();

    wrapper.setData({ isOpen: true, searchQuery: 'test' });
    await nextTick();

    wrapper.vm.closeDropdown();
    await nextTick();

    expect(wrapper.vm.searchQuery).toBe('');
  });

  it('notifies parent when clearing search', async () => {
    const remoteMethod = jest.fn();
    const wrapper = createWrapper({ remoteMethod });

    wrapper.setData({ isOpen: true, searchQuery: 'test' });
    await nextTick();

    wrapper.vm.closeDropdown();
    await nextTick();

    expect(remoteMethod).toHaveBeenCalledWith('');
  });
});
