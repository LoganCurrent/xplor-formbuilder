import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import Tasks from '@/components/Sales/Tasks.vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCalendarItems2: jest.fn().mockResolvedValue({
    tasks: [
      {
        id: 1,
        name: 'Test Task',
        type: 'scheduled_task',
        scheduled_at_day: '2024-01-15',
        associated_contact_name: 'John Doe',
        associated_campaign_name: 'Test Campaign',
        assigned_user_name: 'Test User',
        complete: false,
        overdue: false,
      },
    ],
    pagination: {
      total_count: 15,
      limit: 10,
      offset: 0,
    },
  }),
}));

describe('Tasks.vue pagination tests', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/team': { multi: [] },
      '/tasks/campaigns': {
        campaigns: [],
      },
    });
    mocksOpts = createDefaultMocks();
  });

  const renderComponent = (featureFlags = {}) => {
    mocksOpts = createDefaultMocks({
      featureFlags: {
        useBridgeHub: true,
        ...featureFlags,
      },
    });

    wrapper = render(Tasks, {
      ...mocksOpts,
    });
    return wrapper;
  };

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });
  it('should render xpl-pagination', async () => {
    renderComponent();

    await flushPromises();

    expect(screen.getByText('Test Task')).toBeInTheDocument();

    await waitFor(() => {
      const xplPagination = document.querySelector('.xpl-pagination__pager');
      expect(xplPagination).toBeInTheDocument();
    });
  });

  it('should render xpl-tabs for Incomplete and Complete tabs when useBridgeHub is off', async () => {
    renderComponent({ useBridgeHub: false });

    await flushPromises();

    expect(
      screen.getByRole('tab', { name: /^Incomplete$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('tab', { name: /^Complete$/i })
    ).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /^Insights$/i })).toBeNull();
  });

  it('should render Insights tab when useBridgeHub is on', async () => {
    renderComponent({ useBridgeHub: true });

    await flushPromises();

    expect(
      screen.getByRole('tab', { name: /^Insights$/i })
    ).toBeInTheDocument();
  });
});
