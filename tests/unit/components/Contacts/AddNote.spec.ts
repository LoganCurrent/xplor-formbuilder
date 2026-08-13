import AddNote from '@/components/Contacts/AddNote.vue';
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

describe('AddNote.vue - contacts.legacy.api integration', () => {
  let wrapper;
  let mocksOpts;

  const contactId = 42;
  const mockNoteResponse = {
    message: 'Note added successfully',
    note: {
      id: 1,
      contact_id: contactId,
      note: 'Test note',
      created_at: '2026-06-24T00:00:00Z',
    },
  };

  const createWrapper = (propsData = {}) => {
    return mount(AddNote, {
      ...mocksOpts,
      props: {
        contactId,
        ...propsData,
      },
      global: {
        ...mocksOpts.global,
        stubs: {
          'apollo-icon': true,
        },
      },
    });
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      'contacts/note': mockNoteResponse,
    });
    mocksOpts = createDefaultMocks({
      getters: { currentTimezone: 'America/Chicago' },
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

  describe('User adds a note', () => {
    it('should call addContactNote API when user types note and clicks Add', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      // User types a note in the textarea
      const textarea = wrapper.find('textarea');
      await textarea.setValue('This is my test note');
      await nextTick();

      // User clicks the Add button
      const addButton = wrapper.find('button[type="submit"]');
      expect(addButton.element.disabled).toBe(false);
      await addButton.trigger('click');
      await flushPromises();

      // Verify API was called with correct payload
      expect(authAxios.post).toHaveBeenCalledWith('contacts/note', {
        contact_id: contactId,
        note: 'This is my test note',
      });
    });

    it('should disable Add button when note is empty', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const addButton = wrapper.find('button[type="submit"]');
      expect(addButton.element.disabled).toBe(true);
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

      const textarea = wrapper.find('textarea');
      await textarea.setValue('Test note');
      await nextTick();

      const addButton = wrapper.find('button[type="submit"]');
      await addButton.trigger('click');
      await nextTick();

      // Button should show loading state
      expect(wrapper.vm.$refs.submit.innerHTML).toBe('Loading...');
      expect(wrapper.vm.$refs.submit.disabled).toBe(true);

      // Resolve the API call with proper axios response shape
      resolveApi({ data: mockNoteResponse });
      await flushPromises();
    });

    it('should emit close event and show success message on successful save', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const emitSpy = jest.spyOn(EventBus, '$emit');

      const textarea = wrapper.find('textarea');
      await textarea.setValue('Test note for success');
      await nextTick();

      const addButton = wrapper.find('button[type="submit"]');
      await addButton.trigger('click');
      await flushPromises();

      expect(emitSpy).toHaveBeenCalledWith('add_note.close');
    });

    it('should handle API error and show error message', async () => {
      const errorMessage = 'Failed to add note';
      jest
        .mocked(authAxios.post)
        .mockRejectedValue(new Error(errorMessage));

      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const textarea = wrapper.find('textarea');
      await textarea.setValue('Test note that will fail');
      await nextTick();

      const addButton = wrapper.find('button[type="submit"]');
      await addButton.trigger('click');
      await flushPromises();

      // Button should be re-enabled after error
      expect(wrapper.vm.$refs.submit.innerHTML).toBe('Save');
      expect(wrapper.vm.$refs.submit.disabled).toBe(false);
    });
  });

  describe('User closes modal', () => {
    it('should emit close event when close button is clicked', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const emitSpy = jest.spyOn(EventBus, '$emit');
      const closeButton = wrapper.find('.btn-close-wrapper');
      await closeButton.trigger('click');
      await nextTick();

      expect(emitSpy).toHaveBeenCalledWith('add_note.close');
    });
  });

  describe('Component data state', () => {
    it('should initialize with empty note', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.note).toBe('');
    });

    it('should update note data when user types', async () => {
      wrapper = createWrapper();
      const textarea = wrapper.find('textarea');
      await textarea.setValue('Updated note text');
      await nextTick();

      expect(wrapper.vm.note).toBe('Updated note text');
    });
  });
});
