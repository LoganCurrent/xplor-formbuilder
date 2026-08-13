import { mount } from '@vue/test-utils';
import SearchBar from '@/components/Campaigns/Campaign/Shared/SearchBar.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import { nextTick } from 'vue';

jest.mock('lodash', () => ({
  debounce: jest.fn((fn, delay) => {
    let timeoutId;
    return function debounced(...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
  }),
}));

describe('SearchBar', () => {
  let wrapper;

  const mountSearchBar = (propsData = {}) => {
    return mount(SearchBar, {
      propsData: {
        modelValue: '',
        placeholder: 'Search',
        debounceMs: 1000,
        ...propsData,
      },
    });
  };

  beforeEach(() => {
    wrapper = mountSearchBar();
  });

  afterEach(() => {
    wrapper.unmount();
    jest.clearAllMocks();
    jest.useRealTimers();
    jest.clearAllTimers();
  });

  it('renders search input with default placeholder', () => {
    const input = wrapper.find('input[type="search"]');
    expect(input.exists()).toBe(true);
    expect(input.attributes('placeholder')).toBe('Search');
  });

  it('renders search input with custom placeholder', () => {
    wrapper = mountSearchBar({ placeholder: 'Custom placeholder' });
    const input = wrapper.find('input[type="search"]');
    expect(input.attributes('placeholder')).toBe('Custom placeholder');
  });

  it('renders search icon', () => {
    const icon = wrapper.findComponent(ApolloIcon);
    expect(icon.exists()).toBe(true);
    expect(icon.props('icon')).toBe('magnifier');
  });

  it('emits input event when search query changes', async () => {
    const input = wrapper.find('input[type="search"]');
    await input.setValue('test query');
    await nextTick();

    expect(wrapper.emitted().input).toBeTruthy();
    expect(wrapper.emitted().input[0]).toEqual(['test query']);
  });

  it('emits search event after debounce delay', async () => {
    jest.useFakeTimers();

    const input = wrapper.find('input[type="search"]');
    await input.setValue('test query');
    await input.trigger('input');
    await nextTick();

    expect(wrapper.emitted().search).toBeFalsy();

    jest.runAllTimers();
    await nextTick();

    expect(wrapper.emitted().search).toBeTruthy();
    expect(wrapper.emitted().search[0]).toEqual(['test query']);

    jest.useRealTimers();
  });

  it('updates search query when value prop changes', async () => {
    wrapper = mountSearchBar({ modelValue: 'initial value' });
    expect(wrapper.vm.searchQuery).toBe('initial value');

    await wrapper.setProps({ modelValue: 'new value' });
    await nextTick();

    expect(wrapper.vm.searchQuery).toBe('new value');
  });

  it('trims whitespace from input value', async () => {
    const input = wrapper.find('input[type="search"]');
    await input.setValue('  test query  ');
    await nextTick();

    expect(wrapper.vm.searchQuery).toBe('test query');
  });
});
