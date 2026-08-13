import { mount } from '@vue/test-utils';
import PollingProgress from '@/components/lib/PollingProgress.vue';
import BBLoader from '@/components/lib/BBLoader.vue';

describe('PollingProgress.vue', () => {
  const defaultStatus = {
    success: [],
    failed: [],
    total: [1, 2, 3],
    completed_at: null,
  };

  const defaultProps = {
    status: defaultStatus,
    itemLabel: 'items',
    operationLabel: 'processed',
    inProgressMessage: 'Operation currently in progress',
  };

  describe('Component rendering', () => {
    it('should render correctly with default props', () => {
      const wrapper = mount(PollingProgress, {
        propsData: defaultProps,
      });

      expect(wrapper.find('.polling-progress').exists()).toBe(true);
      expect(wrapper.find('.progress-info').exists()).toBe(true);
      expect(wrapper.find('.progress-container').exists()).toBe(true);
      expect(wrapper.find('.progress-bar').exists()).toBe(true);

      wrapper.unmount();
    });

    it('should display progress stats correctly', () => {
      const wrapper = mount(PollingProgress, {
        propsData: defaultProps,
      });

      const statsText = wrapper.find('.progress-stats').text();
      expect(statsText).toContain('0');
      expect(statsText).toContain('3');
      expect(statsText).toContain('items');
      expect(statsText).toContain('processed');

      wrapper.unmount();
    });

    it('should display custom item and operation labels', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          itemLabel: 'contacts',
          operationLabel: 'unarchived',
        },
      });

      const statsText = wrapper.find('.progress-stats').text();
      expect(statsText).toContain('contacts');
      expect(statsText).toContain('unarchived');

      wrapper.unmount();
    });
  });

  describe('Progress calculation', () => {
    it('should calculate progress as 0% when no items processed', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [],
            failed: [],
            total: [1, 2, 3],
            completed_at: null,
          },
        },
      });

      const progressBar = wrapper.find('.progress-bar');
      expect(progressBar.attributes('style')).toContain('width: 0%');

      wrapper.unmount();
    });

    it('should calculate progress correctly when some items are processed', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [2],
            failed: [2],
            total: [1, 2, 3, 4],
            completed_at: null,
          },
        },
      });

      const progressBar = wrapper.find('.progress-bar');
      expect(progressBar.attributes('style')).toContain('width: 50%');

      wrapper.unmount();
    });

    it('should calculate progress as 100% when all items are processed', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [1, 2],
            failed: [3],
            total: [1, 2, 3],
            completed_at: null,
          },
        },
      });

      const progressBar = wrapper.find('.progress-bar');
      expect(progressBar.attributes('style')).toContain('width: 100%');

      wrapper.unmount();
    });

    it('should set progress to 0% when total is empty', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [],
            failed: [],
            total: [],
            completed_at: null,
          },
        },
      });

      const progressBar = wrapper.find('.progress-bar');
      expect(progressBar.attributes('style')).toContain('width: 0%');

      wrapper.unmount();
    });
  });

  describe('Failed items display', () => {
    it('should not display failed count when no items failed', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [1, 2],
            failed: [],
            total: [1, 2, 3],
            completed_at: null,
          },
        },
      });

      const statsText = wrapper.find('.progress-stats').text();
      expect(statsText).not.toContain('Failed');

      wrapper.unmount();
    });

    it('should display failed count when items have failed', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [1],
            failed: [2, 3],
            total: [1, 2, 3],
            completed_at: null,
          },
        },
      });

      const statsText = wrapper.find('.progress-stats').text();
      expect(statsText).toContain('2');
      expect(statsText).toContain('Failed');

      wrapper.unmount();
    });
  });

  describe('Loading indicator', () => {
    it('should show loader when operation is not completed', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [],
            failed: [],
            total: [1, 2, 3],
            completed_at: null,
          },
        },
      });

      expect(wrapper.findComponent(BBLoader).exists()).toBe(true);

      wrapper.unmount();
    });

    it('should hide loader when operation is completed', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [1, 2, 3],
            failed: [],
            total: [1, 2, 3],
            completed_at: new Date(),
          },
        },
      });

      expect(wrapper.findComponent(BBLoader).exists()).toBe(false);

      wrapper.unmount();
    });
  });

  describe('Progress message', () => {
    it('should display in-progress message when not completed', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [],
            failed: [],
            total: [1, 2, 3],
            completed_at: null,
          },
          inProgressMessage: 'Unarchiving contacts in progress',
        },
      });

      const messageText = wrapper.find('.progress-message').text();
      expect(messageText).toContain('Unarchiving contacts in progress');
      expect(messageText).not.toContain('Operation complete');

      wrapper.unmount();
    });

    it('should display completion message when operation is completed', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          status: {
            success: [1, 2, 3],
            failed: [],
            total: [1, 2, 3],
            completed_at: new Date(),
          },
        },
      });

      const messageText = wrapper.find('.progress-message').text();
      expect(messageText).toContain('Operation complete');
      expect(messageText).not.toContain('Operation currently in progress');

      wrapper.unmount();
    });
  });

  describe('Close button', () => {
    it('should not render close button when enableClose is not provided', () => {
      const wrapper = mount(PollingProgress, {
        propsData: defaultProps,
      });

      expect(wrapper.find('[data-test-close-button]').exists()).toBe(false);
    });

    it('should render close button and emit close event when close button is clicked', () => {
      const wrapper = mount(PollingProgress, {
        propsData: {
          ...defaultProps,
          enableClose: true,
        },
      });

      const closeButton = wrapper.find('[data-test-close-button]');
      closeButton.trigger('click');

      expect(wrapper.emitted('close')).toBeTruthy();
      expect(wrapper.emitted('close')).toHaveLength(1);

      wrapper.unmount();
    });
  });
});
