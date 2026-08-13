import authAxios from '@/api/AuthAxios';
import Pike13 from '@/components/Auth/Signup/Pike13.vue';
import Pike13Landing from '@/components/Auth/Pike13Landing.vue';
import Zingfit from '@/components/Auth/Signup/Zingfit.vue';
import EventBus from '@/event-bus';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  createAuthAxiosResponse,
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('Zingfit.vue', () => {
  let mockMessage;

  const getMockLocations = () => [
    {
      id: 1,
      name: 'Location 1',
      connect: false,
    },
    {
      id: 2,
      name: 'Location 2',
      connect: false,
    },
    {
      id: 3,
      name: 'Location 3',
      connect: false,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    setupIntegrationsAuthAxiosPost({
      'accounts/zingfit/save-credentials': {
        message: 'Successfully connected to Zingfit',
        sites: getMockLocations(),
      },
      'accounts/zingfit/link-locations': {
        message: 'Locations linked successfully',
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () => {
    const mocksOpts = createDefaultMocks();
    mockMessage = mocksOpts.mocks.$message;
    return render(Zingfit, {
      ...mocksOpts,
    });
  };

  describe('Initial Connection State', () => {
    it('should render the connection form initially', async () => {
      renderComponent();

      expect(
        await screen.findByText('Connect to your Zingfit Account')
      ).toBeInTheDocument();
      expect(
        await screen.findByPlaceholderText('Client ID')
      ).toBeInTheDocument();
      expect(
        await screen.findByPlaceholderText('Client Secret')
      ).toBeInTheDocument();
      expect(await screen.findByText('Connect')).toBeInTheDocument();
    });

    it('should disable the connect button when client_id or client_secret is empty', async () => {
      renderComponent();

      const connectButton = await screen.findByTestId('connect-zingfit-button');
      const button =
        connectButton.tagName === 'BUTTON'
          ? connectButton
          : connectButton.querySelector('button');
      expect(button).toBeTruthy();
      expect(button.disabled || button.hasAttribute('disabled')).toBe(true);
    });

    it('should enable the connect button when both client_id and client_secret are provided', async () => {
      renderComponent();

      const clientIdInput = await screen.findByPlaceholderText('Client ID');
      const clientSecretInput =
        await screen.findByPlaceholderText('Client Secret');

      await fireEvent.update(clientIdInput, 'test-client-id');
      await fireEvent.update(clientSecretInput, 'test-client-secret');

      await waitFor(() => {
        const connectButton = screen.getByTestId('connect-zingfit-button');
        expect(connectButton).not.toBeDisabled();
      });
    });
  });

  describe('Connect to Zingfit', () => {
    it('should call saveZFCredentials with correct payload when connect button is clicked', async () => {
      renderComponent();

      const clientIdInput = await screen.findByPlaceholderText('Client ID');
      const clientSecretInput =
        await screen.findByPlaceholderText('Client Secret');

      await fireEvent.update(clientIdInput, 'test-client-id');
      await fireEvent.update(clientSecretInput, 'test-client-secret');

      const connectButton = await screen.findByTestId('connect-zingfit-button');
      await fireEvent.click(connectButton);

      expect(authAxios.post).toHaveBeenCalledWith(
        'accounts/zingfit/save-credentials',
        {
          client_id: 'test-client-id',
          client_secret: 'test-client-secret',
        }
      );
    });

    it('should show success message and display locations when connection is successful', async () => {
      const mockResponse = {
        message: 'Successfully connected to Zingfit',
        sites: getMockLocations(),
      };

      renderComponent();

      const clientIdInput = await screen.findByPlaceholderText('Client ID');
      const clientSecretInput =
        await screen.findByPlaceholderText('Client Secret');

      await fireEvent.update(clientIdInput, 'test-client-id');
      await fireEvent.update(clientSecretInput, 'test-client-secret');

      const connectButton = await screen.findByTestId('connect-zingfit-button');
      await fireEvent.click(connectButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'success',
          message: mockResponse,
        });
        expect(screen.getByText('Available Locations')).toBeInTheDocument();
        expect(screen.getByText('Location 1')).toBeInTheDocument();
        expect(screen.getByText('Location 2')).toBeInTheDocument();
        expect(screen.getByText('Location 3')).toBeInTheDocument();
      });
    });

    it('should show error message when connection fails', async () => {
      const mockError = new Error('Invalid credentials');
      mockError.message = 'Invalid credentials';
      jest.mocked(authAxios.post).mockRejectedValueOnce(mockError);

      renderComponent();

      const clientIdInput = await screen.findByPlaceholderText('Client ID');
      const clientSecretInput =
        await screen.findByPlaceholderText('Client Secret');

      await fireEvent.update(clientIdInput, 'test-client-id');
      await fireEvent.update(clientSecretInput, 'test-client-secret');

      const connectButton = await screen.findByTestId('connect-zingfit-button');
      await fireEvent.click(connectButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message: mockError,
        });
      });
    });

    it('should set loading state while connecting', async () => {
      let resolvePromise;
      const mockPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      jest.mocked(authAxios.post).mockReturnValueOnce(mockPromise);

      renderComponent();

      const clientIdInput = await screen.findByPlaceholderText('Client ID');
      const clientSecretInput =
        await screen.findByPlaceholderText('Client Secret');

      await fireEvent.update(clientIdInput, 'test-client-id');
      await fireEvent.update(clientSecretInput, 'test-client-secret');

      const connectButton = await screen.findByTestId('connect-zingfit-button');
      await fireEvent.click(connectButton);

      // Button should be in loading state
      expect(connectButton).toBeDisabled();

      resolvePromise(
        createAuthAxiosResponse({
          message: 'Success',
          sites: getMockLocations(),
        })
      );

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeInTheDocument();
      });
    });
  });

  describe('Locations View', () => {
    const setupLocationsView = async () => {
      const wrapper = renderComponent();

      const clientIdInput = await screen.findByPlaceholderText('Client ID');
      const clientSecretInput =
        await screen.findByPlaceholderText('Client Secret');

      await fireEvent.update(clientIdInput, 'test-client-id');
      await fireEvent.update(clientSecretInput, 'test-client-secret');

      const connectButton = await screen.findByTestId('connect-zingfit-button');
      await fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeInTheDocument();
      });

      return wrapper;
    };

    it('should display locations table', async () => {
      await setupLocationsView();

      expect(screen.getByText('ID')).toBeInTheDocument();
      expect(screen.getByText('Name')).toBeInTheDocument();
      // Use getAllByText since "Link to Account" appears in header and toggle labels
      expect(screen.getAllByText('Link to Account').length).toBeGreaterThan(0);
    });

    it('should display BrandbotTable', async () => {
      renderComponent();

      const clientIdInput = await screen.findByPlaceholderText('Client ID');
      const clientSecretInput =
        await screen.findByPlaceholderText('Client Secret');

      await fireEvent.update(clientIdInput, 'test-client-id');
      await fireEvent.update(clientSecretInput, 'test-client-secret');

      const connectButton = await screen.findByTestId('connect-zingfit-button');
      await fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeInTheDocument();
        // BrandbotTable should be rendered
        expect(screen.getByText('ID')).toBeInTheDocument();
        expect(screen.getByText('Name')).toBeInTheDocument();
      });
    });

    it('should disable Link Locations button when no locations are selected', async () => {
      await setupLocationsView();

      const linkButton = await screen.findByTestId('link-locations-button');
      await waitFor(() => {
        expect(linkButton).toBeDisabled();
      });
    });

    it('should enable Link Locations button when at least one location is selected', async () => {
      await setupLocationsView();
      // Toggle a switch to select a location
      const linkButton = await screen.findByTestId('link-locations-button');
      const toggleInputs = document.querySelectorAll(
        '.apollo-toggle input[type="checkbox"]'
      );

      await fireEvent.update(toggleInputs[0], true);

      await waitFor(() => {
        expect(linkButton).not.toBeDisabled();
      });
    });
  });

  describe('Link Locations', () => {
    const setupAndSelectLocations = async () => {
      const wrapper = renderComponent();

      const clientIdInput = await screen.findByPlaceholderText('Client ID');
      const clientSecretInput =
        await screen.findByPlaceholderText('Client Secret');

      await fireEvent.update(clientIdInput, 'test-client-id');
      await fireEvent.update(clientSecretInput, 'test-client-secret');

      const connectButton = await screen.findByTestId('connect-zingfit-button');
      await fireEvent.click(connectButton);

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeInTheDocument();
      });

      // Select first two locations
      const toggleInputs = document.querySelectorAll(
        '.apollo-toggle input[type="checkbox"]'
      );
      await fireEvent.update(toggleInputs[0], true);
      await fireEvent.update(toggleInputs[1], true);
      return wrapper;
    };

    it('should call linkZFLocations with correct payload when Link Locations button is clicked', async () => {
      await setupAndSelectLocations();
      const linkButton = await screen.findByTestId('link-locations-button');
      await fireEvent.click(linkButton);

      expect(authAxios.post).toHaveBeenCalledWith(
        'accounts/zingfit/link-locations',
        {
          sites: [1, 2],
        }
      );
    });

    it('should show success message and emit event when linking is successful', async () => {
      const mockResponse = {
        message: 'Locations linked successfully',
      };

      await setupAndSelectLocations();

      const linkButton = await screen.findByTestId('link-locations-button');
      await fireEvent.click(linkButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'success',
          message: mockResponse,
        });
        expect(EventBus.$emit).toHaveBeenCalledWith(
          'signup.vendor.done',
          'zingfit'
        );
      });
    });

    it('should show error message when linking fails', async () => {
      const mockError = new Error('Failed to link locations');
      mockError.message = 'Failed to link locations';

      await setupAndSelectLocations();
      jest.mocked(authAxios.post).mockRejectedValueOnce(mockError);

      const linkButton = await screen.findByTestId('link-locations-button');
      await fireEvent.click(linkButton);

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'error',
          message: mockError,
        });
      });
    });

    it('should set loading state while linking', async () => {
      let resolvePromise;
      const mockPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });

      await setupAndSelectLocations();
      jest.mocked(authAxios.post).mockReturnValueOnce(mockPromise);

      const linkButton = await screen.findByTestId('link-locations-button');
      await fireEvent.click(linkButton);

      // Button should be in loading state
      expect(linkButton).toBeDisabled();

      resolvePromise(
        createAuthAxiosResponse({
          message: 'Locations linked successfully',
        })
      );

      await waitFor(() => {
        expect(mockMessage).toHaveBeenCalledWith({
          type: 'success',
          message: { message: 'Locations linked successfully' },
        });
      });
    });
  });

  describe('Component State', () => {
    it('should not show locations view initially', async () => {
      renderComponent();

      expect(screen.queryByText('Available Locations')).not.toBeInTheDocument();
      expect(
        await screen.findByText('Connect to your Zingfit Account')
      ).toBeInTheDocument();
    });
  });

  describe('Pike13 signup integrations API', () => {
    it('pikeToken calls authAxios.post with OAuth code', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/pike-token': { message: 'Pike13 connected' },
      });

      const mocksOpts = createDefaultMocks();
      const wrapper = mount(Pike13, {
        ...mocksOpts,
        propsData: { accountId: 1234 },
      });

      await wrapper.vm.saveToken('oauth-code');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/pike-token', {
        code: 'oauth-code',
      });

      wrapper.unmount();
    });

    it('pikeTokenPublic calls authAxios.post with OAuth code', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/pike-public-token': {
          message: 'Pike13 connected',
          tokens: { access_token: 'access', refresh_token: 'refresh' },
          pike_token: true,
        },
      });

      const mocksOpts = createDefaultMocks();
      mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue();

      const wrapper = mount(Pike13Landing, {
        ...mocksOpts,
      });

      await wrapper.vm.saveToken('public-oauth-code');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'accounts/pike-public-token',
        { code: 'public-oauth-code' }
      );

      wrapper.unmount();
    });
  });
});
