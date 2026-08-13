import { shallowMount } from '@vue/test-utils';
import Reporting from '@/components/Settings/Reporting.vue';
import authAxios from '@/api/AuthAxios';
import { nextTick } from 'vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Reporting.vue', () => {
  let wrapper;
  let mocksOpts;

  const mockStats = {
    stats: {
      calls: {
        assigned: 10,
        overdue: 2,
        completed: 5,
        reached: 3,
      },
      calls_users: [
        {
          email: 'test@example.com',
          assigned: 5,
          overdue: 1,
          completed: 3,
          connected: 2,
          'no-answer': 1,
          busy: 0,
          'left-message': 0,
          'left-voicemail': 0,
          'wrong-number': 0,
        },
      ],
      tasks: {
        assigned: 15,
        overdue: 3,
        completed: 8,
      },
      tasks_users: [
        {
          email: 'test@example.com',
          assigned: 8,
          overdue: 2,
          completed: 4,
        },
      ],
    },
  };

  const mockTaskStats = {
    stats: [
      {
        __id: 1,
        first_name: 'Test',
        last_name: 'User',
        complete_tasks: 5,
        complete_phone: 3,
        incomplete_tasks: 2,
        incomplete_phone: 1,
      },
    ],
  };

  const mockTeamMembers = {
    multi: [
      {
        name: 'Users',
        group: [{ uuid: '123', id: 1, email: 'test@example.com' }],
      },
      {
        name: 'Groups',
        group: [
          {
            uuid: '456',
            name: 'Test Group',
            email: 'group@example.com',
          },
        ],
      },
    ],
  };

  beforeEach(async () => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'accounts/task-reporting': mockTaskStats,
      'accounts/team': mockTeamMembers,
    });
    setupIntegrationsAuthAxiosPost({
      'scheduled-tasks/reporting': mockStats,
    });
    mocksOpts = createDefaultMocks({
      state: {
        user: {
          current_account: {
            pivot: { permission: 'admin' },
          },
        },
      },
    });

    wrapper = shallowMount(Reporting, {
      ...mocksOpts,
      stubs: {},
    });

    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    wrapper.unmount();
  });

  it('renders the component', () => {
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.find('.display-medium').text()).toBe('Reporting Summary');
  });

  it('initializes with correct default data', () => {
    expect(wrapper.vm.timeframe).toBe(7);
    expect(wrapper.vm.assignee).toBe(null);
    expect(wrapper.vm.loading).toBe(false);
    expect(wrapper.vm.outcomes).toEqual([
      'connected',
      'no-answer',
      'busy',
      'left-message',
      'left-voicemail',
      'wrong-number',
    ]);
  });

  it('renders all timeframe options', () => {
    const expectedTimeframes = [
      { label: 'Today', value: 1 },
      { label: 'Yesterday', value: 2 },
      { label: '7 Days', value: 7 },
      { label: '30 Days', value: 30 },
      { label: '60 Days', value: 60 },
      { label: '90 Days', value: 90 },
    ];

    expect(wrapper.vm.timeframes).toEqual(expectedTimeframes);
  });

  it('fetches and displays stats correctly', async () => {
    expect(authAxios.post).toHaveBeenCalledWith('scheduled-tasks/reporting', {
      timeframe: 7,
    });
    expect(wrapper.vm.statsAdmin).toEqual(mockStats.stats);
  });

  it('formats column names correctly', () => {
    expect(wrapper.vm.columnName('left-message')).toBe('Left message');
    expect(wrapper.vm.columnName('no-answer')).toBe('No answer');
  });

  it('handles user filtering correctly', async () => {
    const user = { uuid: '123', id: 1, email: 'test@example.com' };
    wrapper.setData({ assignee: user });
    await wrapper.vm.fetchStatsAdmin();
    await nextTick();

    expect(authAxios.post).toHaveBeenCalledWith('scheduled-tasks/reporting', {
      timeframe: 7,
      assignee_type: 'user',
      assignee_uuid: '123',
    });
  });

  it('handles group filtering correctly', async () => {
    const group = { uuid: '456', name: 'Test Group' };
    wrapper.setData({ assignee: group });
    await wrapper.vm.fetchStatsAdmin();
    await nextTick();

    expect(authAxios.post).toHaveBeenCalledWith('scheduled-tasks/reporting', {
      timeframe: 7,
      assignee_type: 'group',
      assignee_uuid: '456',
    });
  });

  it('updates stats when timeframe changes', async () => {
    wrapper.vm.timeframe = 30;
    wrapper.vm.fetchStatsAdmin();
    await nextTick();

    expect(authAxios.post).toHaveBeenCalledWith('scheduled-tasks/reporting', {
      timeframe: 30,
    });
  });

  // BTQ2-154 / T88: admin gating follows the URL-aware contextAccount, not the
  // session current_account, so a tab on another account's URL gates correctly.
  it('derives isAdmin from the URL-aware contextAccount, not the session account', () => {
    const contextMocks = createDefaultMocks({
      state: { user: { current_account: { pivot: { permission: '' } } } },
      getters: { contextAccount: { pivot: { permission: 'admin' } } },
    });
    const contextWrapper = shallowMount(Reporting, { ...contextMocks });

    expect(contextWrapper.vm.isAdmin).toBe(true);
    contextWrapper.unmount();
  });
});
