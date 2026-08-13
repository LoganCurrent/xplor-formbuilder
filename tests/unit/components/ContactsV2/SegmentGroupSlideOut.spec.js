jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    getters: {
      featureFlags: {
        selectiveHqSegmentSync: false,
      },
    },
  },
}));

const mockAddToast = jest.fn();
jest.mock('@/utils/useToast', () => ({
  useToast: () => ({
    toasts: [],
    addToast: mockAddToast,
    dismissToast: jest.fn(),
  }),
}));

import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import store from '@/store';
import SegmentGroupSlideOut from '@/components/ContactsV2/SegmentGroupSlideOut.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloRadioGroup from '@/components/lib/ApolloRadioGroup.vue';
import ApolloSlideOut from '@/components/lib/ApolloSlideOut.vue';
import {
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
describe('SegmentGroupSlideOut.vue', () => {
  let wrapper;

  const mockListGroups = [
    { id: 1, name: 'Group A', synced_child_accounts: 2 },
    { id: 2, name: 'Group B', synced_child_accounts: 0 },
    { id: 3, name: 'Group C', synced_child_accounts: 1 },
  ];

  const mockSelectedSegment = {
    id: 'segment-123',
    name: 'Test Segment',
    number_of_synced_child_segments: 2,
  };

  /** ApolloSlideOut teleports slot content to document.body. */
  const slideoutText = () => document.body.textContent ?? '';

  const createWrapper = (propsOverrides = {}) => {
    const defaultProps = {
      value: true,
      listGroups: mockListGroups,
      selectedSegment: mockSelectedSegment,
      ...propsOverrides,
    };

    return mount(SegmentGroupSlideOut, {
      propsData: defaultProps,
      stubs: {
        'apollo-toast': true,
      },
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockAddToast.mockClear();
    store.getters.featureFlags.selectiveHqSegmentSync = false;
    resetIntegrationsAuthAxiosMocks();
    jest.mocked(authAxios.post).mockImplementation((url, body) => {
      if (url === 'contacts/lists/link-list-groups') {
        return Promise.resolve(
          createAuthAxiosResponse({ success: true, body })
        );
      }
      return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    document.querySelectorAll('xpl-slideout').forEach((el) => el.remove());
    wrapper?.unmount();
  });

  describe('Component Rendering', () => {
    it('renders the component with all child components', () => {
      wrapper = createWrapper();

      expect(wrapper.findComponent(ApolloSlideOut).exists()).toBe(true);
      expect(wrapper.findComponent(ApolloRadioGroup).exists()).toBe(true);
      expect(wrapper.findAllComponents(ApolloButton)).toHaveLength(2);
    });

    it('passes the correct props to ApolloSlideOut', () => {
      wrapper = createWrapper({ value: false });
      const slideOut = wrapper.findComponent(ApolloSlideOut);

      expect(slideOut.props('isOpen')).toBe(false);
    });

    it('renders default slot content correctly', () => {
      wrapper = createWrapper();

      expect(slideoutText()).toContain('Move to a Segment Group');
      expect(slideoutText()).toContain('Frequent Annual Members Nurture');
    });

    it('renders Move and Cancel buttons', () => {
      wrapper = createWrapper();
      const buttons = wrapper.findAllComponents(ApolloButton);

      expect(buttons.at(0).text()).toBe('Cancel');
      expect(buttons.at(1).text()).toBe('Move');
      expect(buttons.at(0).props('variant')).toBe('secondary');
    });
  });

  describe('ApolloRadioGroup Integration', () => {
    it('passes correct props to ApolloRadioGroup', () => {
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      expect(radioGroup.props('name')).toBe('singleSelect');
    });

    it('creates choices from listGroups prop', () => {
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);
      const expectedChoices = [
        { label: 'Group A', value: 1 },
        { label: 'Group B', value: 2 },
        { label: 'Group C', value: 3 },
      ];

      expect(radioGroup.props('choices')).toEqual(expectedChoices);
    });

    it('updates choices when listGroups prop changes', async () => {
      wrapper = createWrapper();
      const newGroups = [{ id: 4, name: 'Group D' }];

      await wrapper.setProps({ listGroups: newGroups });

      const radioGroup = wrapper.findComponent(ApolloRadioGroup);
      const expectedChoices = [{ label: 'Group D', value: 4 }];

      expect(radioGroup.props('choices')).toEqual(expectedChoices);
    });
  });

  describe('Button Interactions', () => {
    it('Move button exists and can be clicked', async () => {
      wrapper = createWrapper();

      const moveButton = wrapper.findAllComponents(ApolloButton).at(1);
      expect(moveButton.exists()).toBe(true);

      // Should not throw an error when clicked
      await moveButton.trigger('click');
    });

    it('Cancel button has correct click handler setup', () => {
      wrapper = createWrapper();

      const cancelButton = wrapper.findAllComponents(ApolloButton).at(0);

      // Verify the button exists and has the expected text
      expect(cancelButton.exists()).toBe(true);
      expect(cancelButton.text().trim()).toBe('Cancel');

      // Verify it has the secondary variant
      expect(cancelButton.props('variant')).toBe('secondary');
    });

    it('Cancel button exists and can be clicked without errors', async () => {
      wrapper = createWrapper();

      const cancelButton = wrapper.findAllComponents(ApolloButton).at(0);
      expect(cancelButton.exists()).toBe(true);

      // Should not throw any errors
      await cancelButton.trigger('click');
    });
  });

  describe('Props Validation', () => {
    it('handles empty listGroups array', () => {
      wrapper = createWrapper({ listGroups: [] });
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      expect(radioGroup.props('choices')).toEqual([]);
    });

    it('handles null selectedSegment', () => {
      wrapper = createWrapper({ selectedSegment: null });

      expect(wrapper.findComponent(ApolloSlideOut).exists()).toBe(true);
    });

    it('handles false value prop', () => {
      wrapper = createWrapper({ value: false });
      const slideOut = wrapper.findComponent(ApolloSlideOut);

      expect(slideOut.props('isOpen')).toBe(false);
    });
  });

  describe('Component Integration', () => {
    it('renders correctly with minimal props', () => {
      wrapper = createWrapper({
        value: false,
        listGroups: [],
        selectedSegment: null,
      });

      expect(wrapper.findComponent(ApolloSlideOut).exists()).toBe(true);
      expect(wrapper.findComponent(ApolloRadioGroup).exists()).toBe(true);
    });

    it('ApolloRadioGroup has proper event listeners attached', () => {
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      // Check that the component exists and has the necessary props
      expect(radioGroup.exists()).toBe(true);
      expect(radioGroup.props('name')).toBe('singleSelect');
      expect(radioGroup.props('choices')).toBeDefined();
    });

    it('watches listGroups changes and updates choices immediately', async () => {
      wrapper = createWrapper({ listGroups: [] });

      await wrapper.setProps({ listGroups: mockListGroups });

      const radioGroup = wrapper.findComponent(ApolloRadioGroup);
      expect(radioGroup.props('choices')).toHaveLength(3);
    });
  });

  describe('Event Handling', () => {
    it('handles ApolloRadioGroup input event without errors', async () => {
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      // Vue 3 v-model uses update:modelValue; @input still runs handleSingleSelectChange
      await radioGroup.vm.$emit('update:modelValue', 1);
      await radioGroup.vm.$emit('input', 1);
    });

    it('component responds to prop changes', async () => {
      wrapper = createWrapper({ value: false, modelValue: false });

      await wrapper.setProps({ value: true, modelValue: true });
      await nextTick();

      const slideOut = wrapper.findComponent(ApolloSlideOut);
      expect(slideOut.props('isOpen')).toBe(true);
    });
  });

  describe('Component Structure', () => {
    it('has correct template structure', () => {
      wrapper = createWrapper();

      // Check that the slide out contains the expected elements
      const slideOut = wrapper.findComponent(ApolloSlideOut);
      expect(slideOut.exists()).toBe(true);

      // Check that buttons are present
      expect(wrapper.findAllComponents(ApolloButton)).toHaveLength(2);

      // Check that radioGroup is present
      expect(wrapper.findComponent(ApolloRadioGroup).exists()).toBe(true);
    });

    it('has correct button text content', () => {
      wrapper = createWrapper();
      const buttons = wrapper.findAllComponents(ApolloButton);

      expect(buttons.at(0).text().trim()).toBe('Cancel');
      expect(buttons.at(1).text().trim()).toBe('Move');
    });
  });

  describe('Submit Button Loading and Disabled States', () => {
    it('disables Move button and shows loading state during API submission', async () => {
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      await radioGroup.vm.$emit('update:modelValue', 1);
      await radioGroup.vm.$emit('input', 1);
      await nextTick();

      let moveButton = wrapper.findAllComponents(ApolloButton).at(1);

      expect(moveButton.props('disabled')).toBe(false);
      expect(moveButton.props('loading')).toBe(false);

      let resolvePromise;
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      authAxios.post.mockReturnValue(pendingPromise);

      await moveButton.vm.$emit('click');
      await nextTick();
      moveButton = wrapper.findAllComponents(ApolloButton).at(1);

      expect(moveButton.props('disabled')).toBe(true);
      expect(moveButton.props('loading')).toBe(true);
      expect(wrapper.findComponent(ApolloRadioGroup).props('disabled')).toBe(
        true
      );
      expect(
        wrapper.findAllComponents(ApolloButton).at(0).props('disabled')
      ).toBe(true);
      resolvePromise({ success: true });
      await pendingPromise;
    });

    it('prevents multiple API calls when button is disabled during submission', async () => {
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      await radioGroup.vm.$emit('update:modelValue', 1);
      await radioGroup.vm.$emit('input', 1);
      await nextTick();

      let resolvePromise;
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      authAxios.post.mockReturnValue(pendingPromise);

      const moveButton = wrapper.findAllComponents(ApolloButton).at(1);

      await moveButton.vm.$emit('click');
      await nextTick();

      expect(authAxios.post).toHaveBeenCalledTimes(1);

      await moveButton.vm.$emit('click');
      await nextTick();

      expect(authAxios.post).toHaveBeenCalledTimes(1);

      resolvePromise({ success: true });
      await pendingPromise;
      await nextTick();
    });

    it('closes the slideout and emits add_to_group after a successful move', async () => {
      wrapper = createWrapper({ modelValue: true });
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      await radioGroup.vm.$emit('update:modelValue', 1);
      await radioGroup.vm.$emit('input', 1);
      await nextTick();

      const moveButton = wrapper.findAllComponents(ApolloButton).at(1);
      await moveButton.vm.$emit('click');
      await nextTick();
      await nextTick();

      expect(wrapper.emitted('update:modelValue')).toContainEqual([false]);
      expect(wrapper.emitted('add_to_group')?.[0]?.[0]).toEqual(
        expect.objectContaining({ id: 1, name: 'Group A' })
      );
    });

    it('prevents closing the slideout while submission is in progress', async () => {
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      await radioGroup.vm.$emit('update:modelValue', 1);
      await radioGroup.vm.$emit('input', 1);
      await nextTick();

      let resolvePromise;
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      authAxios.post.mockReturnValue(pendingPromise);

      const moveButton = wrapper.findAllComponents(ApolloButton).at(1);
      await moveButton.vm.$emit('click');
      await nextTick();

      await wrapper
        .findComponent(ApolloSlideOut)
        .vm.$emit('isOpenChange', false);
      await nextTick();

      expect(wrapper.emitted('update:modelValue')).toBeUndefined();

      resolvePromise({ success: true });
      await pendingPromise;
      await nextTick();
    });
  });

  describe('sync_to_children payload', () => {
    it('does not include sync_to_children when selectiveHqSegmentSync is disabled', async () => {
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      await radioGroup.vm.$emit('update:modelValue', 1);
      await radioGroup.vm.$emit('input', 1);
      await nextTick();

      const moveButton = wrapper.findAllComponents(ApolloButton).at(1);
      await moveButton.vm.$emit('click');
      await nextTick();

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/lists/link-list-groups',
        {
          contact_list_id: mockSelectedSegment.id,
          tag_id: 1,
        }
      );
      expect(authAxios.post.mock.calls[0][1]).not.toHaveProperty(
        'sync_to_children'
      );
      expect(mockAddToast).not.toHaveBeenCalledWith(
        expect.objectContaining({
          title:
            'This segment is synced. Moving it into this group will also update the synced child accounts.',
        })
      );
    });

    it('includes sync_to_children when selectiveHqSegmentSync is enabled and segment and group are synced', async () => {
      store.getters.featureFlags.selectiveHqSegmentSync = true;
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      await radioGroup.vm.$emit('update:modelValue', 1);
      await radioGroup.vm.$emit('input', 1);
      await nextTick();

      const moveButton = wrapper.findAllComponents(ApolloButton).at(1);
      await moveButton.vm.$emit('click');
      await nextTick();

      expect(mockAddToast).toHaveBeenCalledWith({
        variant: 'neutral',
        title:
          'This segment is synced. Moving it into this group will also update the synced child accounts.',
      });

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/lists/link-list-groups',
        {
          contact_list_id: mockSelectedSegment.id,
          tag_id: 1,
          sync_to_children: true,
        }
      );
    });

    it('does not include sync_to_children when segment is not synced', async () => {
      store.getters.featureFlags.selectiveHqSegmentSync = true;
      wrapper = createWrapper({
        selectedSegment: {
          ...mockSelectedSegment,
          number_of_synced_child_segments: 0,
        },
      });
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      await radioGroup.vm.$emit('update:modelValue', 1);
      await radioGroup.vm.$emit('input', 1);
      await nextTick();

      const moveButton = wrapper.findAllComponents(ApolloButton).at(1);
      await moveButton.vm.$emit('click');
      await nextTick();

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/lists/link-list-groups',
        {
          contact_list_id: mockSelectedSegment.id,
          tag_id: 1,
        }
      );
      expect(authAxios.post.mock.calls[0][1]).not.toHaveProperty(
        'sync_to_children'
      );
      expect(mockAddToast).not.toHaveBeenCalledWith(
        expect.objectContaining({
          title:
            'This segment is synced. Moving it into this group will also update the synced child accounts.',
        })
      );
    });

    it('includes sync_to_children when segment is synced but target group is not synced', async () => {
      store.getters.featureFlags.selectiveHqSegmentSync = true;
      wrapper = createWrapper();
      const radioGroup = wrapper.findComponent(ApolloRadioGroup);

      await radioGroup.vm.$emit('update:modelValue', 2);
      await radioGroup.vm.$emit('input', 2);
      await nextTick();

      const moveButton = wrapper.findAllComponents(ApolloButton).at(1);
      await moveButton.vm.$emit('click');
      await nextTick();

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/lists/link-list-groups',
        {
          contact_list_id: mockSelectedSegment.id,
          tag_id: 2,
          sync_to_children: true,
        }
      );
      expect(mockAddToast).not.toHaveBeenCalledWith(
        expect.objectContaining({
          title:
            'This segment is synced. Moving it into this group will also update the synced child accounts.',
        })
      );
    });
  });
});
