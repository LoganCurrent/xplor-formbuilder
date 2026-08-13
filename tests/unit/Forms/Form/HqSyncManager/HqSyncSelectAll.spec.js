import HqSyncSelectAll from '@/components/Forms/Form/HqSyncManager/HqSyncSelectAll.vue';
import { shallowMount } from '@vue/test-utils';
jest.mock('@/api', () => ({
  HqSyncMgmt: {
    getAllChilds: jest.fn().mockReturnValue(Promise.resolve()),
  },
}));

describe('HqSyncSelectAll.vue', () => {
  const baseProps = {
    selectedOnPage: 5,
    totalAccounts: 12,
    selectedEverything: false,
  };

  afterEach(() => jest.clearAllMocks());

  it('Renders properly from default state', async () => {
    const wrapper = shallowMount(HqSyncSelectAll, {
      propsData: baseProps,
    });

    expect(wrapper.exists()).toBeTruthy();
  });

  it('renders spaced count when all accounts are selected', () => {
    const wrapper = shallowMount(HqSyncSelectAll, {
      propsData: { ...baseProps, selectedEverything: true },
      stubs: { ApolloIcon: true },
    });

    expect(wrapper.find('.selected-message').text()).toBe(
      'All 12 accounts are selected.'
    );
  });
});
