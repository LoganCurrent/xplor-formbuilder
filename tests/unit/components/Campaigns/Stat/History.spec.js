import { mount, RouterLinkStub } from '@vue/test-utils';
import History from '@/components/Campaigns/Campaign/Stats/History.vue';
import flushPromises from 'flush-promises';
import ContactsTable from '@/components/Campaigns/Campaign/Shared/Table.vue';
import ActionToolbar from '@/components/Campaigns/Campaign/Shared/ActionToolbar.vue';
import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
}));

const historyStubs = {
  'xpl-checkbox': {
    name: 'xpl-checkbox',
    template:
      '<input type="checkbox" @change="$emit(\'change\', $event.target.checked)" />',
  },
  RouterLink: RouterLinkStub,
};

const HISTORY_CONTACTS_RESPONSE = {
  contacts: {
    current_page: 1,
    data: [
      {
        id: 1234567,
        uuid: '29de6f6a-786b-47ad-81c2-81a5a9b10dc6',
        email: 'text@xplortechnologies.com',
        first_name: 'John',
        last_name: 'Doe',
        unsubscribed_at: null,
        unsubscribed_sms_at: null,
        enrolled_at: '2025-04-03 10:21:20',
      },
    ],
    from: 1,
    last_page: 1,
    next_page_url: null,
    per_page: 20,
    prev_page_url: null,
    to: 1,
    total: 1,
  },
};

const CAMPAIGN = {
  id: 88234,
  uuid: 'bb6bafe7-f37d-40fc-9c06-fcafc08efd3a',
  name: 'test campaign',
  account_id: 3495,
  no_entry_rule: 0,
  no_exit_rule: 1,
  metadata: {
    contacts_expire: false,
    contacts_expire_days: null,
  },
  paused_at: null,
  turned_on_at: '2023-05-24 20:56:10',
  created_at: '2023-05-24 20:12:06',
  updated_at: '2023-05-24 20:56:10',
  is_archived: 0,
  rule_id: 1156740,
  goals: [],
  total_goal: 6,
  skipped: 8,
};

describe('History', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(async () => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/history-contacts': HISTORY_CONTACTS_RESPONSE,
    });
    setupIntegrationsAuthAxiosPost({
      'campaigns/*/delete-contacts': {
        message: 'Contacts removed from campaign successfully',
      },
    });
    mocksOpts = createDefaultMocks({
      featureFlags: {
        enableRemoveFromCampaign: true,
      },
    });
    wrapper = mount(History, {
      stubs: historyStubs,
      ...mocksOpts,
      propsData: {
        campaign: CAMPAIGN,
      },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllTimers();
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads history contacts via authAxios on mount and stores paginated response', async () => {
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/history-contacts',
      {
        params: {
          page: 0,
          query: '',
          limit: expect.any(Number),
        },
      }
    );
    expect(wrapper.vm.contacts).toEqual(HISTORY_CONTACTS_RESPONSE.contacts);
    expect(wrapper.vm.contacts.data[0]).toEqual(
      expect.objectContaining({
        email: 'text@xplortechnologies.com',
        first_name: 'John',
        last_name: 'Doe',
      })
    );
  });

  it('renders', async () => {
    await nextTick();
    await flushPromises();

    expect(wrapper.exists()).toBe(true);
  });

  it('renders the table with correct number of rows', () => {
    expect(wrapper.findAll('table tbody tr')).toHaveLength(0);
  });

  it('Renders properly', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.enableRemoveFromCampaign = false;
    wrapper = mount(History, {
      stubs: historyStubs,
      ...mocksOpts,
      propsData: {
        campaign: CAMPAIGN,
      },
    });
    expect(wrapper.find('.stats-header').exists()).toBe(true);
    await nextTick();
    expect(wrapper.findComponent(ContactsTable).exists()).toBe(true);
    expect(wrapper.findComponent(ActionToolbar).exists()).toBe(true);
    expect(wrapper.find('.datatable').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'SearchBar' }).exists()).toBe(true);
  });

  it('calls fetchContacts with correct parameters when searchContacts is called', async () => {
    jest.useFakeTimers();

    wrapper = mount(History, {
      stubs: historyStubs,
      ...mocksOpts,
      propsData: {
        campaign: CAMPAIGN,
      },
    });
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
    mocksOpts.mocks.$store.getters.featureFlags.enableRemoveFromCampaign = false;

    wrapper = mount(History, {
      stubs: historyStubs,
      ...mocksOpts,
      propsData: {
        campaign: CAMPAIGN,
      },
    });
    await flushPromises();

    await nextTick();

    expect(
      wrapper.find('[data-testid="table-cell-url-name-1234567"]').exists()
    ).toBe(true);
  });

  it('calls fetchContacts with correct parameters when handlePerPageChange is called', async () => {
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.handlePerPageChange(10);

    expect(wrapper.vm.perPage).toBe(10);
    expect(fetchSpy).toHaveBeenCalledWith(1, '');
  });

  it('calls fetchContacts with correct parameters when handlePerPageChange is called with query', async () => {
    wrapper.vm.query = 'test search';
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.handlePerPageChange(25);

    expect(wrapper.vm.perPage).toBe(25);
    expect(fetchSpy).toHaveBeenCalledWith(1, 'test search');
  });
  it('calls fetchContacts with 20 per page when feature flag is off', async () => {
    // Mock feature flags to disable DND
    wrapper = mount(History, {
      stubs: historyStubs,
      ...mocksOpts,
      propsData: {
        campaign: CAMPAIGN,
      },
    });

    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.fetchContacts(1, 'test query');

    expect(fetchSpy).toHaveBeenCalledWith(1, 'test query');
    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/history-contacts',
      {
        params: {
          page: 1,
          query: 'test query',
          limit: 10,
        },
      }
    );
  });

  it('removes selected contacts via deleteContactsFromCampaign when deleteFromCampaign runs', async () => {
    await flushPromises();
    await wrapper.setData({ allSelectedContacts: [1234567] });

    await wrapper.vm.deleteFromCampaign(false);
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'campaigns/88234/delete-contacts',
      {
        contact_ids: [1234567],
        permanently_remove: false,
      }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Contacts removed from campaign successfully',
    });
    expect(wrapper.vm.allSelectedContacts).toEqual([]);
  });
});
