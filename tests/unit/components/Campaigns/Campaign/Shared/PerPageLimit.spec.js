import { shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';
import PerPageLimit from '@/components/Campaigns/Campaign/Shared/PerPageLimit.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';

describe('PerPageLimit.vue', () => {
  const createWrapper = (propsOverrides = {}) => {
    return shallowMount(PerPageLimit, {
      props: {
        perPage: 10,
        options: [10, 20, 50],
        ...propsOverrides,
      },
      global: {
        stubs: {
          ApolloIcon: false,
        },
      },
    });
  };

  it('renders initial perPage value', () => {
    const wrapper = createWrapper({ perPage: 20 });
    expect(wrapper.text()).toContain('20');
  });

  it('shows chevron-down icon when dropdown is closed', () => {
    const wrapper = createWrapper();
    const icon = wrapper.findComponent(ApolloIcon);
    expect(icon.props('icon')).toBe('chevron-down');
  });

  it('shows chevron-up icon when dropdown is open', async () => {
    const wrapper = createWrapper();
    await wrapper.findComponent(ApolloIcon).trigger('click');
    expect(wrapper.findComponent(ApolloIcon).props('icon')).toBe('chevron-up');
  });

  it('opens dropdown when chevron is clicked', async () => {
    const wrapper = createWrapper();
    expect(wrapper.find('xpl-dropdown').exists()).toBe(false);
    await wrapper.findComponent(ApolloIcon).trigger('click');
    await nextTick();
    expect(wrapper.find('xpl-dropdown-option').exists()).toBe(true);
  });

  it('emits "change-limit" when option is clicked', async () => {
    const wrapper = createWrapper();
    await wrapper.setData({ is_dropdown_open: true });
    await nextTick();
    const options = wrapper.findAll('xpl-dropdown-option');
    await options[1].trigger('click'); // '20'
    expect(wrapper.emitted('change-limit')).toBeTruthy();
    expect(wrapper.emitted('change-limit')[0]).toEqual([20]);
  });

  it('closes dropdown when selectLimit is called', async () => {
    const wrapper = createWrapper();
    await wrapper.setData({ is_dropdown_open: true });
    wrapper.vm.selectLimit(10);
    expect(wrapper.vm.is_dropdown_open).toBe(false);
  });

  it('closes dropdown when hideDropdown is called', async () => {
    const wrapper = createWrapper();
    await wrapper.setData({ is_dropdown_open: true });
    wrapper.vm.hideDropdown();
    expect(wrapper.vm.is_dropdown_open).toBe(false);
  });
});
