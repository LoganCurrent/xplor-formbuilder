import FilterSyncTable from '@/components/Campaigns/Campaign/FilterSyncTable.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import { mount } from '@vue/test-utils';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';

describe('FilterSyncTable.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    jest.spyOn(EventBus, '$emit');
    mocksOpts = createDefaultMocks();

    wrapper = mount(FilterSyncTable, {
      ...mocksOpts,
      data() {
        return { is_dropdown_open: false, type: '' };
      },
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
    EventBus.$emit.mockRestore?.();
    wrapper.unmount();
  });

  it('should render filter button', () => {
    expect(wrapper.find('.filter-button').exists()).toBe(true);
  });

  it('shows chevron-down on the filter button when the dropdown is closed', () => {
    const icon = wrapper.findComponent(ApolloIcon);
    expect(icon.props('icon')).toBe('chevron-down');
  });

  it('shows chevron-up on the filter button when the dropdown is open', async () => {
    await wrapper.find('.filter-button').trigger('click');
    const icon = wrapper.findComponent(ApolloIcon);
    expect(icon.props('icon')).toBe('chevron-up');
  });

  it('should open dropdown on filter button click', async () => {
    await wrapper.find('.filter-button').trigger('click');
    expect(wrapper.vm.is_dropdown_open).toBe(true);
    expect(wrapper.find('xpl-dropdown').exists()).toBe(true);
  });

  it('should close dropdown when hideDropdown is called', async () => {
    wrapper.vm.is_dropdown_open = true;
    wrapper.vm.hideDropdown();
    expect(wrapper.vm.is_dropdown_open).toBe(false);
  });

  it('should emit "synced" filter type and close dropdown', async () => {
    wrapper.vm.is_dropdown_open = true;
    await wrapper.vm.selectFilterType('synced');
    expect(wrapper.vm.type).toBe('synced');
    expect(wrapper.vm.is_dropdown_open).toBe(false);
    expect(EventBus.$emit).toHaveBeenCalledWith(
      'filter_type.changed',
      'synced'
    );
  });

  it('should emit "has-live" filter type and close dropdown', async () => {
    wrapper.vm.is_dropdown_open = true;
    await wrapper.vm.selectFilterType('has-live');
    expect(wrapper.vm.type).toBe('has-live');
    expect(wrapper.vm.is_dropdown_open).toBe(false);
    expect(EventBus.$emit).toHaveBeenCalledWith(
      'filter_type.changed',
      'has-live'
    );
  });

  it('should emit "has-paused" filter type and close dropdown', async () => {
    wrapper.vm.is_dropdown_open = true;
    await wrapper.vm.selectFilterType('has-paused');
    expect(wrapper.vm.type).toBe('has-paused');
    expect(wrapper.vm.is_dropdown_open).toBe(false);
    expect(EventBus.$emit).toHaveBeenCalledWith(
      'filter_type.changed',
      'has-paused'
    );
  });

  it('should toggle off filter if same type is clicked again', async () => {
    wrapper.setData({ type: 'synced', is_dropdown_open: true });
    await wrapper.vm.selectFilterType('synced');
    expect(wrapper.vm.type).toBe('');
    expect(EventBus.$emit).toHaveBeenCalledWith('filter_type.changed', '');
  });
});
