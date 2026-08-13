import { mount } from '@vue/test-utils';
import HQBadge from '@/components/ContactsV2/HQBadge.vue';
import store from '@/store';

jest.mock('@/store', () => ({
  getters: {
    isHQ: false,
  },
}));

const renderComponent = (data) => {
  return mount(HQBadge, {
    propsData: {
      data,
    },
  });
};

describe('HQBadge.vue', () => {
  let wrapper;

  afterEach(() => {
    wrapper.unmount();
  });

  describe('when badge should be visible', () => {
    it('renders badge when data has is_hq_segment and user is not HQ', () => {
      wrapper = renderComponent({ is_hq_segment: true });

      const badge = wrapper.find('.hq-badge');
      expect(badge.exists()).toBe(true);
      expect(badge.text()).toBe('HQ');
    });

    it('renders badge when data has is_hq_tag and user is not HQ', () => {
      wrapper = renderComponent({ is_hq_tag: true });

      const badge = wrapper.find('.hq-badge');
      expect(badge.exists()).toBe(true);
      expect(badge.text()).toBe('HQ');
    });

    it('renders badge when data is JSON string with is_hq_segment and user is not HQ', () => {
      wrapper = renderComponent(JSON.stringify({ is_hq_segment: true }));

      const badge = wrapper.find('.hq-badge');
      expect(badge.exists()).toBe(true);
      expect(badge.text()).toBe('HQ');
    });
  });

  describe('when badge should NOT be visible', () => {
    it('does not render badge when data is null', () => {
      wrapper = renderComponent(null);

      const badge = wrapper.find('.hq-badge');
      expect(badge.exists()).toBe(false);
    });

    it('does not render badge when data has no HQ properties', () => {
      wrapper = renderComponent({ some_other_property: true });

      const badge = wrapper.find('.hq-badge');
      expect(badge.exists()).toBe(false);
    });

    it('does not render badge when user is HQ even if data has HQ properties', () => {
      store.getters.isHQ = true;
      wrapper = renderComponent({ is_hq_segment: true });

      const badge = wrapper.find('.hq-badge');
      expect(badge.exists()).toBe(false);
      store.getters.isHQ = false;
    });

    it('does not render badge when data is invalid JSON string', () => {
      wrapper = renderComponent('invalid json string');

      const badge = wrapper.find('.hq-badge');
      expect(badge.exists()).toBe(false);
    });
  });
});
