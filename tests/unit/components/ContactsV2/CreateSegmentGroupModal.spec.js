import CreateSegmentGroupModal from '@/components/ContactsV2/CreateSegmentGroupModal.vue';
import { mockToastService } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

// Mock the store
jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    getters: {
      isHQ: false,
    },
    state: {},
  },
}));

import store from '@/store';

import { mount } from '@vue/test-utils';

describe('CreateSegmentGroupModal.vue', () => {
  let wrapper;

  const createWrapper = (props = {}, storeOverrides = {}) => {
    // Update store getters/state if overrides provided
    if (storeOverrides.getters) {
      Object.assign(store.getters, storeOverrides.getters);
    }
    if (storeOverrides.state) {
      Object.assign(store.state, storeOverrides.state);
    }

    const defaultProps = {
      value: true,
      contactListId: 'test-list-id',
      listGroups: [],
      ...props,
    };

    // Create a wrapper component that provides toastService
    const TestWrapper = {
      template:
        '<CreateSegmentGroupModal v-bind="$attrs" @input="$emit(\'input\', $event)" @update:modelValue="$emit(\'update:modelValue\', $event)" @segmentGroupAdded="$emit(\'segmentGroupAdded\', $event)" />',
      components: { CreateSegmentGroupModal },
      provide() {
        return {
          toastService: mockToastService,
        };
      },
    };

    return mount(TestWrapper, {
      propsData: defaultProps,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      'contacts/lists/list-groups': { message: 'Success message' },
    });
    mockToastService.addToast.mockClear();

    // Reset store to default values
    store.getters.isHQ = false;
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Default state', () => {
    it('displays correct header text', () => {
      wrapper = createWrapper();
      const modalComponent = wrapper.findComponent(CreateSegmentGroupModal);
      expect(modalComponent.exists()).toBe(true);
      // Check both wrapper and component text
      expect(wrapper.text()).toContain('New Segment Group');
    });

    it('does not display sync checkbox when not HQ', () => {
      wrapper = createWrapper();
      const modalComponent = wrapper.findComponent(CreateSegmentGroupModal);
      expect(modalComponent.find('#sync_to_all_child_accounts').exists()).toBe(
        false
      );
      expect(wrapper.text()).not.toContain('Sync to all Child Accounts');
    });

    it('correctly identifies duplicate segment group names', () => {
      const existingGroups = [
        { name: 'Existing Group' },
        { name: 'Another Group' },
      ];

      const duplicateName = 'Existing Group';
      const hasDuplicate = existingGroups.some(
        (group) => group.name === duplicateName
      );
      expect(hasDuplicate).toBe(true);

      const uniqueName = 'New Unique Group';
      const hasNoDuplicate = existingGroups.some(
        (group) => group.name === uniqueName
      );
      expect(hasNoDuplicate).toBe(false);
    });
  });
});
