import { mount } from '@vue/test-utils';
import FiltersDropdown from '@/components/Contacts/ContactDetail/TimelineFilters.vue';
import TIMELINE_FILTERS from '@/components/Contacts/ContactDetail/timelineFilterValues';
import { nextTick } from 'vue';

describe('TimelineFilters.vue', () => {
  let wrapper;
  const mockClearFilters = jest.fn();
  const mockToggleFilter = jest.fn();
  const selectedFilters = [TIMELINE_FILTERS[0]];
  const hasEvents = true;

  const createWrapper = (props = {}) => {
    wrapper = mount(FiltersDropdown, {
      propsData: {
        selectedFilters,
        hasEvents,
        clearFilters: mockClearFilters,
        toggleFilter: mockToggleFilter,
        ...props,
      },
    });
  };

  afterEach(() => {
    wrapper.unmount();
    jest.clearAllMocks();
  });

  it('renders button with correct label and filter count', () => {
    createWrapper();
    const button = wrapper.find('button.filters-button');
    expect(button.exists()).toBe(true);
    expect(button.text()).toContain('Filters');
    expect(button.text()).toContain(`- ${selectedFilters.length}`);
  });

  it('disables button when no events and no filters', () => {
    createWrapper({ selectedFilters: [], hasEvents: false });
    const button = wrapper.find('button.filters-button');
    expect(button.attributes('disabled')).toBeDefined();
  });

  it('toggles dropdown visibility on button click', async () => {
    createWrapper();
    const button = wrapper.find('button.filters-button');
    await button.trigger('click');
    expect(wrapper.vm.filtersDropdown).toBe(true);
    await button.trigger('click');
    expect(wrapper.vm.filtersDropdown).toBe(false);
  });

  it('renders all timeline filters in dropdown', async () => {
    createWrapper();
    await wrapper.setData({ filtersDropdown: true });
    const items = wrapper.findAll('.filter-option');
    expect(items.length).toBe(TIMELINE_FILTERS.length);
  });

  it('calls toggleFilter when a filter item is clicked', async () => {
    createWrapper();
    await wrapper.setData({ filtersDropdown: true });
    const firstFilter = wrapper.findAll('.filter-item').at(0);
    await firstFilter.trigger('click');
    expect(mockToggleFilter).toHaveBeenCalledWith(TIMELINE_FILTERS[0]);
  });

  it('checkbox is checked for selected filters', async () => {
    createWrapper();
    await wrapper.setData({ filtersDropdown: true });

    const checkbox = wrapper.find('input[type="checkbox"]');
    expect(checkbox.element.checked).toBe(true);
  });

  it('calls clearFilters when "Clear all" is clicked', async () => {
    createWrapper();
    await wrapper.setData({ filtersDropdown: true });
    const clearButton = wrapper.find('.clear-filters');
    await clearButton.trigger('click');
    expect(mockClearFilters).toHaveBeenCalled();
  });

  it('disables "Clear all" button if no filters are selected', async () => {
    createWrapper({ selectedFilters: [] });
    await wrapper.setData({ filtersDropdown: true });
    const clearButton = wrapper.find('.clear-filters');
    expect(clearButton.attributes('disabled')).toBeDefined();
  });

  it('hides dropdown on clickaway', async () => {
    createWrapper();
    await wrapper.setData({ filtersDropdown: true });
    wrapper.vm.closeFilters();
    await nextTick();
    expect(wrapper.vm.filtersDropdown).toBe(false);
  });
});
