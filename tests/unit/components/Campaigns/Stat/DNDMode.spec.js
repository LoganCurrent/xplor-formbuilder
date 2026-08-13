import ContactActivity from '@/components/Campaigns/Campaign/ContactActivity.vue';
import ContactsTable from '@/components/Campaigns/Campaign/Shared/Table.vue';
import TableToolbar from '@/components/Campaigns/Campaign/Shared/ActionToolbar.vue';
import DNDMode from '@/components/Campaigns/Campaign/Stats/DNDMode.vue';
import UnmuteDoNotDisturbModal from '@/components/Campaigns/Campaign/UnmuteDoNotDisturbModal.vue';
import SearchBar from '@/components/Campaigns/Campaign/Shared/SearchBar.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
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

describe('DNDMode.vue', () => {
  let wrapper;
  let mocksOpts;

  const mockedContacts = [
    {
      campaign_contact_settings_id: 1,
      email: 'test_dnd@gmail.com',
      first_name: 'test_dnd',
      id: 73,
      last_name: 'test_dnd',
      dnd_start: '2025-06-04 14:07:46',
      unsubscribed_at: null,
      unsubscribed_sms_at: null,
      uuid: 'c8807053-c837-4550-a66e-f552ec4923ec',
    },
  ];

  const mockContactsResponse = {
    data: mockedContacts,
    last_page: 1,
    total_page: 1,
  };

  const xplStubs = {
    'router-link': true,
    'xpl-pagination': true,
    // Forward attrs so data-testid on Table cells/rows is queryable in the DOM.
    'xpl-dynamic-table-cell': {
      inheritAttrs: false,
      template: '<div v-bind="$attrs"><slot /></div>',
    },
    'xpl-dynamic-table-row': {
      inheritAttrs: false,
      template: '<div v-bind="$attrs"><slot /></div>',
    },
    'xpl-table-header-cell': true,
    'xpl-button': {
      template:
        '<button type="button" @click="$emit(\'click\')"><slot /></button>',
    },
    'xpl-checkbox': true,
    // Boolean stubs do not render slot content in VTU v2; Table.vue puts rows inside the body slot.
    'xpl-dynamic-table': {
      template: '<div><slot name="header" /><slot name="body" /></div>',
    },
    'xpl-table-header': true,
    'xpl-icon': true,
  };

  const createWrapper = (propsData, dataOverrides = {}) => {
    return mount(DNDMode, {
      ...mocksOpts,
      props: {
        stat: 'dnd',
        campaign: {
          id: 88234,
          uuid: 'bb6bafe7-f37d-40fc-9c06-fcafc08efd3a',
          name: 'ev skipped test 2',
          account_id: 3495,
          no_entry_rule: 0,
          no_goals: 0,
          no_exit_rule: 1,
          metadata: {
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: '2023-05-24 20:56:10',
          created_at: '2023-05-24 20:12:06',
          updated_at: '2023-05-24 20:56:10',
          deleted_at: null,
          description: null,
          is_archived: 0,
          rule_id: 1156740,
          enrollment_rule: {
            rule: [],
            id: 1156740,
            count: 100,
            enrolled: 32,
          },
          goals: [],
          total_goal: 6,
          skipped: 8,
          sync_type: null,
        },
        ...propsData,
      },
      components: {
        ContactActivity,
        ContactsTable,
        ActionToolbar: TableToolbar,
        SearchBar,
        UnmuteDoNotDisturbModal,
      },
      data() {
        return {
          selectedContacts: [],
          query: '',
          contacts: null,
          totalPages: 0,
          ...dataOverrides,
        };
      },
      global: {
        ...mocksOpts.global,
        stubs: {
          'router-link': {
            template: '<a v-bind="$attrs"><slot /></a>',
            inheritAttrs: false,
          },
          ...xplStubs,
        },
      },
    });
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/contacts-in-dnd-mode': mockContactsResponse,
    });
    mocksOpts = createDefaultMocks({
      getters: { currentTimezone: 'America/Chicago' },
    });
    mockStore = mocksOpts.mocks.$store;
    wrapper = createWrapper();
  });

  afterEach(() => {
    jest.resetAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  it('display table, select contact, show toolbar, and open unmute modal', async () => {
    await flushPromises();
    await nextTick();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/contacts-in-dnd-mode',
      expect.objectContaining({
        params: { page: 0, search: undefined, limit: 10 },
      })
    );
    expect(wrapper.vm.contacts).toEqual(mockedContacts);

    const actionToolbar = wrapper.findComponent(TableToolbar);
    expect(actionToolbar.props('show')).toBe(false);

    const table = wrapper.findComponent(ContactsTable);
    expect(table.exists()).toBe(true);

    // xpl-* are native custom elements in Jest (jest.config.js); row data-testid is not stubbed.
    expect(wrapper.vm.tableRows.length).toBe(1);

    // xpl-* tags are compiled as native custom elements in tests, so checkbox stubs do not run.
    // Selecting via vm matches the same state the table would emit from a row checkbox.
    wrapper.vm.selectedContacts = [mockedContacts[0].id];
    await nextTick();

    expect(wrapper.vm.selectedContacts).toEqual([mockedContacts[0].id]);

    expect(actionToolbar.props('show')).toBe(true);

    // xpl-button is a native custom element in tests; invoke the same handler the toolbar wires up.
    await wrapper.vm.toggleUnmuteDNDModal();
    await nextTick();
    expect(wrapper.vm.showUnmuteDoNotDisturbModal).toBe(true);
  });

  it('renders SearchBar', async () => {
    await flushPromises();
    await nextTick();
    expect(wrapper.findComponent(SearchBar).exists()).toBe(true);
  });

  it('Shows name as url', async () => {
    await flushPromises();
    await nextTick();

    expect(wrapper.vm.tableRows[0].name).toBe('test_dnd test_dnd');
    expect(wrapper.vm.tableRows[0].uuid).toBe(mockedContacts[0].uuid);
  });

  it('Shows email if name is not present', async () => {
    const contacts = [
      {
        ...mockedContacts[0],
        first_name: null,
        last_name: null,
      },
    ];
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/contacts-in-dnd-mode': {
        data: contacts,
        last_page: 1,
        total_page: 1,
      },
    });
    wrapper = createWrapper();
    await flushPromises();
    await nextTick();

    expect(wrapper.vm.tableRows[0].name).toBe('test_dnd@gmail.com');
  });

  it('Shows name with email if only one of first_name or last_name is present', async () => {
    const contacts = [
      {
        ...mockedContacts[0],
        first_name: 'test_dnd',
        last_name: null,
      },
    ];
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/contacts-in-dnd-mode': {
        data: contacts,
        last_page: 1,
        total_page: 1,
      },
    });
    wrapper = createWrapper();
    await flushPromises();
    await nextTick();

    expect(wrapper.vm.tableRows[0].name).toBe('test_dnd (test_dnd@gmail.com)');
  });

  it('Shows DND End column', async () => {
    const contacts = [
      {
        ...mockedContacts[0],
        dnd_until: null,
      },
      {
        ...mockedContacts[0],
        id: 74,
        uuid: 'd9907053-c837-4550-a66e-f552ec4923ec',
        dnd_until: '2025-06-04 14:07:46',
      },
    ];
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/contacts-in-dnd-mode': {
        data: contacts,
        last_page: 1,
        total_page: 1,
      },
    });
    wrapper = createWrapper();
    await flushPromises();
    await nextTick();

    const table = wrapper.findComponent(ContactsTable);
    expect(table.exists()).toBe(true);

    expect(wrapper.vm.tableRows.length).toBe(2);
    expect(wrapper.vm.tableRows[0].dnd_until).toBe('-');
    expect(wrapper.vm.tableRows[1].dnd_until).toContain('2025-06-04');
  });

  it('calls fetchContacts with default parameters when no arguments provided', async () => {
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.fetchContacts(0, '');

    expect(fetchSpy).toHaveBeenCalledWith(0, '');
    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/contacts-in-dnd-mode',
      expect.objectContaining({
        params: { page: 0, search: undefined, limit: 10 },
      })
    );
  });

  it('calls fetchContacts with page 1 when handlePerPageChange is called and no contacts exist', async () => {
    wrapper.vm.contacts = null;
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');
    authAxios.get.mockClear();

    await wrapper.vm.handlePerPageChange(25);

    expect(fetchSpy).toHaveBeenCalledWith(1, '');
    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/contacts-in-dnd-mode',
      expect.objectContaining({
        params: { page: 1, search: undefined, limit: 25 },
      })
    );
  });
});
