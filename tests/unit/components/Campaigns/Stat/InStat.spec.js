import authAxios from '@/api/AuthAxios';
import ActionToolbar from '@/components/Campaigns/Campaign/Shared/ActionToolbar.vue';
import ContactsTable from '@/components/Campaigns/Campaign/Shared/Table.vue';
import InStat from '@/components/Campaigns/Campaign/Stats/InStat.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/utils/filters', () => ({
  humanDate: (date) => date,
}));
describe('InStat.vue', () => {
  let mocksOpts;
  let mockContactsResponse;

  beforeEach(() => {
    jest.clearAllMocks();
    mockContactsResponse = {
      contacts: {
        current_page: 1,
        data: [
          {
            id: 664972479,
            uuid: '774176a1-9c31-4856-84a6-0648460d5e6a',
            email: 'lisaceciliapark@gmail.com',
            first_name: 'Lisa',
            last_name: 'Park',
            unsubscribed_at: null,
            unsubscribed_sms_at: '2023-04-07 20:32:01',
            enrolled_at: '2021-10-14 20:55:57',
          },
          {
            id: 664972670,
            uuid: 'c6993e95-01df-407a-be15-50bc95b84aaa',
            email: 'ilona-barran@shaw.ca',
            first_name: 'Ilona',
            last_name: 'Barran',
            unsubscribed_at: '2021-08-29 15:59:24',
            unsubscribed_sms_at: '2021-07-29 17:03:48',
            enrolled_at: '2022-12-18 09:06:06',
          },
        ],
        from: 1,
        last_page: 5,
        next_page_url: null,
        per_page: 20,
        prev_page_url: null,
        to: 1,
        total: 1,
      },
    };

    mocksOpts = createDefaultMocks();

    resetIntegrationsAuthAxiosMocks();
    jest.mocked(authAxios.get).mockImplementation((url) => {
      if (/^contacts\/[^/]+\/campaigns\/[^/]+\/events$/.test(url)) {
        return Promise.resolve(createAuthAxiosResponse({}));
      }
      if (/^campaigns\/[^/]+\/enrolled-contacts$/.test(url)) {
        return Promise.resolve(createAuthAxiosResponse(mockContactsResponse));
      }
      return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
    });
    setupIntegrationsAuthAxiosPost({
      'campaigns/*/delete-contacts': {
        message: 'Contacts removed from campaign successfully',
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.useRealTimers();
    jest.clearAllTimers();
  });

  function mountComponent({ enableRemoveFromCampaign = false } = {}) {
    mocksOpts.mocks.$store.getters.featureFlags.enableRemoveFromCampaign =
      enableRemoveFromCampaign;

    return mount(InStat, {
      stubs: [
        'router-link',
        'contacts-table',
        'xpl-pagination',
        'xpl-dynamic-table',
        'xpl-table-header',
        'xpl-table-header-cell',
        'xpl-dynamic-table-row',
        'xpl-dynamic-table-cell',
        'xpl-checkbox',
        'xpl-button',
        'xpl-icon',
        'xpl-toolbar',
        'xpl-radio',
      ],
      ...mocksOpts,
      propsData: {
        campaign: {
          id: 88234,
          uuid: 'bb6bafe7-f37d-40fc-9c06-fcafc08efd3a',
          name: 'Test Campaign',
        },
      },
    });
  }

  it('loads enrolled contacts via authAxios on mount', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/enrolled-contacts',
      {
        params: {
          page: 0,
          query: '',
          limit: expect.any(Number),
        },
      }
    );
    expect(wrapper.vm.contacts.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          email: 'lisaceciliapark@gmail.com',
          first_name: 'Lisa',
        }),
      ])
    );
  });

  it('Renders properly', async () => {
    const wrapper = mountComponent();
    expect(wrapper.find('.stats-header').exists()).toBe(true);
    await flushPromises();
    expect(wrapper.findComponent(ContactsTable).exists()).toBe(true);
    expect(wrapper.findComponent(ActionToolbar).exists()).toBe(true);
    expect(wrapper.find('.datatable').exists()).toBe(false);
  });

  it('Handles search functionality with default perPageLimit', async () => {
    jest.useFakeTimers();

    const wrapper = mountComponent();
    await flushPromises();
    await nextTick();

    wrapper.vm.query = 'Lisa';
    await nextTick();

    jest.advanceTimersByTime(1000);
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/enrolled-contacts',
      {
        params: {
          page: 0,
          query: 'Lisa',
          limit: 10,
        },
      }
    );

    jest.useRealTimers();
  });

  it('Handles pagination with default perPageLimit', async () => {
    const wrapper = mountComponent();
    await flushPromises();
    await wrapper.vm.onPageChange({ detail: 2 });
    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/enrolled-contacts',
      {
        params: {
          page: 2,
          query: '',
          limit: 10,
        },
      }
    );
  });

  it('Handles contact deletion via authAxios when deleteFromCampaign runs', async () => {
    global.confirm = jest.fn(() => true);
    const wrapper = mountComponent({ enableRemoveFromCampaign: true });
    await flushPromises();

    wrapper.vm.allSelectedContacts = [664972479];
    await wrapper.vm.deleteFromCampaign(false);
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'campaigns/88234/delete-contacts',
      {
        contact_ids: [664972479],
        permanently_remove: false,
      }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Contacts removed from campaign successfully',
    });
    expect(wrapper.vm.allSelectedContacts).toEqual([]);
  });

  it('Computes tableRows correctly', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    const expectedRows = [
      {
        email: 'lisaceciliapark@gmail.com',
        email_subscription: 'Subscribed',
        enrolled_at: '2021-10-14 20:55:57',
        first_name: 'Lisa',
        id: 664972479,
        last_name: 'Park',
        name: 'Lisa Park',
        sms_subscription: 'Unsubscribed',
        unsubscribed_at: null,
        unsubscribed_sms_at: '2023-04-07 20:32:01',
        uuid: '774176a1-9c31-4856-84a6-0648460d5e6a',
      },
      {
        email: 'ilona-barran@shaw.ca',
        email_subscription: 'Unsubscribed',
        enrolled_at: '2022-12-18 09:06:06',
        first_name: 'Ilona',
        id: 664972670,
        last_name: 'Barran',
        name: 'Ilona Barran',
        sms_subscription: 'Unsubscribed',
        unsubscribed_at: '2021-08-29 15:59:24',
        unsubscribed_sms_at: '2021-07-29 17:03:48',
        uuid: 'c6993e95-01df-407a-be15-50bc95b84aaa',
      },
    ];

    expect(wrapper.vm.tableRows).toEqual(expectedRows);
  });

  it('Shows action toolbar when contacts are selected', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    expect(wrapper.vm.showActionBar).toBe(false);

    wrapper.vm.allSelectedContacts = [664972479];
    expect(wrapper.vm.showActionBar).toBe(true);

    wrapper.vm.allSelectedContacts = [];
    expect(wrapper.vm.showActionBar).toBe(false);
  });

  it('Handles contact activity display', async () => {
    const wrapper = mountComponent();
    await flushPromises();

    await wrapper.vm.openContactActivity(wrapper.vm.contacts.data[0]);
    expect(wrapper.vm.show_contact_activity).toBe(true);
    expect(wrapper.vm.selectedContact).toEqual(wrapper.vm.contacts.data[0]);
  });

  it('Shows DND tags v1', async () => {
    mockContactsResponse.contacts.data[0].dnd_on = true;
    mockContactsResponse.contacts.data[1].dnd_on = false;

    resetIntegrationsAuthAxiosMocks();
    jest.mocked(authAxios.get).mockImplementation((url) => {
      if (/^contacts\/[^/]+\/campaigns\/[^/]+\/events$/.test(url)) {
        return Promise.resolve(createAuthAxiosResponse({}));
      }
      if (/^campaigns\/[^/]+\/enrolled-contacts$/.test(url)) {
        return Promise.resolve(createAuthAxiosResponse(mockContactsResponse));
      }
      return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
    });

    const wrapper = mountComponent();
    await flushPromises();

    await nextTick();

    const getTestIdByContact = (contact) =>
      `[data-testid="table-cell-tag:dnd:${contact.id}"]`;

    const { data: contacts } = mockContactsResponse.contacts;

    expect(wrapper.find(getTestIdByContact(contacts[0])).exists()).toBe(true);
    expect(wrapper.find(getTestIdByContact(contacts[1])).exists()).toBe(false);
  });

  it('renders SearchBar when both DND feature flags are enabled', async () => {
    const wrapper = mountComponent();
    await flushPromises();
    expect(wrapper.findComponent({ name: 'SearchBar' }).exists()).toBe(true);
  });

  it('calls fetchContacts with correct parameters when searchContacts is called', async () => {
    jest.useFakeTimers();

    const wrapper = mountComponent();
    await flushPromises();

    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');
    wrapper.vm.query = 'test search';

    await wrapper.vm.searchContacts();

    jest.advanceTimersByTime(1000);
    await flushPromises();

    expect(fetchSpy).toHaveBeenCalledWith(0, 'test search');

    jest.useRealTimers();
  });

  it('Shows name as url', async () => {
    const wrapper = mountComponent();
    await flushPromises();
    await nextTick();

    const getTestIdByContact = (contact) =>
      `[data-testid="table-cell-url-name-${contact.id}"]`;

    const { data: contacts } = mockContactsResponse.contacts;

    expect(wrapper.find(getTestIdByContact(contacts[0])).exists()).toBe(true);
    expect(wrapper.find(getTestIdByContact(contacts[1])).exists()).toBe(true);
  });
});
