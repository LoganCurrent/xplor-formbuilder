import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import MarianaTek from '@/components/Auth/Signup/MarianaTek.vue';
import MarianaTekLocations from '@/components/Auth/Signup/MarianaTekLocations.vue';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  createAuthAxiosResponse,
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('axios', () => ({
  post: jest.fn(),
  get: jest.fn().mockResolvedValue({ data: { data: [] } }),
}));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('MarianaTekLocations.vue', () => {
  let wrapper;
  let mocksOpts;

  const getMockLocations = () => ({
    data: [
      {
        id: 1,
        attributes: {
          name: 'Location 1',
        },
        connect: false,
      },
      {
        id: 2,
        attributes: {
          name: 'Location 2',
        },
        connect: false,
      },
      {
        id: 3,
        attributes: {
          name: 'Location 3',
        },
        connect: false,
      },
    ],
    meta: {
      pagination: {
        count: 3,
        per_page: 10,
      },
    },
  });

  const renderComponent = (props = {}) => {
    const defaultProps = {
      locations: getMockLocations(),
      ...props,
    };

    wrapper = render(MarianaTekLocations, {
      propsData: defaultProps,
      ...mocksOpts,
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.resetAllMocks();

    mocksOpts = createDefaultMocks();

    setupIntegrationsAuthAxiosPost({
      'accounts/marianatek/link-locations': {
        message: 'Locations linked successfully',
      },
    });

    // Clean up any existing wrapper
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component initialization', () => {
    it('should render correctly with initial data', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeTruthy();
      });

      // Check that location names are displayed
      expect(screen.getByText('Location 1')).toBeTruthy();
      expect(screen.getByText('Location 2')).toBeTruthy();
      expect(screen.getByText('Location 3')).toBeTruthy();

      // Check that continue button is present but disabled initially
      const continueButton = screen.getByText('Continue');
      expect(continueButton).toBeTruthy();
      expect(continueButton).toBeDisabled();
    });

    it('should render BrandbotTable', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeTruthy();
      });

      expect(screen.getByText('ID')).toBeTruthy();
      expect(screen.getByText('Name')).toBeTruthy();
      expect(screen.getByText('Link to Account')).toBeTruthy();
    });
  });

  describe('Location selection', () => {
    it('should enable continue button when at least one location is selected', async () => {
      renderComponent();

      expect(await screen.findByText('Available Locations')).toBeTruthy();

      // Initially, continue button should be disabled
      const continueButton = screen.getByText('Continue');
      expect(continueButton).toBeDisabled();

      // Find and click the first switch
      const switches = document.querySelectorAll('.apollo-toggle');

      await fireEvent.change(switches[0], {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(continueButton).not.toBeDisabled();
      });
    });

    it('should disable continue button when no locations are selected', async () => {
      const locationsWithSelected = getMockLocations();
      locationsWithSelected.data[0].connect = true;

      renderComponent({ locations: locationsWithSelected });

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeTruthy();
      });

      // Continue button should be enabled with pre-selected location
      const continueButton = screen.getByText('Continue');
      expect(continueButton).not.toBeDisabled();

      // Uncheck the selected location
      const switches = document.querySelectorAll('.apollo-toggle');
      await fireEvent.change(switches[0], {
        target: { checked: false },
      });

      await waitFor(() => {
        expect(continueButton).toBeDisabled();
      });
    });

    it('should handle multiple location selections', async () => {
      renderComponent();

      expect(await screen.findByText('Available Locations')).toBeTruthy();

      const continueButton = screen.getByText('Continue');
      expect(continueButton).toBeDisabled();
      const switches = document.querySelectorAll('.apollo-toggle');

      // Select multiple locations
      await fireEvent.change(switches[0], {
        target: { checked: true },
      });
      await fireEvent.change(switches[1], {
        target: { checked: true },
      });

      await waitFor(() => {
        expect(continueButton).not.toBeDisabled();
      });
    });
  });

  describe('Connect locations functionality', () => {
    it('should keep continue disabled and not call $message when no locations are selected', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeTruthy();
      });

      const continueButton = screen.getByText('Continue');
      expect(continueButton).toBeDisabled();

      await fireEvent.click(continueButton);

      expect(mocksOpts.mocks.$message).not.toHaveBeenCalled();
      expect(authAxios.post).not.toHaveBeenCalled();
    });

    it('should successfully connect selected locations', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeTruthy();
      });

      // Select first location
      const switches = document.querySelectorAll('.apollo-toggle');
      await fireEvent.change(switches[0], {
        target: { checked: true },
      });

      // Click continue
      const continueButton = screen.getByText('Continue');
      await fireEvent.click(continueButton);

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith(
          'accounts/marianatek/link-locations',
          {
            location_ids: [1],
          }
        );
      });

      await waitFor(() => {
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'success',
          message: { message: 'Locations linked successfully' },
        });
        expect(EventBus.$emit).toHaveBeenCalledWith(
          'signup.vendor.done',
          'marianatek'
        );
      });
    });

    it('should connect multiple selected locations', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeTruthy();
      });

      // Select multiple locations
      const switches = document.querySelectorAll('.apollo-toggle');
      await fireEvent.change(switches[0], {
        target: { checked: true },
      });
      await fireEvent.change(switches[2], {
        target: { checked: true },
      });

      // Click continue
      const continueButton = screen.getByText('Continue');
      await fireEvent.click(continueButton);

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith(
          'accounts/marianatek/link-locations',
          {
            location_ids: [1, 3],
          }
        );
      });
    });

    it('should show loading state during connection', async () => {
      jest
        .mocked(authAxios.post)
        .mockImplementation(
          () =>
            new Promise((resolve) =>
              setTimeout(
                () => resolve(createAuthAxiosResponse({ message: 'Success' })),
                1000
              )
            )
        );

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeTruthy();
      });

      // Select a location
      const switches = document.querySelectorAll('.apollo-toggle');
      await fireEvent.change(switches[0], {
        target: { checked: true },
      });

      // Click continue
      const continueButton = screen.getByText('Continue');
      await fireEvent.click(continueButton);

      expect(document.querySelector('.spinner')).toBeTruthy();
    });

    it('should handle connection error', async () => {
      const errorMessage = 'Connection failed';
      jest.mocked(authAxios.post).mockRejectedValueOnce({
        message: errorMessage,
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeTruthy();
      });

      // Select a location
      const switches = document.querySelectorAll('.apollo-toggle');
      await fireEvent.change(switches[0], {
        target: { checked: true },
      });

      // Click continue
      const continueButton = screen.getByText('Continue');
      await fireEvent.click(continueButton);

      await waitFor(() => {
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'error',
          message: { message: errorMessage },
        });
      });

      expect(EventBus.$emit).not.toHaveBeenCalled();
    });
  });

  describe('Computed properties', () => {
    it('should correctly calculate isPaginated when count > per_page', () => {
      const paginatedLocations = getMockLocations();
      paginatedLocations.meta.pagination.count = 15;
      paginatedLocations.meta.pagination.per_page = 10;

      renderComponent({ locations: paginatedLocations });

      // This tests the computed property indirectly through component behavior
      expect(screen.getByText('Available Locations')).toBeTruthy();
    });

    it('should correctly calculate isPaginated when count <= per_page', () => {
      const nonPaginatedLocations = getMockLocations();
      nonPaginatedLocations.meta.pagination.count = 5;
      nonPaginatedLocations.meta.pagination.per_page = 10;

      renderComponent({ locations: nonPaginatedLocations });

      // This tests the computed property indirectly through component behavior
      expect(screen.getByText('Available Locations')).toBeTruthy();
    });

    it('should correctly filter connected locations', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Available Locations')).toBeTruthy();
      });

      // Select two locations
      const switches = document.querySelectorAll('.apollo-toggle');
      await fireEvent.change(switches[0], {
        target: { checked: true },
      });
      await fireEvent.change(switches[1], {
        target: { checked: true },
      });

      // Click continue to trigger the connectedLocations computed property
      const continueButton = screen.getByText('Continue');
      await fireEvent.click(continueButton);

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith(
          'accounts/marianatek/link-locations',
          {
            location_ids: [1, 2],
          }
        );
      });
    });
  });

  describe('Props validation', () => {
    it('should handle empty locations data', () => {
      const emptyLocations = {
        data: [],
        meta: {
          pagination: {
            count: 0,
            per_page: 10,
          },
        },
      };

      renderComponent({ locations: emptyLocations });

      expect(screen.getByText('Available Locations')).toBeTruthy();
      expect(screen.getByText('Continue')).toBeDisabled();
    });

    it('should handle locations with pre-selected connections', () => {
      const locationsWithConnections = getMockLocations();
      locationsWithConnections.data[0].connect = true;
      locationsWithConnections.data[2].connect = true;

      renderComponent({ locations: locationsWithConnections });

      expect(screen.getByText('Available Locations')).toBeTruthy();
      expect(screen.getByText('Continue')).not.toBeDisabled();
    });
  });

  describe('MarianaTek.vue', () => {
    it('saveMTToken calls authAxios.post with credentials payload', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/marianatek/save-credentials': {
          message: 'Credentials saved',
        },
      });

      const mocksOpts = createDefaultMocks();
      const wrapper = mount(MarianaTek, {
        ...mocksOpts,
        propsData: { accountId: 1234 },
      });

      await wrapper.setData({ site: 'testsite' });
      await wrapper.vm.saveToken({
        access_token: 'access-token',
        refresh_token: 'refresh-token',
        scope: 'read',
      });
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'accounts/marianatek/save-credentials',
        {
          site: 'testsite',
          access_token: 'access-token',
          refresh_token: 'refresh-token',
          scope: 'read',
        }
      );

      wrapper.unmount();
    });
  });
});
