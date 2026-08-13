import { mount } from '@vue/test-utils';
import HqSyncedSegmentGroupBadge from '@/components/ContactsV2/HqSyncedSegmentGroupBadge.vue';

const storeRef = {
  getters: {
    isHQ: false,
  },
};

jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    get getters() {
      return storeRef.getters;
    },
  },
}));

const renderComponent = (group, props = {}) => {
  return mount(HqSyncedSegmentGroupBadge, {
    propsData: {
      group,
      ...props,
    },
  });
};

describe('HqSyncedSegmentGroupBadge.vue', () => {
  let wrapper;

  beforeEach(() => {
    storeRef.getters.isHQ = false;
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('does not render badge on child accounts', () => {
    wrapper = renderComponent({
      id: 1,
      name: 'Synced Group',
      synced_child_accounts: 3,
    });

    expect(
      wrapper.find('[data-testid="hq-synced-segment-group-badge"]').exists()
    ).toBe(false);
  });

  it('does not render badge when segment group has no synced child accounts', () => {
    storeRef.getters.isHQ = true;

    wrapper = renderComponent({
      id: 1,
      name: 'Unsynced Group',
      synced_child_accounts: 0,
    });

    expect(
      wrapper.find('[data-testid="hq-synced-segment-group-badge"]').exists()
    ).toBe(false);
  });

  describe('HQ account Synced badge', () => {
    beforeEach(() => {
      storeRef.getters.isHQ = true;
    });

    it('renders Synced badge when segment group is synced to child accounts', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'Synced Group',
        synced_child_accounts: 3,
      });

      const badge = wrapper.find('[data-testid="hq-synced-segment-group-badge"]');
      expect(badge.exists()).toBe(true);
      expect(badge.text()).toBe('Synced');
      expect(badge.classes()).toContain('hq-badge--synced');
    });

    it('renders tooltip for synced segment groups on HQ accounts', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'Synced Group',
        synced_child_accounts: 2,
      });

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.exists()).toBe(true);
      expect(tooltip.props('text')).toBe(
        'This segment group is synced to child accounts'
      );
    });

    it('uses top-left tooltip position by default', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'Synced Group',
        synced_child_accounts: 1,
      });

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.props('position')).toBe('top-left');
    });

    it('accepts a custom tooltip position', () => {
      wrapper = renderComponent(
        {
          id: 1,
          name: 'Synced Group',
          synced_child_accounts: 1,
        },
        { tooltipPosition: 'bottom-middle' }
      );

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.props('position')).toBe('bottom-middle');
    });
  });
});
