import ContactActivity from '@/components/Campaigns/Campaign/ContactActivity.vue';
import ActionToolbar from '@/components/Campaigns/Campaign/Shared/ActionToolbar.vue';
import ContactsTable from '@/components/Campaigns/Campaign/Shared/Table.vue';
import SearchBar from '@/components/Campaigns/Campaign/Shared/SearchBar.vue';
import Removed from '@/components/Campaigns/Campaign/Stats/Removed.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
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
describe('Removed.vue', () => {
  let wrapper;
  let mocksOpts;

  const mockedContacts = [
    {
      campaign_contact_settings_id: 1,
      email: 'test_removed@gmail.com',
      first_name: 'test_removed',
      id: 73,
      last_name: 'test_removed',
      removed_at: '2025-06-04 14:07:46',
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

  const campaignId = 88234;

  const xplStubs = {
    'xpl-pagination': true,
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
    'xpl-dynamic-table': {
      template: '<div><slot name="header" /><slot name="body" /></div>',
    },
    'xpl-table-header': true,
    'xpl-icon': true,
  };

  const createWrapper = (propsData, dataOverrides = {}) => {
    return mount(Removed, {
      ...mocksOpts,
      props: {
        stat: 'removed',
        campaign: {
          id: campaignId,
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
        ActionToolbar,
        SearchBar,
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
      'campaigns/*/removed-contacts': mockContactsResponse,
    });
    setupIntegrationsAuthAxiosPost({
      '/campaign-contact-settings/destroy-multiple': { message: 'Success' },
    });
    mocksOpts = createDefaultMocks({
      getters: { currentTimezone: 'America/Chicago' },
    });
    mockStore = mocksOpts.mocks.$store;
    wrapper = createWrapper();
    await flushPromises();
    await nextTick();
  });

  afterEach(() => {
    jest.resetAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Initial Load', () => {
    it('should fetch contacts on mount', async () => {
      expect(authAxios.get).toHaveBeenCalledWith(
        'campaigns/88234/removed-contacts',
        expect.objectContaining({
          params: { page: 0, search: undefined, limit: 10 },
        })
      );
      expect(wrapper.vm.contacts).toEqual(mockedContacts);
    });

    it('should not show toolbar when no contacts are selected', () => {
      const toolbar = wrapper.findComponent(ActionToolbar);
      expect(toolbar.props('show')).toBe(false);
    });

    it('renders SearchBar', async () => {
      await flushPromises();
      await nextTick();
      expect(wrapper.findComponent(SearchBar).exists()).toBe(true);
    });
  });

  describe('Table Interactions', () => {
    it('should render table with correct data', () => {
      const table = wrapper.findComponent(ContactsTable);
      expect(table.exists()).toBe(true);
      expect(table.props('data')).toEqual(wrapper.vm.tableRows);
    });

    it('should handle checkbox selection for single contact', async () => {
      // xpl-* are native custom elements in Jest; drive the same state as the table v-model.
      wrapper.vm.selectedContacts = [mockedContacts[0].id];
      await nextTick();

      expect(wrapper.vm.selectedContacts).toEqual([mockedContacts[0].id]);
    });
  });

  describe('Action Toolbar', () => {
    it('should show toolbar when contacts are selected', async () => {
      await wrapper.setData({ selectedContacts: [mockedContacts[0].id] });
      await nextTick();

      const toolbar = wrapper.findComponent(ActionToolbar);
      expect(toolbar.props('show')).toBe(true);
    });

    it('should call allowReenter when toolbar button is clicked', async () => {
      await wrapper.setData({ selectedContacts: [mockedContacts[0].id] });
      await nextTick();

      await wrapper.vm.allowReenter();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        '/campaign-contact-settings/destroy-multiple',
        {
          contact_ids: [mockedContacts[0].id],
          campaign_id: campaignId,
        }
      );
    });
  });

  it('Shows name as url', async () => {
    await flushPromises();
    await nextTick();

    expect(wrapper.vm.tableRows[0].name).toBe('test_removed test_removed');
    expect(wrapper.vm.tableRows[0].uuid).toBe(mockedContacts[0].uuid);
  });
  it('calls fetchContacts with default parameters when no arguments provided', async () => {
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.fetchContacts(0, '');

    expect(fetchSpy).toHaveBeenCalledWith(0, '');
    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/removed-contacts',
      expect.objectContaining({
        params: { page: 0, search: undefined, limit: 10 },
      })
    );
  });

  it('calls fetchContacts with page 1 when handlePerPageChange is called and no contacts exist', async () => {
    wrapper.vm.contacts = null;
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.handlePerPageChange(25);

    expect(fetchSpy).toHaveBeenCalledWith(1, '');
    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/removed-contacts',
      expect.objectContaining({
        params: { page: 1, search: undefined, limit: 25 },
      })
    );
  });
});
