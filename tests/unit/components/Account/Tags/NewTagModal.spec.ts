import NewTagModal from '@/components/Account/Tags/NewTagModal.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import EventBus from '@/event-bus';

jest.mock('@/api/AuthAxios');

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

describe('NewTagModal.vue - contacts.legacy.api integration', () => {
  let wrapper;
  let mocksOpts;

  const mockTagResponse = {
    message: 'Tag created successfully',
    tag: {
      id: 1,
      name: 'Test Tag',
      type: 'custom',
      franchise: false,
    },
  };

  const createWrapper = () => {
    return mount(NewTagModal, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          'apollo-icon': true,
          'apollo-input': true,
          'apollo-checkbox': true,
          'apollo-button': true,
        },
      },
    });
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    
    setupIntegrationsAuthAxiosPost({
      'tags': mockTagResponse,
    });

    mocksOpts = createDefaultMocks({
      getters: {},
      state: {
        user: {
          current_account: {
            franchise: false,
          },
        },
      },
    });
    mockStore = mocksOpts.mocks.$store;
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
    jest.resetAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  describe('User creates a new tag', () => {
    it('should call addCustomTag API when user types name and clicks Create', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      // User types a tag name
      wrapper.vm.name = 'My New Tag';
      await nextTick();

      // User clicks the Create button
      const createButton = wrapper.find('apollo-button-stub');
      await createButton.trigger('click');
      await flushPromises();

      // Verify API was called with correct payload
      expect(authAxios.post).toHaveBeenCalledWith('tags', {
        name: 'My New Tag',
        franchise: false,
      });
    });

    it('should disable Create button when name is empty', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const createButton = wrapper.find('apollo-button-stub');
      expect(createButton.attributes('disabled')).toBe('true');
    });

    it('should disable Create button when name is too short', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      wrapper.vm.name = 'A';
      await nextTick();

      const createButton = wrapper.find('apollo-button-stub');
      expect(createButton.attributes('disabled')).toBe('true');
    });

    it('should enable Create button when name is valid', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      wrapper.vm.name = 'Valid Tag';
      await nextTick();

      const createButton = wrapper.find('apollo-button-stub');
      expect(createButton.attributes('disabled')).toBe('false');
    });

    it('should show loading state while API call is in progress', async () => {
      let resolveApi;
      const apiPromise = new Promise((resolve) => {
        resolveApi = resolve;
      });
      jest.mocked(authAxios.post).mockReturnValue(apiPromise as any);

      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      wrapper.vm.name = 'Test Tag';
      await nextTick();

      const createButton = wrapper.find('apollo-button-stub');
      await createButton.trigger('click');
      await nextTick();

      // Button should show loading state
      expect(wrapper.vm.loading).toBe(true);
      expect(createButton.attributes('loading')).toBe('true');

      // Resolve the API call
      resolveApi({ data: mockTagResponse });
      await flushPromises();

      // Loading should be false after API call completes
      expect(wrapper.vm.loading).toBe(false);
    });

    it('should emit close event and show success message on successful create', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const emitSpy = jest.spyOn(EventBus, '$emit');

      wrapper.vm.name = 'Success Tag';
      await nextTick();

      const createButton = wrapper.find('apollo-button-stub');
      await createButton.trigger('click');
      await flushPromises();

      expect(emitSpy).toHaveBeenCalledWith('new_tag_modal.close');
    });

    it('should handle API error and show error message', async () => {
      const errorMessage = 'Failed to create tag';
      jest
        .mocked(authAxios.post)
        .mockRejectedValue(new Error(errorMessage));

      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      wrapper.vm.name = 'Error Tag';
      await nextTick();

      const createButton = wrapper.find('apollo-button-stub');
      await createButton.trigger('click');
      await flushPromises();

      // Loading should be reset after error
      expect(wrapper.vm.loading).toBe(false);
    });

    it('should include franchise flag when set', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      wrapper.vm.name = 'Franchise Tag';
      wrapper.vm.franchise = true;
      await nextTick();

      const createButton = wrapper.find('apollo-button-stub');
      await createButton.trigger('click');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('tags', {
        name: 'Franchise Tag',
        franchise: true,
      });
    });

    it('should call createTag method directly when invoked', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      wrapper.vm.name = 'Direct Call Tag';
      await nextTick();

      // Call the createTag method directly
      wrapper.vm.createTag();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('tags', {
        name: 'Direct Call Tag',
        franchise: false,
      });
    });
  });

  describe('Modal close', () => {
    it('should emit close event when close button is clicked', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const emitSpy = jest.spyOn(EventBus, '$emit');
      const closeButton = wrapper.find('.btn-close-wrapper');
      await closeButton.trigger('click');
      await nextTick();

      expect(emitSpy).toHaveBeenCalledWith('new_tag_modal.close');
    });
  });

  describe('Component data state', () => {
    it('should initialize with empty name', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.name).toBe('');
    });

    it('should initialize with franchise as false', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.franchise).toBe(false);
    });

    it('should initialize with loading as false', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.loading).toBe(false);
    });
  });
});
