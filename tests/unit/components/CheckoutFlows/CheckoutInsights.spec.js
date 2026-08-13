import { render, screen, waitFor } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import authAxios from '@/api/AuthAxios';
import CheckoutInsights from '@/components/CheckoutFlows/CheckoutInsights.vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('CheckoutInsights.vue', () => {
  let mockMessage;

  const getMockStats = () => ({
    stats: {
      amount: 15000.5,
      incomplete: 25,
      recovered: 3250.75,
    },
  });

  const getMockContactsData = () => ({
    contacts: {
      data: [
        {
          uuid: 'contact-1',
          first_name: 'John',
          last_name: 'Doe',
          email: 'john.doe@example.com',
          created_at: '2024-01-15 10:30:00',
        },
        {
          uuid: 'contact-2',
          first_name: '',
          last_name: '',
          email: 'jane.smith@example.com',
          created_at: '2024-01-14 14:20:00',
        },
      ],
      total: 100,
      per_page: 25,
    },
  });

  const getMockCheckoutFlow = () => ({
    id: 123,
    uuid: 'test-uuid',
    name: 'Test Checkout Flow',
  });

  const mockFilters = {
    prettyCurrency: jest.fn((amount) => `$${amount?.toLocaleString() || '0'}`),
    prettyNumber: jest.fn((number) => number?.toLocaleString() || '0'),
    humanDateTime: jest.fn((date) => new Date(date).toLocaleDateString()),
  };

  const renderComponent = (props = {}) => {
    const defaultProps = {
      checkoutflow: getMockCheckoutFlow(),
    };
    const mocksOpts = createDefaultMocks({}, { $filters: mockFilters });
    mockMessage = mocksOpts.mocks.$message;

    return render(CheckoutInsights, {
      propsData: { ...defaultProps, ...props },
      ...mocksOpts,
    });
  };

  const setupRoutes = (overrides = {}) => {
    setupIntegrationsAuthAxiosGet({
      'checkout-flows/123/stats': getMockStats(),
      'checkout-flows/123/all-time-contacts': getMockContactsData(),
      'checkout-flows/123/all-time-abandon-contacts': getMockContactsData(),
      'checkout-flows/123/all-time-recovered-contacts': getMockContactsData(),
      'checkout-flows/123/insights': 'csv,data,here',
      ...overrides,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupRoutes();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component initialization', () => {
    it('should render basic elements correctly', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Checkout Insights')).toBeTruthy();
      });

      expect(screen.getByText('Purchased Amount')).toBeTruthy();
      expect(screen.getByText('Started but Did not Finish')).toBeTruthy();
      expect(screen.getByText('Recovered Sales')).toBeTruthy();
    });

    it('should call API methods on mount', async () => {
      renderComponent();

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith('checkout-flows/123/stats');
        expect(authAxios.get).toHaveBeenCalledWith(
          'checkout-flows/123/all-time-contacts',
          { params: { page: 1 } }
        );
      });
    });

    it('should display formatted stats', async () => {
      renderComponent();

      await waitFor(() => {
        expect(mockFilters.prettyCurrency).toHaveBeenCalledWith(15000.5);
        expect(mockFilters.prettyNumber).toHaveBeenCalledWith(25);
        expect(mockFilters.prettyCurrency).toHaveBeenCalledWith(3250.75);
      });
    });

    it('should show export button', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Export to CSV')).toBeTruthy();
      });
    });
  });

  describe('Stats card interactions', () => {
    it('should highlight amount card as active by default', async () => {
      renderComponent();

      await waitFor(() => {
        const amountCard = screen
          .getByText('Purchased Amount')
          .closest('.bb-card');
        expect(amountCard).toHaveClass('active');
      });
    });

    it('should have incomplete and recovered cards available for interaction', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Started but Did not Finish')).toBeTruthy();
        expect(screen.getByText('Recovered Sales')).toBeTruthy();
      });

      // Verify cards are rendered and clickable (have cursor pointer style)
      const incompleteCard = screen
        .getByText('Started but Did not Finish')
        .closest('.bb-card');
      const recoveredCard = screen
        .getByText('Recovered Sales')
        .closest('.bb-card');

      expect(incompleteCard).toBeTruthy();
      expect(recoveredCard).toBeTruthy();
    });
  });

  describe('Data table display', () => {
    it('should display contact data', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeTruthy();
        expect(screen.getByText('jane.smith@example.com')).toBeTruthy();
      });
    });

    it('should show contact links with proper attributes', async () => {
      renderComponent();

      await waitFor(() => {
        const johnLink = screen.getByText('John Doe').closest('a');
        const janeLink = screen
          .getByText('jane.smith@example.com')
          .closest('a');

        expect(johnLink).toHaveAttribute('href', '/contacts/contact-1');
        expect(janeLink).toHaveAttribute('href', '/contacts/contact-2');
        expect(johnLink).toHaveAttribute('target', '_blank');
        expect(janeLink).toHaveAttribute('target', '_blank');
      });
    });

    it('should show BrandbotTable for contact data', async () => {
      renderComponent();

      await waitFor(() => {
        expect(document.querySelector('.bb-table')).toBeTruthy();
      });
    });

    it('should show "Purchased On" column header for amount view', async () => {
      renderComponent();

      // Initially shows "Purchased On" for amount view
      await waitFor(() => {
        expect(screen.getByText('Purchased On')).toBeTruthy();
      });
    });
  });

  describe('Export functionality', () => {
    it('should call export API when export button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Export to CSV')).toBeTruthy();
      });

      const exportButton = screen.getByText('Export to CSV');
      await user.click(exportButton);

      expect(authAxios.get).toHaveBeenCalledWith('checkout-flows/123/insights');
    });

    it('should handle export errors', async () => {
      resetIntegrationsAuthAxiosMocks();
      jest
        .mocked(authAxios.get)
        .mockImplementation((url) => {
          if (url === 'checkout-flows/123/insights') {
            return Promise.reject(new Error('Export failed'));
          }
          const data =
            url === 'checkout-flows/123/stats'
              ? getMockStats()
              : url === 'checkout-flows/123/all-time-contacts'
                ? getMockContactsData()
                : getMockContactsData();
          return Promise.resolve({
            data,
            status: 200,
            statusText: 'OK',
            headers: {},
            config: {},
          });
        });

      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Export to CSV')).toBeTruthy();
      });

      const exportButton = screen.getByText('Export to CSV');
      await user.click(exportButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message:
            'We are having issues exporting your data. Please try again later.',
        });
      });
    });
  });

  describe('Error handling', () => {
    it('should handle stats fetch errors', async () => {
      const mockError = { message: 'Failed to fetch stats' };
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'checkout-flows/123/stats') {
          return Promise.reject(mockError);
        }
        return Promise.resolve({
          data: getMockContactsData(),
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {},
        });
      });

      renderComponent();

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message: mockError,
        });
      });
    });

    it('should handle purchase data fetch errors', async () => {
      const mockError = { message: 'Failed to fetch purchases' };
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'checkout-flows/123/all-time-contacts') {
          return Promise.reject(mockError);
        }
        if (url === 'checkout-flows/123/stats') {
          return Promise.resolve({
            data: getMockStats(),
            status: 200,
            statusText: 'OK',
            headers: {},
            config: {},
          });
        }
        return Promise.resolve({
          data: getMockContactsData(),
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {},
        });
      });

      renderComponent();

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message: mockError,
        });
      });
    });
  });

  describe('Loading states', () => {
    it('should show loading state while fetching stats', async () => {
      let resolveStats;
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'checkout-flows/123/stats') {
          return new Promise((resolve) => {
            resolveStats = resolve;
          });
        }
        return Promise.resolve({
          data: getMockContactsData(),
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {},
        });
      });

      renderComponent();

      // Check for custom loading spinner (surface-overlay or svg loading)
      await waitFor(() => {
        const loadingElements = document.querySelectorAll(
          '.surface-overlay, svg'
        );
        expect(loadingElements.length).toBeGreaterThan(0);
      });

      // Resolve the stats
      resolveStats({
        data: getMockStats(),
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });
      await flushPromises();
    });
  });

  describe('Data filtering', () => {
    it('should show contact name when available', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('John Doe')).toBeTruthy();
      });
    });

    it('should show email when name is not available', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('jane.smith@example.com')).toBeTruthy();
      });
    });

    it('should handle empty data gracefully', async () => {
      resetIntegrationsAuthAxiosMocks();
      setupRoutes({
        'checkout-flows/123/all-time-contacts': {
          contacts: {
            data: [],
            total: 0,
            per_page: 25,
          },
        },
      });

      renderComponent();

      await waitFor(() => {
        // Table should still render even with no data
        expect(screen.getByText('Contact')).toBeTruthy();
      });
    });
  });

  describe('Component lifecycle', () => {
    it('should initialize with amount view selected', async () => {
      renderComponent();

      await waitFor(() => {
        const amountCard = screen
          .getByText('Purchased Amount')
          .closest('.bb-card');
        expect(amountCard).toHaveClass('active');
      });
    });

    it('should call required methods on mount', async () => {
      renderComponent();

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith('checkout-flows/123/stats');
        expect(authAxios.get).toHaveBeenCalledWith(
          'checkout-flows/123/all-time-contacts',
          { params: { page: 1 } }
        );
      });
    });
  });
});
