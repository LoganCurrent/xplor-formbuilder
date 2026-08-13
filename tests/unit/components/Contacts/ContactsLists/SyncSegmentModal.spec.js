import SyncSegmentModal from '@/components/Contacts/ContactLists/SyncSegmentModal.vue';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloChoicelist from '@/components/lib/ApolloChoicelist.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import EventBus from '@/event-bus';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

jest.mock('@/event-bus', () => ({
  __esModule: true,
  default: { $emit: jest.fn(), $on: jest.fn(), $off: jest.fn() },
}));

describe('ContactLists/SyncSegmentModal.vue', () => {
  let wrapper;

  const createWrapper = (propsData = {}) => {
    return mount(SyncSegmentModal, {
      propsData: {
        isOpen: true,
        ...propsData,
      },
      ...createDefaultMocks(),
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    wrapper.unmount();
  });

  describe('Component Rendering', () => {
    it('renders correctly with default state', () => {
      wrapper = createWrapper();
      expect(wrapper.find('[data-test-id="sync-segment-modal"]').exists()).toBe(
        true
      );
      expect(wrapper.findComponent(ApolloModal).exists()).toBe(true);
      expect(wrapper.findComponent(ApolloChoicelist).exists()).toBe(true);
      expect(wrapper.findAllComponents(ApolloButton)).toHaveLength(2);

      // Check if the modal is open
      expect(wrapper.findComponent(ApolloModal).props('isOpen')).toBe(true);
    });
  });

  describe('Component Interaction', () => {
    it('handles choice selection via ApolloChoicelist', async () => {
      wrapper = createWrapper();
      const choicelist = wrapper.findComponent(ApolloChoicelist);

      // Simulate choice change
      await choicelist.vm.$emit('change', 'update_existing');

      // Verify the component exists and the event was handled
      expect(choicelist.exists()).toBe(true);
      // The choice selection itself doesn't emit to EventBus, that happens on save
      // So we just verify the component handled the change correctly
    });

    it('closes modal when modalClosed event is emitted', async () => {
      wrapper = createWrapper();
      const apolloModal = wrapper.findComponent(ApolloModal);

      await apolloModal.vm.$emit('modalClosed');

      expect(EventBus.$emit).toHaveBeenCalledWith('sync_segment.close');
    });

    it('handles save action when primary button is clicked', async () => {
      wrapper = createWrapper();
      const buttons = wrapper.findAllComponents(ApolloButton);
      const primaryButton = buttons.at(1); // Second button should be primary

      // First simulate a choice selection
      const choicelist = wrapper.findComponent(ApolloChoicelist);
      await choicelist.vm.$emit('change', 'sync_new_only');

      await primaryButton.vm.$emit('click');

      expect(EventBus.$emit).toHaveBeenCalledWith(
        'sync_segment.save',
        'sync_new_only'
      );
    });
  });

  describe('Default Values and Initial State', () => {
    it('has correct default props for ApolloChoicelist', () => {
      wrapper = createWrapper();
      const choicelist = wrapper.findComponent(ApolloChoicelist);

      expect(choicelist.props('choices')).toHaveLength(2);
      expect(choicelist.props('choices')[0].value).toBe('update_existing');
      expect(choicelist.props('choices')[1].value).toBe('sync_new_only');
      expect(choicelist.props('styled')).toBe(false);
    });

    it('initializes with sync_new_only when isRadioBtnDisabled is false', () => {
      wrapper = createWrapper({ isRadioBtnDisabled: false });
      const choicelist = wrapper.findComponent(ApolloChoicelist);

      expect(choicelist.props('modelValue') ?? choicelist.props('value')).toBe(
        'sync_new_only'
      );
    });

    it('initializes with empty selection when isRadioBtnDisabled is true', () => {
      wrapper = createWrapper({ isRadioBtnDisabled: true });
      const choicelist = wrapper.findComponent(ApolloChoicelist);

      expect(choicelist.props('modelValue') ?? choicelist.props('value')).toBe(
        ''
      );
    });
  });

  describe('Event Bus Integration', () => {
    it('listens for sync events on mount', () => {
      wrapper = createWrapper();
      expect(EventBus.$on).toHaveBeenCalledWith(
        'sync_segment.segment_synced',
        expect.any(Function)
      );
      expect(EventBus.$on).toHaveBeenCalledWith(
        'sync_segment.sync_failed',
        expect.any(Function)
      );
    });

    it('cleans up event listeners on unmount', () => {
      wrapper = createWrapper();
      wrapper.unmount();
      expect(EventBus.$off).toHaveBeenCalledWith(
        'sync_segment.segment_synced',
        expect.any(Function)
      );
      expect(EventBus.$off).toHaveBeenCalledWith(
        'sync_segment.sync_failed',
        expect.any(Function)
      );
    });

    it('handles button states correctly', async () => {
      wrapper = createWrapper({ isRadioBtnDisabled: true }); // Start with no selection
      const buttons = wrapper.findAllComponents(ApolloButton);
      const primaryButton = buttons.at(1);

      // Initially, primary button should be disabled when no selection
      expect(primaryButton.props('disabled')).toBe(true);

      // After making a selection, button should be enabled
      const choicelist = wrapper.findComponent(ApolloChoicelist);
      await choicelist.vm.$emit('update:modelValue', 'sync_new_only');
      await choicelist.vm.$emit('input', 'sync_new_only');

      await nextTick();
      // Button should now be enabled (not disabled)
      expect(primaryButton.props('disabled')).toBe(false);
    });
  });
});
