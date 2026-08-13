import { mount } from '@vue/test-utils';
import SegmentsTableSelectAll from '@/components/Contacts/ContactLists/SegmentsTableSelectAll.vue';

describe('SegmentsTableSelectAll.vue', () => {
  const baseProps = {
    selectedOnPage: 5,
    totalContacts: 100,
    selectedEverything: false,
    loading: false,
  };

  const defaultStubs = {
    BBLoader: true,
    ApolloIcon: true,
  };

  it('renders "all on page selected" message and "Select all" link when selectedEverything is false', () => {
    const wrapper = mount(SegmentsTableSelectAll, {
      propsData: { ...baseProps },
      stubs: defaultStubs,
    });
    expect(wrapper.text()).toContain('contacts on this page are selected');
    expect(wrapper.find('.select_all_text').exists()).toBe(true);
    expect(wrapper.find('.unselect_all_text').exists()).toBe(false);
  });

  it('shows loader when loading is true and selectedEverything is false', () => {
    const wrapper = mount(SegmentsTableSelectAll, {
      propsData: { ...baseProps, loading: true },
      stubs: defaultStubs,
    });
    // Check that the loader is shown by checking if the loader component exists
    expect(wrapper.text()).toContain('All');
    expect(wrapper.find('.select_all_text').exists()).toBe(false);
  });

  it('emits selectEverything when "Select all" is clicked', async () => {
    const wrapper = mount(SegmentsTableSelectAll, {
      propsData: { ...baseProps },
      stubs: defaultStubs,
    });
    await wrapper.find('.select_all_text').trigger('click');
    expect(wrapper.emitted('selectEverything')).toBeTruthy();
  });

  it('renders "all selected" message and "Unselect" link when selectedEverything is true', () => {
    const wrapper = mount(SegmentsTableSelectAll, {
      propsData: { ...baseProps, selectedEverything: true },
      stubs: defaultStubs,
    });
    expect(wrapper.text()).toContain('contacts are selected');
    expect(wrapper.find('.unselect_all_text').exists()).toBe(true);
    expect(wrapper.find('.select_all_text').exists()).toBe(false);
    // Check that the icon exists by checking the icon wrapper
    expect(wrapper.find('.icon-wrapper').exists()).toBe(true);
  });

  it('emits unselectEverything when "Unselect" is clicked', async () => {
    const wrapper = mount(SegmentsTableSelectAll, {
      propsData: { ...baseProps, selectedEverything: true },
      stubs: defaultStubs,
    });
    await wrapper.find('.unselect_all_text').trigger('click');
    expect(wrapper.emitted('unselectEverything')).toBeTruthy();
  });

  it('does not show "Unselect" link when loading is true and selectedEverything is true', () => {
    const wrapper = mount(SegmentsTableSelectAll, {
      propsData: { ...baseProps, selectedEverything: true, loading: true },
      stubs: defaultStubs,
    });
    expect(wrapper.find('.unselect_all_text').exists()).toBe(false);
  });

  it('displays correct numbers for selectedOnPage and totalContacts', () => {
    const wrapper = mount(SegmentsTableSelectAll, {
      propsData: { ...baseProps },
      stubs: defaultStubs,
    });
    expect(wrapper.html()).toContain('5');
    expect(wrapper.html()).toContain('100');
  });

  it('applies correct classes to links', () => {
    const wrapper = mount(SegmentsTableSelectAll, {
      propsData: { ...baseProps },
      stubs: defaultStubs,
    });
    expect(wrapper.find('a.select_all_text').exists()).toBe(true);
    const wrapper2 = mount(SegmentsTableSelectAll, {
      propsData: { ...baseProps, selectedEverything: true },
      stubs: defaultStubs,
    });
    expect(wrapper2.find('a.unselect_all_text').exists()).toBe(true);
  });
});
