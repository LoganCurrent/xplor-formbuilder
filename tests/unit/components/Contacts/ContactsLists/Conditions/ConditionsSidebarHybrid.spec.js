import { shallowMount } from '@vue/test-utils';
import ConditionsSidebarHybrid from '@/components/Contacts/ContactLists/Conditions/ConditionsSidebarHybrid.vue';
import { createDefaultMocks } from 'tests/test-helpers';

// Mock child components
jest.mock(
  '@/components/Contacts/ContactLists/Conditions/ConditionsSidebar.vue',
  () => ({
    name: 'ConditionsSidebar',
    props: ['enrollment', 'goalList', 'campaignItem', 'contactListProp'],
    template: '<div class="mock-sidebar"></div>',
  })
);
jest.mock(
  '@/components/Contacts/ContactLists/Conditions/UIA/ConditionsSidebar.vue',
  () => ({
    name: 'ConditionsSidebarUIA',
    props: ['enrollment', 'goalList', 'campaignItem', 'contact_list_ref'],
    template: '<div class="mock-sidebar-uia"></div>',
  })
);

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

function getMocksOpts({ isUIAVendor = false, multivendorsupport = false } = {}) {
  const mocks = createDefaultMocks({
    getters: { isUIAVendor },
    featureFlags: { multivendorsupport },
  });
  mockStore = mocks.mocks.$store;
  return mocks;
}

describe('ConditionsSidebarHybrid.vue', () => {
  const defaultProps = {
    contact_list: { id: 1 },
    enrollment: { id: 2 },
    goalList: [{ id: 3 }],
    campaignItem: { id: 4 },
  };

  it('renders ConditionsSidebarUIA when isUIAVendor is true', () => {
    const mocksOpts = getMocksOpts({ isUIAVendor: true });
    const wrapper = shallowMount(ConditionsSidebarHybrid, {
      ...mocksOpts,
      propsData: defaultProps,
      stubs: ['ConditionsSidebar', 'ConditionsSidebarUIA'],
    });
    expect(
      wrapper.findComponent({ name: 'ConditionsSidebarUIA' }).exists()
    ).toBe(true);
    expect(wrapper.findComponent({ name: 'ConditionsSidebar' }).exists()).toBe(
      false
    );
  });

  it('renders ConditionsSidebarUIA when featureFlags.multivendorsupport is true', () => {
    const mocksOpts = getMocksOpts({ multivendorsupport: true });
    const wrapper = shallowMount(ConditionsSidebarHybrid, {
      ...mocksOpts,
      propsData: defaultProps,
      stubs: ['ConditionsSidebar', 'ConditionsSidebarUIA'],
    });
    expect(
      wrapper.findComponent({ name: 'ConditionsSidebarUIA' }).exists()
    ).toBe(true);
    expect(wrapper.findComponent({ name: 'ConditionsSidebar' }).exists()).toBe(
      false
    );
  });

  it('renders ConditionsSidebar when both flags are false', () => {
    const mocksOpts = getMocksOpts({});
    const wrapper = shallowMount(ConditionsSidebarHybrid, {
      ...mocksOpts,
      props: {
        data: {
          contactListProp: defaultProps.contact_list,
          enrollment: defaultProps.enrollment,
          goalList: defaultProps.goalList,
          campaignItem: defaultProps.campaignItem,
        },
      },
      stubs: ['ConditionsSidebar', 'ConditionsSidebarUIA'],
    });
    expect(wrapper.findComponent({ name: 'ConditionsSidebar' }).exists()).toBe(
      true
    );
    expect(
      wrapper.findComponent({ name: 'ConditionsSidebarUIA' }).exists()
    ).toBe(false);
  });

  it('passes props correctly to ConditionsSidebarUIA', () => {
    const mocksOpts = getMocksOpts({ isUIAVendor: true });
    const wrapper = shallowMount(ConditionsSidebarHybrid, {
      ...mocksOpts,
      propsData: defaultProps,
      stubs: ['ConditionsSidebar', 'ConditionsSidebarUIA'],
    });
    const uia = wrapper.findComponent({ name: 'ConditionsSidebarUIA' });
    expect(uia.props().contact_list_ref).toEqual(defaultProps.contact_list);
    expect(uia.props().enrollment).toEqual(defaultProps.enrollment);
    expect(uia.props().goalList).toEqual(defaultProps.goalList);
    expect(uia.props().campaignItem).toEqual(defaultProps.campaignItem);
  });
});
