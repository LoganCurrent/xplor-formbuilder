import { shallowMount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import AddContacts from '@/components/Contacts/AddContacts/AddContacts.vue';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('AddContacts.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      contacts: {
        message: 'Contact added successfully!',
        toast_type: 'success',
      },
      'contacts/upload': { message: 'Contacts uploaded successfully!' },
    });
    mocksOpts = createDefaultMocks();
    wrapper = shallowMount(AddContacts, {
      ...mocksOpts,
    });
    jest.clearAllMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('adds a contact and displays a toast success message and redirects', async () => {
    await wrapper.setData({
      one_off: {
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
      },
    });

    await wrapper.find('.xpl-button--primary:not([disabled])').trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('contacts', {
      email: 'test@example.com',
      first_name: 'John',
      last_name: 'Doe',
      type: 'new',
    });

    expect(EventBus.$emit).toHaveBeenCalledWith('contacts.segments.refresh');
    expect(EventBus.$emit).toHaveBeenCalledWith('contacts.all_contacts');
  });

  it('adds an existing contact and displays a toast warning message and should not redirect', async () => {
    jest.mocked(authAxios.post).mockResolvedValueOnce({
      data: {
        message: 'some warning message',
        toast_type: 'warning',
      },
      status: 200,
      statusText: 'OK',
      headers: {},
      config: {},
    });

    await wrapper.setData({
      one_off: {
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
      },
    });

    await wrapper.find('.xpl-button--primary:not([disabled])').trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('contacts', {
      email: 'test@example.com',
      first_name: 'John',
      last_name: 'Doe',
      type: 'new',
    });

    expect(EventBus.$emit).toHaveBeenCalledTimes(0);
  });

  it('should emit contacts.segments.refresh after successfully adding a contact', async () => {
    await wrapper.setData({
      one_off: {
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
      },
    });

    await wrapper.find('.xpl-button--primary:not([disabled])').trigger('click');
    await flushPromises();

    expect(EventBus.$emit).toHaveBeenCalledWith('contacts.segments.refresh');
  });

  it('should emit contacts.segments.refresh after successfully uploading CSV contacts', async () => {
    const mockFile = new File([''], 'test.csv', { type: 'text/csv' });
    await wrapper.setData({ check: true });
    wrapper.vm.file = mockFile;

    const mockTarget = {
      disabled: false,
      innerHTML: '',
    };

    await wrapper.vm.upload({ target: mockTarget });
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'contacts/upload',
      expect.any(FormData)
    );
    expect(EventBus.$emit).toHaveBeenCalledWith('contacts.segments.refresh');
  });
});
