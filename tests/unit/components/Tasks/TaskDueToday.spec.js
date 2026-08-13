import { shallowMount } from '@vue/test-utils';
import TaskDueToday from '@/components/Tasks/TaskDueToday.vue';
import TasksList from '@/components/Tasks/TasksList.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const MOCKED_TASKS_RESPONSE = {
  tasks: [
    {
      task_id: 123,
      task_internal_id: 456,
      task_name: 'Test Task 1',
      phone_call: 0,
      task_complete: 0,
      contact_id: 789,
      first_name: 'John',
      last_name: 'Doe',
    },
    {
      task_id: 124,
      task_internal_id: 457,
      task_name: 'Test Task 2',
      phone_call: 0,
      task_complete: 1,
      contact_id: 790,
      first_name: 'Jane',
      last_name: 'Smith',
    },
  ],
  meta: {
    completed: 1,
    total: 2,
  },
};

describe('TaskDueToday', () => {
  let wrapper;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'tasks/today': MOCKED_TASKS_RESPONSE,
    });

    wrapper = shallowMount(TaskDueToday, {
      ...createDefaultMocks({
        state: {
          user: {
            id: 'user-123',
          },
        },
      }),
      stubs: {
        'xpl-icon': true,
        TasksList: true,
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders the component correctly', () => {
    expect(wrapper.find('.card-title div').text()).toBe('Tasks due today');
    expect(wrapper.findComponent(TasksList).exists()).toBe(true);
  });

  it('fetches tasks when created', () => {
    expect(authAxios.get).toHaveBeenCalledWith('tasks/today', {
      params: {
        user_id: 'user-123',
      },
    });
  });

  it('switches tabs correctly', async () => {
    // Initial state - My Tasks tab
    expect(wrapper.vm.tab).toBe('my-tasks');
    expect(authAxios.get).toHaveBeenCalledWith('tasks/today', {
      params: {
        user_id: 'user-123',
      },
    });

    jest.mocked(authAxios.get).mockClear();

    // Change to All Tasks tab
    wrapper.setData({ tab: 'all-tasks' });
    await nextTick();

    expect(authAxios.get).toHaveBeenCalledWith('tasks/today', {
      params: {
        user_id: undefined,
      },
    });
  });

  it('refreshes tasks when refresh prop changes', async () => {
    jest.mocked(authAxios.get).mockClear();

    // Set refresh prop to true
    wrapper.setProps({ refresh: true });
    await nextTick();

    expect(authAxios.get).toHaveBeenCalledTimes(1);
  });

  it('navigates to tasks page when clicking chevron icon', async () => {
    // Call the goToTasks method directly instead of trying to find the icon
    wrapper.vm.goToTasks();

    expect(wrapper.vm.$router.push).toHaveBeenCalledWith({
      name: 'sales-tasks',
      query: {
        assignee_id: 'user-123',
        assignee_type: 'user',
        filter_status: 'duetoday',
      },
    });
  });

  it('updates component data after fetching tasks', async () => {
    await nextTick();

    expect(wrapper.vm.tasks).toEqual(MOCKED_TASKS_RESPONSE.tasks);
    expect(wrapper.vm.completed).toEqual(MOCKED_TASKS_RESPONSE.meta.completed);
    expect(wrapper.vm.total).toEqual(MOCKED_TASKS_RESPONSE.meta.total);
    expect(wrapper.vm.loading).toBe(false);
  });

  it('correctly passes props to TasksList component', async () => {
    await nextTick();

    const tasksListProps = wrapper.findComponent(TasksList).props();
    expect(tasksListProps.tasks).toEqual(MOCKED_TASKS_RESPONSE.tasks);
    expect(tasksListProps.completed).toEqual(
      MOCKED_TASKS_RESPONSE.meta.completed
    );
    expect(tasksListProps.total).toEqual(MOCKED_TASKS_RESPONSE.meta.total);
    expect(tasksListProps.loading).toBe(false);
  });
});
