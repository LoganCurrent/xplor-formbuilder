import authAxios from '@/api/AuthAxios';
import ContactDetail from '@/components/Contacts/ContactDetail.vue';
import TIMELINE_FILTERS from '@/components/Contacts/ContactDetail/timelineFilterValues.js';
import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const mockUuid = 'contact-uuid-123';
const mockContact = {
  id: 42,
  uuid: mockUuid,
  gender: 'female',
  first_name: 'Jane',
  last_name: 'Doe',
  email: 'jane@example.com',
  created_at: '2024-01-01T00:00:00Z',
  events: [],
  tags: [{ id: 1, name: 'VIP', uuid: 'tag-uuid-1', type: 'custom' }],
  account_id: 1,
  contact_lists: [],
  brandbot_phone: '+15555551234',
  unsubscribed_at: null,
  unsubscribed_sms_at: null,
  mobile_phone: '+15555551234',
  hide_email: false,
  source: 'brandbot',
};

function setupContactDetailAuthAxios() {
  resetIntegrationsAuthAxiosMocks();

  jest.mocked(authAxios.get).mockImplementation((url) => {
    if (url.startsWith(`contacts/${mockUuid}`)) {
      return Promise.resolve(createAuthAxiosResponse({ contact: mockContact }));
    }
    if (url === 'tags?type=custom') {
      return Promise.resolve(
        createAuthAxiosResponse({ tags: mockContact.tags })
      );
    }
    if (url.startsWith(`contacts/${mockUuid}/email/`)) {
      return Promise.resolve(
        createAuthAxiosResponse({ stats: { opened: 1, clicked: 0 } })
      );
    }
    return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
  });

  jest.mocked(authAxios.post).mockImplementation((url, body?: unknown) => {
    if (url === 'contacts/note/edit') {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Note updated' })
      );
    }
    if (url === 'contacts/tags') {
      return Promise.resolve(
        createAuthAxiosResponse({
          message: 'Tag added',
          tags: [
            ...mockContact.tags,
            { id: 5, name: 'New Tag', uuid: 'new-tag-uuid', type: 'custom' },
          ],
        })
      );
    }
    if (url === 'tags') {
      const payload = body as { name?: string } | undefined;
      return Promise.resolve(
        createAuthAxiosResponse({ tag: { id: 99, name: payload?.name } })
      );
    }
    return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
  });

  jest.mocked(authAxios.put).mockImplementation((url) => {
    if (url === `contacts/validate-phone/${mockContact.id}`) {
      return Promise.resolve(createAuthAxiosResponse('Phone validated'));
    }
    if (url === `contacts/send-optin/${mockContact.id}`) {
      return Promise.resolve(createAuthAxiosResponse('Opt-in email sent'));
    }
    return Promise.reject(new Error(`Unexpected authAxios.put: ${url}`));
  });

  jest.mocked(authAxios.delete).mockImplementation((url) => {
    if (url === `contacts/note/99`) {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Note deleted' })
      );
    }
    if (url === `contacts/tags/tag-uuid-1`) {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Tag removed' })
      );
    }
    if (url === `contacts/${mockUuid}`) {
      return Promise.resolve(createAuthAxiosResponse({ message: 'Archived' }));
    }
    return Promise.reject(new Error(`Unexpected authAxios.delete: ${url}`));
  });
}

describe('ContactDetail.vue - contacts.legacy.api focused coverage', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(async () => {
    global.confirm = jest.fn(() => true);
    setupContactDetailAuthAxios();
    mocksOpts = createDefaultMocks();

    wrapper = shallowMount(ContactDetail, {
      props: { uuid: mockUuid },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ActiveAutomations: true,
          AddNote: true,
          AddToFunnel: true,
          ContactSettings: true,
          Documents: true,
          SendEmail: true,
          SMSChat: true,
          Tags: true,
        },
      },
    });
    await flushPromises();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    wrapper?.unmount();
    wrapper = null;
  });

  it('fetches contact on mount via getContact', () => {
    expect(authAxios.get).toHaveBeenCalledWith(
      `contacts/${mockUuid}?offset=50`
    );
    expect(wrapper.vm.contact.first_name).toBe('Jane');
  });

  it('includes encoded filters in getContact when timeline filters are active', async () => {
    const notesFilter = TIMELINE_FILTERS.find(
      (filter) => filter.value === 'notes'
    );

    jest.mocked(authAxios.get).mockClear();
    wrapper.vm.selectedFilters = [notesFilter];
    wrapper.vm.fetchContact();
    await flushPromises();

    const encodedFilters = encodeURIComponent(JSON.stringify(['note']));
    expect(authAxios.get).toHaveBeenCalledWith(
      `contacts/${mockUuid}?offset=50&filters=${encodedFilters}`
    );
  });

  it('edits a contact note via editContactNote', async () => {
    const noteItem = {
      metadata: { note_id: 10 },
      note: 'Updated note text',
    };

    wrapper.vm.editNote(noteItem);
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('contacts/note/edit', {
      note_id: 10,
      contact_id: mockContact.id,
      note: 'Updated note text',
    });
  });

  it('deletes a contact note via deleteContactNote', async () => {
    wrapper.vm.deleteNote({ metadata: { note_id: 99 } });
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith('contacts/note/99');
  });

  it('adds a contact custom tag via addContactCustomTag', async () => {
    wrapper.vm.chooseTag({ id: 5, name: 'New Tag', type: 'custom' });
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('contacts/tags', {
      contact_id: mockContact.id,
      tag_id: 5,
    });
  });

  it('removes a contact custom tag via removeContactCustomTag', async () => {
    wrapper.vm.removeTag({ uuid: 'tag-uuid-1', name: 'VIP' });
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith('contacts/tags/tag-uuid-1');
  });

  it('archives contact via deleteContact', async () => {
    wrapper.vm.deleteContact();
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith(`contacts/${mockUuid}`);
  });

  it('validates phone number via validatePhoneNumber', async () => {
    wrapper.vm.validatePhone();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      `contacts/validate-phone/${mockContact.id}`
    );
  });

  it('sends opt-in email via sendOptinEmail', async () => {
    wrapper.vm.optinEmail();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      `contacts/send-optin/${mockContact.id}`
    );
  });

  it('loads email performance stats via contactEmailPerformance', async () => {
    const emailItem = {
      type: 'email',
      metadata: { uuid: 'email-type-uuid' },
    };

    wrapper.vm.toggleDrawer(emailItem);
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      `contacts/${mockUuid}/email/email-type-uuid/stats`
    );
  });

  it('creates a custom tag via addCustomTag', async () => {
    wrapper.vm.createTag('Brand Tag');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'tags',
      expect.objectContaining({
        type: 'brandbot',
        name: 'Brand Tag',
      })
    );
  });
});
