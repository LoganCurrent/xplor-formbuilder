import DropdownButton from '@/components/Dashboard/SegmentGroups/DropdownButton';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import { mount } from '@vue/test-utils';

describe('DropdownButton.vue', () => {
  let options;
  let wrapper;

  const setupWrapper = (
    _options = [
      { label: 'Edit', value: 'edit' },
      { label: 'Delete', value: 'delete' },
    ]
  ) => {
    options = _options;

    wrapper = mount(DropdownButton, {
      propsData: {
        options,
      },
    });
  };

  it('renders dropdown button with options', () => {
    setupWrapper();
    expect(wrapper.find('[data-testid="ellipsis-dropdown"]').exists()).toBe(
      true
    );
    expect(wrapper.findComponent(ApolloIcon).props('icon')).toBe(
      'dots-vertical'
    );
  });

  it('toggles dropdown menu when button is clicked', async () => {
    setupWrapper();
    // Initially dropdown should be closed
    expect(wrapper.vm.optionsDropdown).toBe(false);
    expect(wrapper.find('.dropdown-menu.show').exists()).toBe(false);

    // Click the dropdown button
    await wrapper.find('[data-testid="ellipsis-dropdown"]').trigger('click');
    expect(wrapper.vm.optionsDropdown).toBe(true);
    expect(wrapper.find('.dropdown-menu.show').exists()).toBe(true);

    // Click again to close
    await wrapper.find('[data-testid="ellipsis-dropdown"]').trigger('click');
    expect(wrapper.vm.optionsDropdown).toBe(false);
    expect(wrapper.find('.dropdown-menu.show').exists()).toBe(false);
  });

  it('renders dropdown items', () => {
    setupWrapper();
    // Open dropdown
    wrapper.setData({ optionsDropdown: true });

    const items = wrapper.findAll('.dropdown-item');
    expect(items.length).toBe(2);
    expect(items.at(0).text()).toBe('Edit');
    expect(items.at(1).text()).toBe('Delete');
  });

  it('emits select event with the correct parameters when dropdown item is clicked', async () => {
    setupWrapper();
    // Open dropdown
    wrapper.setData({ optionsDropdown: true });

    // Click the first option
    await wrapper.findAll('.dropdown-item').at(0).trigger('click');

    // Check emitted events
    expect(wrapper.emitted().select).toBeTruthy();
    expect(wrapper.emitted().select[0]).toEqual([options[0]]);

    // Dropdown should be closed after selection
    expect(wrapper.vm.optionsDropdown).toBe(false);
  });

  it('closes dropdown when away method is called', () => {
    // Open dropdown
    wrapper.setData({ optionsDropdown: true });
    expect(wrapper.vm.optionsDropdown).toBe(true);

    // Call away method
    wrapper.vm.away();
    expect(wrapper.vm.optionsDropdown).toBe(false);
  });

  it('toggleDropdown method toggles the dropdown state', () => {
    setupWrapper();
    // Initially closed
    expect(wrapper.vm.optionsDropdown).toBe(false);

    // Toggle to open
    wrapper.vm.toggleDropdown();
    expect(wrapper.vm.optionsDropdown).toBe(true);

    // Toggle to close
    wrapper.vm.toggleDropdown();
    expect(wrapper.vm.optionsDropdown).toBe(false);
  });

  it('shows loader on option when we set loading', () => {
    setupWrapper([
      { label: 'Edit', value: 'edit', loading: true },
      { label: 'Delete', value: 'delete' },
    ]);

    expect(wrapper.findAll('.xpl-skeleton').length).toBe(1);
    expect(wrapper.findAll('a[disabled]').length).toBe(0);
  });

  it('shows disabled on option when we set disabled', () => {
    setupWrapper([
      { label: 'Edit', value: 'edit' },
      { label: 'Delete', value: 'delete', disabled: true },
    ]);

    expect(wrapper.findAll('.xpl-skeleton').length).toBe(0);
    expect(wrapper.findAll('a[disabled]').length).toBe(1);
  });
});
