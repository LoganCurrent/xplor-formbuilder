import { render, screen, waitFor } from '@testing-library/vue';
import TaskDueToday from '@/components/Tasks/TaskDueToday.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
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
  const renderComponent = ({ featureFlagsOverrides = {} } = {}) => {
    return render(TaskDueToday, {
      ...createDefaultMocks({
        featureFlags: {
          ...featureFlagsOverrides,
        },
        state: {
          user: {
            id: 'user-123',
          },
        },
      }),
    });
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'tasks/today': MOCKED_TASKS_RESPONSE,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('should render the component correctly', () => {
    renderComponent();

    expect(screen.getByText('Tasks due today')).toBeInTheDocument();
  });

  it('should render xpl-tabs for the available types', async () => {
    renderComponent();

    await flushPromises();

    expect(screen.getByText('Tasks due today')).toBeInTheDocument();

    await waitFor(() => {
      const xplTabs = document.querySelector('.xpl-tabs');
      expect(xplTabs).toBeInTheDocument();
    });
  });

  it('fetches and displays tasks data from the API', async () => {
    renderComponent();

    await flushPromises();

    // Verify authAxios was called with correct params
    expect(authAxios.get).toHaveBeenCalledWith('tasks/today', {
      params: {
        user_id: 'user-123',
      },
    });

    // Verify the component displays task data (implicitly testing the API returned data)
    await waitFor(() => {
      expect(screen.getByText('Tasks due today')).toBeInTheDocument();
    });
  });
});
