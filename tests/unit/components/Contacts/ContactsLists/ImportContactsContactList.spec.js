import authAxios from '@/api/AuthAxios';
import ImportContactsContactList from '@/components/Contacts/ContactLists/ImportContactsContactList.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('ImportContactsContactList.vue - contacts.legacy.api integration', () => {
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.mocked(authAxios.get).mockImplementation((url) => {
      if (url === 'contacts/lists/list-uuid-1') {
        return Promise.resolve(
          createAuthAxiosResponse({
            contact_list: { id: 55, name: 'Test List', uuid: 'list-uuid-1' },
          })
        );
      }
      return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
    });
    jest.mocked(authAxios.post).mockImplementation((url) => {
      if (url === 'contacts/lists/add-contact') {
        return Promise.resolve(
          createAuthAxiosResponse({ message: 'Contact added to list' })
        );
      }
      if (url === 'contacts/lists/upload') {
        return Promise.resolve(
          createAuthAxiosResponse({ message: 'Upload complete' })
        );
      }
      return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const createWrapper = async () => {
    const wrapper = mount(ImportContactsContactList, {
      propsData: { uuid: 'list-uuid-1' },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          BBLoader: true,
        },
      },
    });
    await flushPromises();
    wrapper.vm.contact_list = {
      id: 55,
      name: 'Test List',
      uuid: 'list-uuid-1',
    };
    return wrapper;
  };

  it('adds a single contact to the list via addContactContactList', async () => {
    const wrapper = await createWrapper();
    wrapper.vm.one_off = {
      email: 'new@example.com',
      first_name: 'New',
      last_name: 'Contact',
    };
    wrapper.vm.v$.$error = false;
    wrapper.vm.v$.$invalid = false;

    wrapper.vm.addContact();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('contacts/lists/add-contact', {
      contact_list_id: 55,
      email: 'new@example.com',
      first_name: 'New',
      last_name: 'Contact',
    });
    wrapper.unmount();
  });

  it('uploads contacts to the list via uploadContactsContactList', async () => {
    const wrapper = await createWrapper();
    const file = new File(['email,first_name\na@b.com,A'], 'contacts.csv', {
      type: 'text/csv',
    });
    wrapper.vm.file = file;
    wrapper.vm.$refs.csv_file_name = { innerHTML: '' };

    const button = document.createElement('button');
    wrapper.vm.upload({ target: button });
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'contacts/lists/upload',
      expect.any(FormData)
    );
    wrapper.unmount();
  });
});
