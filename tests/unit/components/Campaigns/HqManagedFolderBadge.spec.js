import { mount } from '@vue/test-utils';
import HqManagedFolderBadge from '@/components/Campaigns/HqManagedFolderBadge.vue';

const storeRef = {
  getters: {
    isHQ: false,
    featureFlags: { folderAssignmentSync: false },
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

const renderComponent = (folder, props = {}) => {
  return mount(HqManagedFolderBadge, {
    propsData: {
      folder,
      ...props,
    },
  });
};

describe('HqManagedFolderBadge.vue', () => {
  let wrapper;

  beforeEach(() => {
    storeRef.getters.isHQ = false;
    storeRef.getters.featureFlags = { folderAssignmentSync: false };
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
  });

  describe('child account HQ badge', () => {
    it('renders HQ badge when folder is HQ-managed', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'HQ Group',
        is_created_by_hq: true,
      });

      const badge = wrapper.find('[data-testid="hq-managed-folder-badge"]');
      expect(badge.exists()).toBe(true);
      expect(badge.text()).toBe('HQ');
    });

    it('renders HQ badge when folder is mapped via hq_folder_id', () => {
      storeRef.getters.featureFlags = { folderAssignmentSync: true };

      wrapper = renderComponent({
        id: 1,
        name: 'Synced Group',
        is_created_by_hq: false,
        hq_folder_id: 42,
      });

      expect(wrapper.find('[data-testid="hq-managed-folder-badge"]').text()).toBe(
        'HQ'
      );
    });

    it('renders tooltip with managed-by-HQ message', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'HQ Group',
        is_created_by_hq: true,
      });

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.exists()).toBe(true);
      expect(tooltip.props('text')).toBe(
        'This automation group is managed by HQ'
      );
    });

    it('uses top-left tooltip position by default', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'HQ Group',
        is_created_by_hq: true,
      });

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.props('position')).toBe('top-left');
    });

    it('accepts a custom tooltip position', () => {
      wrapper = renderComponent(
        { id: 1, name: 'HQ Group', is_created_by_hq: true },
        { tooltipPosition: 'bottom-middle' }
      );

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.props('position')).toBe('bottom-middle');
    });

    it('does not render badge when folder is not HQ-managed', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'Local Group',
        is_created_by_hq: false,
      });

      expect(
        wrapper.find('[data-testid="hq-managed-folder-badge"]').exists()
      ).toBe(false);
    });
  });

  describe('HQ account Synced badge', () => {
    beforeEach(() => {
      storeRef.getters.isHQ = true;
    });

    it('renders Synced badge when folder is synced to child accounts', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'Synced Group',
        synced_child_count: 3,
      });

      const badge = wrapper.find('[data-testid="hq-managed-folder-badge"]');
      expect(badge.exists()).toBe(true);
      expect(badge.text()).toBe('Synced');
      expect(badge.classes()).toContain('hq-badge--synced');
    });

    it('uses top-left tooltip position by default', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'Synced Group',
        synced_child_count: 1,
      });

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.props('position')).toBe('top-left');
    });

    it('renders tooltip for synced folders on HQ accounts', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'Synced Group',
        synced_child_count: 2,
      });

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.props('text')).toBe(
        'This automation group is synced to child accounts'
      );
    });

    it('does not render badge when folder has no synced child accounts', () => {
      wrapper = renderComponent({
        id: 1,
        name: 'Unsynced Group',
        synced_child_count: 0,
      });

      expect(
        wrapper.find('[data-testid="hq-managed-folder-badge"]').exists()
      ).toBe(false);
    });
  });
});
