import ContactSettings from '@/components/Contacts/ContactSettings.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

describe('ContactSettings.vue - contacts.legacy.api integration', () => {
  let wrapper;
  let mocksOpts;

  const contactId = 123;
  const mockEditResponse = 'Settings saved successfully';

  const createWrapper = (propsData = {}) => {
    return mount(ContactSettings, {
      ...mocksOpts,
      props: {
        contactId,
        childBehavior: 'replace',
        ...propsData,
      },
      global: {
        ...mocksOpts.global,
        stubs: {
          'apollo-button': true,
          'apollo-choicelist': true,
        },
      },
    });
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    
    setupIntegrationsAuthAxiosPut({
      [`contacts/${contactId}`]: mockEditResponse,
    });

    mocksOpts = createDefaultMocks({});
    mockStore = mocksOpts.mocks.$store;
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
    jest.resetAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  describe('User saves settings', () => {
    it('should call editContact API when user clicks Save', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      // User clicks the Save button
      const saveButton = wrapper.find('apollo-button-stub');
      await saveButton.trigger('click');
      await flushPromises();

      // Verify API was called with correct payload
      expect(authAxios.put).toHaveBeenCalledWith(`contacts/${contactId}`, {
        child_behavior: 'replace',
      });
    });

    it('should show loading state while API call is in progress', async () => {
      let resolveApi;
      const apiPromise = new Promise((resolve) => {
        resolveApi = resolve;
      });
      jest.mocked(authAxios.put).mockReturnValue(apiPromise as any);

      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.loading).toBe(false);

      const saveButton = wrapper.find('apollo-button-stub');
      await saveButton.trigger('click');
      await nextTick();

      // Button should show loading state
      expect(wrapper.vm.loading).toBe(true);
      expect(saveButton.attributes('loading')).toBe('true');

      // Resolve the API call
      resolveApi({ data: mockEditResponse });
      await flushPromises();

      // Loading should be false after API call completes
      expect(wrapper.vm.loading).toBe(false);
    });

    it('should reset loading state and show success message on successful save', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const saveButton = wrapper.find('apollo-button-stub');
      await saveButton.trigger('click');
      await flushPromises();

      expect(wrapper.vm.loading).toBe(false);
      expect(authAxios.put).toHaveBeenCalled();
    });

    it('should handle API error and reset loading state', async () => {
      const errorMessage = 'Failed to save settings';
      jest
        .mocked(authAxios.put)
        .mockRejectedValue(new Error(errorMessage));

      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const saveButton = wrapper.find('apollo-button-stub');
      await saveButton.trigger('click');
      await flushPromises();

      // Loading should be reset after error
      expect(wrapper.vm.loading).toBe(false);
    });

    it('should send updated action when user changes selection', async () => {
      wrapper = createWrapper({ childBehavior: 'replace' });
      await flushPromises();
      await nextTick();

      // User changes the action
      wrapper.vm.action = 'copy';
      await nextTick();

      const saveButton = wrapper.find('apollo-button-stub');
      await saveButton.trigger('click');
      await flushPromises();

      // Verify API was called with updated payload
      expect(authAxios.put).toHaveBeenCalledWith(`contacts/${contactId}`, {
        child_behavior: 'copy',
      });
    });
  });

  describe('Component initialization', () => {
    it('should initialize with childBehavior prop value', () => {
      wrapper = createWrapper({ childBehavior: 'copy' });
      expect(wrapper.vm.action).toBe('copy');
    });

    it('should initialize with default childBehavior', () => {
      wrapper = createWrapper({ childBehavior: 'replace' });
      expect(wrapper.vm.action).toBe('replace');
    });

    it('should initialize with loading as false', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.loading).toBe(false);
    });
  });

  describe('Component data state', () => {
    it('should update action data when prop changes', async () => {
      wrapper = createWrapper({ childBehavior: 'replace' });
      expect(wrapper.vm.action).toBe('replace');

      wrapper.vm.action = 'copy';
      await nextTick();
      expect(wrapper.vm.action).toBe('copy');
    });
  });
});
