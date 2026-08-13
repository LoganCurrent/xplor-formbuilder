import Dashboard from '@/components/Dashboard/Dashboard.vue';
import { mount, shallowMount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import SegmentGroups from '@/components/Dashboard/SegmentGroups/SegmentGroups.vue';
import WidgetsCarousel from '@/components/Dashboard/WidgetsCarousel/WidgetsCarousel.vue';
import Snapshots from '@/components/Dashboard/Snapshots/Snapshots.vue';

describe('Dashboard', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = shallowMount(Dashboard, {
      ...createDefaultMocks({ getters: { isHQ: false } }),
    });
  });

  it('renders the dashboard component', () => {
    expect(wrapper.find('.dashboard').exists()).toBe(true);
  });

  it('renders the dashboard-wrapper', () => {
    expect(wrapper.find('.dashboard-wrapper').exists()).toBe(true);
  });

  it('contains the WidgetsCarousel component', () => {
    expect(wrapper.findComponent(WidgetsCarousel).exists()).toBe(true);
  });

  it('contains the SegmentGroups component', () => {
    expect(wrapper.findComponent(SegmentGroups).exists()).toBe(true);
  });

  it('renders with the proper styling classes', () => {
    const dashboard = wrapper.find('.dashboard');
    const dashboardWrapper = wrapper.find('.dashboard-wrapper');

    expect(dashboard.classes()).toContain('dashboard');
    expect(dashboardWrapper.classes()).toContain('dashboard-wrapper');
  });

  it('should properly mount nested components when using mount', () => {
    const mountedWrapper = mount(Dashboard, {
      stubs: {
        SegmentGroups: true,
        WidgetsCarousel: true,
      },
      ...createDefaultMocks({ getters: { isHQ: false } }),
    });

    expect(mountedWrapper.findComponent(SegmentGroups).exists()).toBe(true);
    expect(mountedWrapper.findComponent(WidgetsCarousel).exists()).toBe(true);
  });

  describe('Conditional rendering of WidgetsCarousel vs Snapshots', () => {
    it('renders WidgetsCarousel when user is not HQ', () => {
      const wrapper = shallowMount(Dashboard, {
        ...createDefaultMocks({ getters: { isHQ: false } }),
      });

      expect(wrapper.findComponent(WidgetsCarousel).exists()).toBe(true);
      expect(wrapper.findComponent(Snapshots).exists()).toBe(false);
    });

    it('renders Snapshots when user is HQ', () => {
      const wrapper = shallowMount(Dashboard, {
        ...createDefaultMocks({ getters: { isHQ: true } }),
      });

      expect(wrapper.findComponent(Snapshots).exists()).toBe(true);
      expect(wrapper.findComponent(WidgetsCarousel).exists()).toBe(false);
    });
  });
});
