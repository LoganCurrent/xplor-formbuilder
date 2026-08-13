import { mount } from '@vue/test-utils';
import Goal from '@/components/Campaigns/Campaign/Stats/Goal.vue';
import ContactsTable from '@/components/Campaigns/Campaign/Shared/Table.vue';
import ActionToolbar from '@/components/Campaigns/Campaign/Shared/ActionToolbar.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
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
jest.mock('@/utils/filters', () => ({
  humanDate: (date) => date,
}));
describe('Goal.vue', () => {
  let mocksOpts;
  const mockContactsResponse = {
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
            goal_name: 'Test Goal 1',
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
            goal_name: 'Test Goal 2',
          },
          {
            id: 664973359,
            uuid: 'f085d735-cdcf-46ac-b3c7-376e092f1135',
            email: 'mahsalehi3@gmail.com',
            first_name: 'Mahsa',
            last_name: 'Salehi',
            unsubscribed_at: null,
            unsubscribed_sms_at: null,
            enrolled_at: '2022-11-07 14:49:29',
            goal_name: 'Test Goal 3',
          },
        ],
        first_page_url: '/api/campaigns/99444/goal-contacts?page=1',
        from: 1,
        last_page: 5,
        last_page_url: '/api/campaigns/99444/goal-contacts?page=5',
        next_page_url: '/api/campaigns/99444/goal-contacts?page=2',
        path: '/api/campaigns/99444/goal-contacts',
        per_page: 20,
        prev_page_url: null,
        to: 20,
        total: 93,
      },
    };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/goal-contacts': mockContactsResponse,
    });
    setupIntegrationsAuthAxiosPost({
      'campaigns/put-back': { message: 'Contacts restored successfully' },
      'campaigns/*/delete-contacts': {
        message: 'Contacts removed from campaign successfully',
      },
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  function mountComponent() {
    return mount(Goal, {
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
      ],
      ...mocksOpts,
      propsData: {
        campaign: {
          id: 88234,
          uuid: 'bb6bafe7-f37d-40fc-9c06-fcafc08efd3a',
          name: 'ev goal test',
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
        isAlternativeExit: false,
      },
    });
  }

  it('loads goal contacts via authAxios on mount and maps contact rows', async () => {
    const wrapper = mountComponent();
    await nextTick();
    await nextTick();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/goal-contacts',
      {
        params: {
          page: 0,
          limit: 10,
          query: '',
          type: undefined,
        },
      }
    );
    expect(wrapper.vm.contacts.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          email: 'lisaceciliapark@gmail.com',
          goal_name: 'Test Goal 1',
        }),
      ])
    );
  });

  it('Renders properly', async () => {
    const wrapper = mountComponent();
    expect(wrapper.find('.stats-header').exists()).toBe(true);
    await nextTick();
    expect(wrapper.findComponent(ContactsTable).exists()).toBe(true);
    expect(wrapper.findComponent(ActionToolbar).exists()).toBe(true);
    expect(wrapper.find('.datatable').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'SearchBar' }).exists()).toBe(true);
  });

  it('Shows empty state when no contacts', async () => {
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/goal-contacts': {
        contacts: {
          data: [],
          current_page: 1,
          last_page: 1,
        },
      },
    });
    const wrapper = mountComponent();
    await nextTick();
    await nextTick();
    expect(wrapper.findComponent(ContactsTable).exists()).toBe(true);
    expect(wrapper.vm.contacts.data).toEqual([]);
  });

  it('Handles search functionality', async () => {
    const wrapper = mountComponent();
    await nextTick();
    await nextTick();

    wrapper.vm.query = 'Lisa';
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 1000));

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/goal-contacts',
      {
        params: {
          page: 0,
          limit: 10,
          query: 'Lisa',
          type: undefined,
        },
      }
    );
  });

  it('Handles pagination', async () => {
    const wrapper = mountComponent();
    await nextTick();
    await wrapper.vm.onPageChange({ detail: 2 });
    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/goal-contacts',
      {
        params: {
          page: 2,
          limit: 10,
          query: '',
          type: undefined,
        },
      }
    );
  });

  it('Shows name as url', async () => {
    const wrapper = mountComponent();

    await flushPromises();
    await nextTick();

    expect(wrapper.findComponent(ContactsTable).exists()).toBe(true);

    const contactsTable = wrapper.findComponent(ContactsTable);
    expect(contactsTable.props('data')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 664972479,
          name: 'Lisa Park',
        }),
        expect.objectContaining({
          id: 664972670,
          name: 'Ilona Barran',
        }),
        expect.objectContaining({
          id: 664973359,
          name: 'Mahsa Salehi',
        }),
      ])
    );
  });
  it('calls fetchContacts with correct parameters when handlePerPageChange is called', async () => {
    const wrapper = mountComponent();

    await nextTick();
    await wrapper.vm.handlePerPageChange(25);

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/88234/goal-contacts',
      {
        params: {
          page: 1,
          limit: 25,
          query: '',
          type: undefined,
        },
      }
    );
  });

  it('calls restoreInCampaign via putBack when restoring selected contacts', async () => {
    const wrapper = mountComponent();
    await flushPromises();
    await nextTick();

    await wrapper.setData({
      allSelectedContacts: [664972479, 664973359],
    });

    await wrapper.vm.putBack();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('campaigns/put-back', {
      campaign_id: 88234,
      contact_ids: [664972479, 664973359],
    });
  });

  it('clears selected contacts after successful restore', async () => {
    const wrapper = mountComponent();
    await flushPromises();
    await nextTick();

    await wrapper.setData({
      allSelectedContacts: [664972479],
    });
    expect(wrapper.vm.allSelectedContacts).toEqual([664972479]);

    await wrapper.vm.putBack();
    await flushPromises();

    expect(wrapper.vm.allSelectedContacts).toEqual([]);
    expect(wrapper.vm.isLoading).toBe(false);
  });

  it('removes selected contacts via deleteContactsFromCampaign when deleteFromCampaign runs', async () => {
    global.confirm = jest.fn(() => true);
    const wrapper = mountComponent();
    await flushPromises();
    await nextTick();

    await wrapper.setData({ allSelectedContacts: [664972479] });
    await wrapper.vm.deleteFromCampaign();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'campaigns/88234/delete-contacts',
      { contact_ids: [664972479] }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Contacts removed from campaign successfully',
    });
    expect(wrapper.vm.allSelectedContacts).toEqual([]);
  });
});
