import { mount } from '@vue/test-utils';
import Skipped from '@/components/Campaigns/Campaign/Stats/Skipped';
import ContactsTable from '@/components/Campaigns/Campaign/Shared/Table.vue';

import * as api from '@/api';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

jest.mock('@/api', () => ({
  fetchSkippedContacts: jest.fn(),
}));
describe('Skipped.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    let mockContactsResponse = {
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
          {
            id: 664973359,
            uuid: 'f085d735-cdcf-46ac-b3c7-376e092f1135',
            email: 'mahsalehi3@gmail.com',
            first_name: 'Mahsa',
            last_name: 'Salehi',
            unsubscribed_at: null,
            unsubscribed_sms_at: null,
            enrolled_at: '2022-11-07 14:49:29',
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
    api.fetchSkippedContacts.mockReturnValue(mockContactsResponse);
  });

  function mountComponent() {
    return mount(Skipped, {
      stubs: ['router-link', 'contacts-table'],
      ...mocksOpts,
      propsData: {
        loading: true,
        show_contact_activity: false,
        selectedContact: null,
        query: '',
        contacts: null,
        select_all: false,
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
      },
    });
  }

  it('Renders properly', async () => {
    const wrapper = mountComponent();
    expect(wrapper.find('.stats-header').exists()).toBe(true);
    await nextTick();
    expect(wrapper.findComponent(ContactsTable).exists()).toBe(true);
    expect(wrapper.findComponent({ name: 'SearchBar' }).exists()).toBe(true);
  });

  it('Shows name as url', async () => {
    const wrapper = mountComponent();

    await flushPromises();

    await nextTick();

    expect(
      wrapper.find('[data-testid="table-cell-url-name-664972479"]').exists()
    ).toBe(true);

    expect(
      wrapper.find('[data-testid="table-cell-url-name-664972670"]').exists()
    ).toBe(true);

    expect(
      wrapper.find('[data-testid="table-cell-url-name-664973359"]').exists()
    ).toBe(true);
  });
  it('calls fetchContacts with correct parameters when onPageChange is called', async () => {
    const wrapper = mountComponent();

    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.onPageChange({ detail: 2 });

    expect(fetchSpy).toHaveBeenCalledWith(2, '');
  });
  it('calls fetchContacts with correct parameters when onPageChange is called with query', async () => {
    const wrapper = mountComponent();

    wrapper.vm.query = 'test search';
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.onPageChange({ detail: 3 });

    expect(fetchSpy).toHaveBeenCalledWith(3, 'test search');
  });
  it('calls fetchContacts with correct parameters when handlePerPageChange is called', async () => {
    const wrapper = mountComponent();

    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.handlePerPageChange(10);

    expect(wrapper.vm.perPage).toBe(10);
    expect(fetchSpy).toHaveBeenCalledWith(1, '');
  });
  it('calls fetchContacts with correct parameters when handlePerPageChange is called with query', async () => {
    const wrapper = mountComponent();

    wrapper.vm.query = 'test search';
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchContacts');

    await wrapper.vm.handlePerPageChange(25);

    expect(wrapper.vm.perPage).toBe(25);
    expect(fetchSpy).toHaveBeenCalledWith(1, 'test search');
  });
});
