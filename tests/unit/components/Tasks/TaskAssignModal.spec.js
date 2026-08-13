import { shallowMount } from '@vue/test-utils';
import TaskAssignModal from '@/components/Campaigns/Campaign/TaskAssignModal.vue';
import ApolloFilterableSelect from '@/components/lib/ApolloFilterableSelect.vue';
import flushPromises from 'flush-promises';
import EventBus from '@/event-bus';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.spyOn(EventBus, '$emit');

describe('TaskAssignModal.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/team': {
      members: [
        {
          id: 13158,
          legacy_id: null,
          uuid: '896dc8e8-ea5c-46fa-9a9d-d9812ca447d1',
          current_account_id: 11908,
          email: 'user_one@xplortechnologies.com',
          confirmation_code: null,
          confirmed: true,
          first_name: 'User',
          last_name: 'One',
          logged_in_at: '2025-01-09 20:46:51',
          confirmed_at: null,
          created_at: '2023-04-26 15:41:16',
          updated_at: '2025-01-08 22:08:42',
          deleted_at: null,
          is_super_user: true,
          vendor_user_for: null,
          is_hq_admin: false,
        },
        {
          id: 13198,
          legacy_id: null,
          uuid: '5f8fd904-7deb-4edf-9007-055a6354e73e',
          current_account_id: 3494,
          email: 'user_two@gmail.com',
          confirmation_code: null,
          confirmed: true,
          first_name: 'User',
          last_name: 'Two',
          logged_in_at: '2023-09-18 09:02:16',
          confirmed_at: null,
          created_at: '2023-06-21 13:27:08',
          updated_at: '2023-06-21 13:30:13',
          deleted_at: null,
          is_super_user: false,
          vendor_user_for: null,
          is_hq_admin: false,
        },
      ],
      groups: [
        {
          id: 655,
          uuid: 'cdf6151d-e973-4c68-8fa6-00a842f9dd64',
          email: 'Test User Group 1',
        },
        {
          id: 659,
          uuid: 'a9febae9-18b4-4869-a6c3-516ebaaaba05',
          email: 'Test User Group 2',
        },
      ],
      multi: [
        {
          name: 'Users',
          group: [
            {
              id: 13158,
              legacy_id: null,
              uuid: '896dc8e8-ea5c-46fa-9a9d-d9812ca447d1',
              current_account_id: 11908,
              email: 'user_one@xplortechnologies.com',
              confirmation_code: null,
              confirmed: true,
              first_name: 'User',
              last_name: 'One',
              logged_in_at: '2025-01-09 20:46:51',
              confirmed_at: null,
              created_at: '2023-04-26 15:41:16',
              updated_at: '2025-01-08 22:08:42',
              deleted_at: null,
              is_super_user: true,
              vendor_user_for: null,
              is_hq_admin: false,
            },
            {
              id: 13198,
              legacy_id: null,
              uuid: '5f8fd904-7deb-4edf-9007-055a6354e73e',
              current_account_id: 3494,
              email: 'user_two@gmail.com',
              confirmation_code: null,
              confirmed: true,
              first_name: 'User',
              last_name: 'Two',
              ip_address: null,
              user_agent: null,
              logged_in_at: '2023-09-18 09:02:16',
              confirmed_at: null,
              created_at: '2023-06-21 13:27:08',
              updated_at: '2023-06-21 13:30:13',
              deleted_at: null,
              is_super_user: false,
              vendor_user_for: null,
              is_hq_admin: false,
            },
          ],
        },
        {
          name: 'Groups',
          group: [
            {
              id: 655,
              uuid: 'cdf6151d-e973-4c68-8fa6-00a842f9dd64',
              email: 'test-user-group',
              synced_accounts_count: 5,
            },
            {
              id: 659,
              uuid: 'a9febae9-18b4-4869-a6c3-516ebaaaba05',
              email: 'Test User Group 2',
              synced_accounts_count: 9,
            },
          ],
        },
      ],
      },
    });

    mocksOpts = createDefaultMocks();

    wrapper = shallowMount(TaskAssignModal, {
      propsData: {
        assignedUser: null,
        scheduledTaskId: 123,
      },
      ...mocksOpts,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('renders correctly', async () => {
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.find('.modal.show').exists()).toBe(true);
  });

  it('updates assignee on selection', async () => {
    await nextTick();
    const select = wrapper.findComponent(ApolloFilterableSelect);
    const assigneeUser = {
      id: 13158,
      uuid: '896dc8e8-ea5c-46fa-9a9d-d9812ca447d1',
      first_name: 'User',
      last_name: 'One',
      email: 'user_one@xplortechnologies.com',
    };
    select.vm.$emit('update:modelValue', assigneeUser);
    select.vm.$emit('input', assigneeUser);

    expect(wrapper.vm.assignee).toEqual({
      type: 'user',
      id: 13158,
      first_name: 'User',
      last_name: 'One',
      email: 'user_one@xplortechnologies.com',
      uuid: '896dc8e8-ea5c-46fa-9a9d-d9812ca447d1',
    });
  });

  it('updates assignee as a group when a group is selected', async () => {
    await nextTick();
    const select = wrapper.findComponent(ApolloFilterableSelect);
    const assigneeGroup = {
      uuid: 'cdf6151d-e973-4c68-8fa6-00a842f9dd64',
      email: 'Test User Group 1',
    };
    select.vm.$emit('update:modelValue', assigneeGroup);
    select.vm.$emit('input', assigneeGroup);

    expect(wrapper.vm.assignee).toEqual({
      type: 'group',
      uuid: 'cdf6151d-e973-4c68-8fa6-00a842f9dd64',
      name: 'Test User Group 1',
      email: 'Test User Group 1',
    });
  });

  it('shows an error if API call fails', async () => {
    const error = {
      response: {
        data: {
          message: 'API error',
        },
      },
    };
    jest.mocked(authAxios.get).mockRejectedValueOnce(error);
    wrapper = shallowMount(TaskAssignModal, {
      propsData: {
        assignedUser: null,
        scheduledTaskId: 123,
      },
      ...mocksOpts,
    });

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('accounts/team', {
      params: { confirmed: true },
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: error,
    });
  });
  it('renders synced-account label for group options when isHQ is true', async () => {
    await flushPromises();

    const select = wrapper.findComponent(ApolloFilterableSelect);
    expect(select.exists()).toBe(true);

    // ApolloFilterableSelect shows group option labels from teamMembersChoices;
    // when isHQ, getOptionLabel includes "Synced Accounts" for groups
    const choices = wrapper.vm.teamMembersChoices;
    const groupChoice = choices.find((c) => c.groupName === 'Groups');
    expect(groupChoice).toBeDefined();
    const labels = groupChoice.options.map((opt) => opt.label);
    const hasSyncedAccountsLabel = labels.some((l) =>
      l.includes('Synced Accounts')
    );
    expect(hasSyncedAccountsLabel).toBe(true);
  });
});
