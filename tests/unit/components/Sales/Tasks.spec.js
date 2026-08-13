import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import Tasks from '@/components/Sales/Tasks.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import * as api from '@/api';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCalendarItems2: jest.fn(),
}));

const renderComponent = ($route = null) => {
  return mount(Tasks, {
    ...createDefaultMocks({}, { $route }),
    propsData: {
      query: '',
    },
  });
};

describe('Tasks.vue', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/team': {
        multi: [
          {
            name: 'Users',
            group: [
              {
                id: 123,
                uuid: 'uuid-123',
                first_name: 'Test',
                last_name: 'User',
                email: 'test@user.com',
                name: 'Test User',
              },
            ],
          },
        ],
      },
      '/tasks/campaigns': {
        campaigns: [],
      },
    });
    api.getCalendarItems2.mockResolvedValue({
      tasks: [
        {
          id: 2809335,
          uuid: '74ad041b-8a6b-43a4-8545-c52ed88d8584',
          account_id: 3494,
          assigned_type: 'user',
          name: 'hellow',
          phone_call: 1,
          complete: 0,
          assigned_user_id: 13136,
          assigned_user_email: 'brendan@brandbot.com',
          assigned_user_first_name: 'B',
          assigned_user_last_name: 'Tan',
          associated_contact_uuid: null,
          associated_contact_email: null,
          associated_contact_first_name: 'jacob',
          associated_contact_last_name: 'jogson',
          scheduled_at: '2023-09-13',
          scheduled_at_day: '2023-09-13',
          created_at: '2023-09-01 18:36:39',
          updated_at: '2023-09-01 18:37:36',
          type: 'scheduled_task',
          overdue: 0,
        },
        {
          id: 2809331,
          uuid: '78dc0266-2c2d-468c-8d35-b4abd99efd9d',
          account_id: 3494,
          assigned_type: 'user',
          name: 'zappy',
          phone_call: 0,
          complete: 0,
          assigned_user_id: null,
          assigned_user_email: null,
          assigned_user_first_name: null,
          assigned_user_last_name: null,
          associated_contact_uuid: null,
          associated_contact_email: null,
          associated_contact_first_name: null,
          associated_contact_last_name: null,
          scheduled_at: '2023-08-17',
          scheduled_at_day: '2023-08-17',
          created_at: '2023-08-17 12:55:17',
          updated_at: '2023-08-17 12:55:17',
          type: 'scheduled_task',
          overdue: 1,
        },
        {
          id: 2809329,
          uuid: '2a1b3e77-7468-4bbc-abf1-3db5c1cbdba2',
          account_id: 3494,
          assigned_type: 'user',
          name: 'test',
          phone_call: 1,
          complete: 1,
          assigned_user_id: null,
          assigned_user_email: null,
          assigned_user_first_name: null,
          assigned_user_last_name: null,
          associated_contact_uuid: null,
          associated_contact_email: null,
          associated_contact_first_name: null,
          associated_contact_last_name: null,
          scheduled_at: '2023-06-14',
          scheduled_at_day: '2023-06-14',
          created_at: '2023-06-22 15:25:03',
          updated_at: '2023-06-22 15:25:03',
          type: 'scheduled_task',
          overdue: 1,
        },
      ],
      pagination: {
        total_count: 0,
        limit: 0,
        offset: 0,
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('Renders properly  ', async () => {
    const wrapper = renderComponent();
    await flushPromises();
    await wrapper.setData({ itemsLoading: false });
    await nextTick();

    expect(wrapper.find('[data-test-header]').exists()).toBe(false);
    expect(wrapper.find('[data-test-create-button]').exists()).toBe(true);
    expect(wrapper.find('[data-test-status-incomplete]').exists()).toBe(true);
    expect(wrapper.find('[data-test-status-complete]').exists()).toBe(true);
    expect(wrapper.find('[data-test-status-overdue]').exists()).toBe(true);
    expect(wrapper.find('[data-test-task]').exists()).toBe(true);
    expect(wrapper.find('[data-test-associate-contact]').exists()).toBe(true);
    expect(wrapper.find('[data-test-name]').exists()).toBe(true);
    expect(wrapper.find('[data-test-due-date]').exists()).toBe(true);
    expect(wrapper.find('[data-test-task-item="2809329"]').exists()).toBe(true);
    expect(wrapper.find('[data-test-task-item="2809331"]').exists()).toBe(true);
    expect(wrapper.find('[data-test-task-item="2809335"]').exists()).toBe(true);
  });

  it('applies query filters correctly', async () => {
    const wrapper = renderComponent({
      query: {
        assignee_id: '123',
        assignee_type: 'user',
        filter_status: 'duetoday',
      },
    });
    await wrapper.setData({ itemsLoading: false });

    expect(wrapper.vm.filter_assigned).toBe('uuid-123');
    expect(wrapper.vm.filter_data).toStrictEqual({
      email: 'test@user.com',
      first_name: 'Test',
      id: 123,
      last_name: 'User',
      name: 'Test User',
      type: 'user',
    });
  });
});
