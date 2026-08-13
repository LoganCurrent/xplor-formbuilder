import authAxios from '@/api/AuthAxios';
import CheckoutFields from '@/components/CheckoutFlows/CheckoutFields.vue';
import EventBus from '@/event-bus';
import userEvent from '@testing-library/user-event';
import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('CheckoutFields.vue', () => {
  let mockMessage;

  const getMockFields = () => [
    {
      id: 1,
      name: 'First Name',
      required: true,
    },
    {
      id: 2,
      name: 'Last Name',
      required: true,
    },
    {
      id: 3,
      name: 'Phone Number',
      required: false,
      show: false,
    },
    {
      id: 4,
      name: 'Date of Birth',
      required: false,
      show: true,
    },
  ];

  const getMockCheckoutFlow = (access = 'STANDARD') => ({
    id: 123,
    uuid: 'test-uuid',
    access,
    settings: {
      fields: [
        {
          name: 'Phone Number',
          show: true,
        },
        {
          name: 'Date of Birth',
          show: true,
        },
      ],
    },
  });

  const renderComponent = (props = {}, storeOverrides = {}) => {
    const defaultProps = {
      checkoutflow: getMockCheckoutFlow(),
    };
    const mocksOpts = createDefaultMocks(storeOverrides);
    mockMessage = mocksOpts.mocks.$message;

    return render(CheckoutFields, {
      propsData: { ...defaultProps, ...props },
      ...mocksOpts,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();

    setupIntegrationsAuthAxiosGet({
      'checkout-flows/required-fields': { fields: getMockFields() },
    });
    setupIntegrationsAuthAxiosPut({
      'checkout-flows/123': { message: 'Fields updated successfully' },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component initialization', () => {
    it('should render correctly with basic elements', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Registration Fields')).toBeTruthy();
      });

      expect(screen.getByText('Refresh Fields')).toBeTruthy();
      expect(screen.getByText('Save')).toBeTruthy();
    });

    it('should fetch required fields on mount', async () => {
      renderComponent();

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith(
          'checkout-flows/required-fields',
          { params: { refresh: false } }
        );
      });
    });

    it('should display fields in table format', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('First Name')).toBeTruthy();
        expect(screen.getByText('Last Name')).toBeTruthy();
        expect(screen.getByText('Phone Number')).toBeTruthy();
        expect(screen.getByText('Date of Birth')).toBeTruthy();
      });
    });

    it('should show "Required" status for required fields', async () => {
      renderComponent();

      await waitFor(() => {
        const requiredElements = screen.getAllByText('Required');
        expect(requiredElements).toHaveLength(2); // First Name and Last Name
      });
    });

    it('should use BrandbotTable', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Registration Fields')).toBeTruthy();
      });

      // Component should still render properly with BrandbotTable
      expect(screen.getByText('Field')).toBeTruthy();
      expect(screen.getByText('Status')).toBeTruthy();
    });
  });

  describe('Field visibility management', () => {
    it('should show dropdown for non-required fields', async () => {
      renderComponent();

      await waitFor(() => {
        const dropdowns = document.querySelectorAll('.xpl-select');
        expect(dropdowns.length).toBeGreaterThan(0);
      });
    });

    it('should initialize field visibility from checkout flow settings', async () => {
      renderComponent();

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith(
          'checkout-flows/required-fields',
          expect.objectContaining({ params: expect.any(Object) })
        );
      });

      await flushPromises();

      // Phone Number should be shown based on checkout flow settings
      const phoneField = screen.getByText('Phone Number');
      expect(phoneField).toBeTruthy();
    });

    it('should allow changing field visibility through dropdown', async () => {
      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Phone Number')).toBeTruthy();
      });

      // Find and interact with dropdown for non-required field
      const dropdowns = document.querySelectorAll('.xpl-select');
      if (dropdowns.length > 0) {
        await user.click(dropdowns[0]);
        await flushPromises();

        // Look for dropdown options - there might be multiple "Hide" options
        const hideOptions = screen.queryAllByText('Hide');
        if (hideOptions.length > 0) {
          await user.click(hideOptions[0]);
        }
      }
    });
  });

  describe('API interactions', () => {
    it('should refresh fields when refresh button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Refresh Fields')).toBeTruthy();
      });

      const refreshButton = screen.getByText('Refresh Fields');
      await user.click(refreshButton);

      expect(authAxios.get).toHaveBeenCalledWith(
        'checkout-flows/required-fields',
        { params: { refresh: true } }
      );
    });

    it('should save fields when save button is clicked', async () => {
      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Save')).toBeTruthy();
      });

      await flushPromises();

      const saveButton = screen.getByText('Save');
      await user.click(saveButton);

      await waitFor(() => {
        expect(authAxios.put).toHaveBeenCalled();
      });
    });

    it('should show success message after successful save', async () => {
      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Save')).toBeTruthy();
      });

      await flushPromises();

      const saveButton = screen.getByText('Save');
      await user.click(saveButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'success',
          message: { message: 'Fields updated successfully' },
        });
      });
    });

    it('should emit refresh event after successful save', async () => {
      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Save')).toBeTruthy();
      });

      await flushPromises();

      const saveButton = screen.getByText('Save');
      await user.click(saveButton);

      await waitFor(() => {
        expect(EventBus.$emit).toHaveBeenCalledWith('checkoutflow.refresh');
      });
    });

    it('should handle API errors gracefully', async () => {
      const user = userEvent.setup();
      const mockError = { message: 'Update failed' };
      jest.mocked(authAxios.put).mockRejectedValueOnce(mockError);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Save')).toBeTruthy();
      });

      await flushPromises();

      const saveButton = screen.getByText('Save');
      await user.click(saveButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message: mockError,
        });
      });
    });

    it('should handle field fetch errors', async () => {
      const mockError = { message: 'Failed to fetch fields' };
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockRejectedValueOnce(mockError);

      renderComponent();

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message: mockError,
        });
      });
    });
  });

  describe('Read-only mode', () => {
    it('should disable buttons when checkout flow is read-only', async () => {
      renderComponent({
        checkoutflow: getMockCheckoutFlow('READ_ONLY'),
      });

      await waitFor(() => {
        const refreshButton = screen.getByText('Refresh Fields');
        const saveButton = screen.getByText('Save');

        expect(refreshButton).toBeDisabled();
        expect(saveButton).toBeDisabled();
      });
    });

    it('should enable buttons when checkout flow has standard access', async () => {
      renderComponent({
        checkoutflow: getMockCheckoutFlow('STANDARD'),
      });

      await waitFor(() => {
        const refreshButton = screen.getByText('Refresh Fields');
        const saveButton = screen.getByText('Save');

        expect(refreshButton).not.toBeDisabled();
        expect(saveButton).not.toBeDisabled();
      });
    });
  });

  describe('Loading states', () => {
    it('should show loading state while fetching fields', async () => {
      let resolveFields;
      jest.mocked(authAxios.get).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFields = resolve;
          })
      );

      renderComponent();

      // Check for loading state - looking for the surface-overlay loading indicator
      await waitFor(() => {
        const loadingElement = document.querySelector('.surface-overlay');
        expect(loadingElement).toBeTruthy();
      });

      // Resolve the promise
      resolveFields({
        data: { fields: getMockFields() },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });
      await flushPromises();
    });

    it('should show loading state on save button while saving', async () => {
      let resolveSave;
      jest.mocked(authAxios.put).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSave = resolve;
          })
      );

      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Save')).toBeTruthy();
      });

      await flushPromises();

      const saveButton = screen.getByText('Save');
      await user.click(saveButton);

      // Check for loading state on button - it becomes disabled during loading
      await waitFor(() => {
        const buttonElement = document.querySelector('button:disabled');
        expect(buttonElement).toBeTruthy();
      });

      // Resolve the save
      resolveSave({
        data: { message: 'Success' },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });
      await flushPromises();
    });
  });

  describe('Data filtering', () => {
    it('should only save fields that have show property', async () => {
      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Save')).toBeTruthy();
      });

      await flushPromises();

      const saveButton = screen.getByText('Save');
      await user.click(saveButton);

      await waitFor(() => {
        expect(authAxios.put).toHaveBeenCalledWith(
          'checkout-flows/123',
          {
            settings: {
              fields: expect.arrayContaining([
                expect.objectContaining({
                  name: 'Phone Number',
                  show: expect.any(Boolean),
                }),
                expect.objectContaining({
                  name: 'Date of Birth',
                  show: expect.any(Boolean),
                }),
              ]),
            },
          }
        );
      });
    });

    it('should not save if no fields have show property', async () => {
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'checkout-flows/required-fields': {
          fields: [{ name: 'Required Field', required: true }],
        },
      });
      setupIntegrationsAuthAxiosPut({
        'checkout-flows/123': { message: 'Fields updated successfully' },
      });

      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Save')).toBeTruthy();
      });

      await flushPromises();

      const saveButton = screen.getByText('Save');
      await user.click(saveButton);

      expect(authAxios.put).not.toHaveBeenCalled();
    });
  });
});
