import authAxios from '@/api/AuthAxios';
import SavedLinks from '@/components/Account/SavedLinks/SavedLinks.vue';
import EventBus from '@/event-bus';
import userEvent from '@testing-library/user-event';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $emit: jest.fn(),
}));

describe('SavedLinks.vue', () => {
  let mocksOpts;

  const getMockSavedLinks = () => [
    {
      id: 1,
      name: 'Test Link 1',
      url: 'https://example.com/test1',
    },
    {
      id: 2,
      name: 'Another Link',
      url: 'https://example.com/test2',
    },
    {
      id: 3,
      name: 'Third Link',
      url: 'https://example.com/test3',
    },
  ];

  let wrapper;

  const renderComponent = () => {
    wrapper = render(SavedLinks, {
      ...mocksOpts,
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mocksOpts = createDefaultMocks();

    setupIntegrationsAuthAxiosGet({
      'accounts/assets': (_url, config) => {
        const params = config?.params;
        if (params?.type === 'links') {
          return { saved_links: getMockSavedLinks() };
        }
        return { images: [], folders: [] };
      },
    });
    setupIntegrationsAuthAxiosPut({
      'accounts/assets/*': { message: 'Link updated successfully' },
    });
    setupIntegrationsAuthAxiosPost({
      'accounts/assets/delete': { message: 'Link archived successfully' },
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

      expect(await screen.findByText('Account Saved Links')).toBeTruthy();

      expect(authAxios.get).toHaveBeenCalledWith('accounts/assets', {
        params: { type: 'links' },
      });

      // Check that link names are displayed
      expect(await screen.findByText('Test Link 1')).toBeTruthy();
      expect(screen.getByText('Another Link')).toBeTruthy();
      expect(screen.getByText('Third Link')).toBeTruthy();
    });

    it('should fetch saved links on mount', async () => {
      renderComponent();

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith('accounts/assets', {
          params: { type: 'links' },
        });
      });
    });

    it('should display correct tab navigation', async () => {
      renderComponent();

      await waitFor(() => {
        const savedLinksTab = screen.getByText('Saved Links');
        expect(savedLinksTab).toBeTruthy();
        expect(savedLinksTab).toHaveClass('active');
      });

      // Check other tabs exist
      expect(screen.getByText('Media')).toBeTruthy();
      expect(screen.getByText('Saved PDFs')).toBeTruthy();
      expect(screen.getByText('Templates')).toBeTruthy();
      expect(screen.getByText('Tags')).toBeTruthy();
    });

    it('should setup EventBus listener for modal close', async () => {
      renderComponent();

      expect(EventBus.$on).toHaveBeenCalledWith(
        'new_saved_link_modal.close',
        expect.any(Function)
      );
    });
  });

  describe('Search functionality', () => {
    it('should filter links based on search input', async () => {
      const user = userEvent.setup();
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      // Initial state - all links should be shown
      expect(screen.getByText('Test Link 1')).toBeTruthy();
      expect(screen.getByText('Another Link')).toBeTruthy();
      expect(screen.getByText('Third Link')).toBeTruthy();

      // Wait for xpl-input web component to render, then find the search input
      const searchInput = await waitFor(() => {
        let element =
          container.querySelector('xpl-input input[placeholder="Search"]') ||
          container.querySelector('input[placeholder="Search"]');
        expect(element).toBeTruthy();
        return element;
      });
      await user.type(searchInput, 'Test');
      fireEvent.input(searchInput, { target: { value: 'Test' } });

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
        expect(screen.queryByText('Another Link')).toBeNull();
        expect(screen.queryByText('Third Link')).toBeNull();
      });

      // Clear search and search for "Link" (case insensitive)
      fireEvent.input(searchInput, { target: { value: 'link' } });
      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
        expect(screen.getByText('Another Link')).toBeTruthy();
        expect(screen.getByText('Third Link')).toBeTruthy();
      });

      // Search for non-existent term
      fireEvent.input(searchInput, { target: { value: 'nonexistent' } });

      await waitFor(() => {
        expect(screen.queryByText('Test Link 1')).toBeNull();
        expect(screen.queryByText('Another Link')).toBeNull();
        expect(screen.queryByText('Third Link')).toBeNull();
      });

      // Clear search
      fireEvent.input(searchInput, { target: { value: '' } });

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
        expect(screen.getByText('Another Link')).toBeTruthy();
        expect(screen.getByText('Third Link')).toBeTruthy();
      });
    });
  });

  describe('Modal functionality', () => {
    it('should open new link modal when add button is clicked', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      // Click add button
      const addButton = screen.getByText('Add a Saved Link');
      await fireEvent.click(addButton);

      // Check if modal is rendered (component should show NewSavedLinkModal)
      await waitFor(() => {
        const modalDialog = document.querySelector('.modal-dialog');
        // The modal should be rendered when new_link_modal is true
        expect(modalDialog).toBeTruthy();
      });
    });

    it('should close modal and refresh links when modal emits close event', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      // Simulate opening modal
      const addButton = screen.getByText('Add a Saved Link');
      await fireEvent.click(addButton);

      await waitFor(() => {
        const modalDialog = document.querySelector('.modal-dialog');
        // The modal should be rendered when new_link_modal is true
        expect(modalDialog).toBeTruthy();
      });

      // Simulate modal close event
      const closeButton = document.querySelector('.btn-close-wrapper');
      await fireEvent.click(closeButton);
      expect(EventBus.$emit).toHaveBeenCalledWith('new_saved_link_modal.close');
    });

    it('creates a saved link via authAxios when form is submitted', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/assets': { message: 'Link created' },
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      await fireEvent.click(screen.getByText('Add a Saved Link'));

      await waitFor(() => {
        expect(screen.getByText('New Saved Link')).toBeTruthy();
      });

      const nameInput = document.querySelector('input[placeholder="Name"]');
      const urlInput = document.querySelector('input[placeholder="URL"]');

      await fireEvent.update(nameInput, 'Campaign Link');
      await fireEvent.update(urlInput, 'https://example.com/campaign');

      await fireEvent.click(screen.getByText('Create'));
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/assets', {
        type: 'link',
        link_name: 'Campaign Link',
        link: 'https://example.com/campaign',
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Link created',
      });
      expect(EventBus.$emit).toHaveBeenCalledWith('new_saved_link_modal.close');
    });
  });

  describe('Edit functionality', () => {
    it('should toggle row editing mode', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      // Find and click edit button for first link
      const editButtons = screen.getAllByText('Edit');
      await fireEvent.click(editButtons[0]);
      await flushPromises();

      // Should show save button when in edit mode
      await waitFor(() => {
        expect(screen.getByTestId('save-button')).toBeTruthy();
      });
    });

    it('should update account asset successfully', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      // Click edit button
      const editButtons = screen.getAllByText('Edit');
      await fireEvent.click(editButtons[0]);

      // Wait for edit mode and modify name and URL
      await waitFor(() => {
        expect(screen.getByDisplayValue('Test Link 1')).toBeTruthy();
        expect(
          screen.getByDisplayValue('https://example.com/test1')
        ).toBeTruthy();
      });

      const nameInput = screen.getByDisplayValue('Test Link 1');
      const urlInput = screen.getByDisplayValue('https://example.com/test1');

      await fireEvent.input(nameInput, {
        target: { value: 'Updated Link Name' },
      });
      await fireEvent.input(urlInput, {
        target: { value: 'https://updated.com' },
      });

      // Click save
      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      await waitFor(() => {
        expect(authAxios.put).toHaveBeenCalledWith('accounts/assets/1', {
          name: 'Updated Link Name',
          url: 'https://updated.com',
        });
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'success',
          message: 'Link updated successfully',
        });
      });
    });

    it('should handle update error', async () => {
      const error = {
        response: {
          data: {
            message: 'Update failed',
          },
        },
      };
      jest.mocked(authAxios.put).mockRejectedValueOnce(error);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      // Click edit and save
      const editButtons = screen.getAllByText('Edit');
      await fireEvent.click(editButtons[0]);

      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'error',
          message: error,
        });
      });
    });
  });

  describe('Archive functionality', () => {
    it('should archive account asset successfully', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      // Find and click archive button
      const archiveButtons = screen.getAllByText('Archive');
      await fireEvent.click(archiveButtons[0]);

      await waitFor(() => {
        expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
          'Are you sure you want to archive this Saved Link?'
        );
        expect(authAxios.post).toHaveBeenCalledWith('accounts/assets/delete', {
          type: 'link',
          link_id: 1,
        });
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'success',
          message: 'Link archived successfully',
        });
        expect(
          jest
            .mocked(authAxios.get)
            .mock.calls.filter(
              ([url, config]) =>
                url === 'accounts/assets' && config?.params?.type === 'links'
            )
        ).toHaveLength(2);
      });
    });

    it('should handle archive error', async () => {
      const error = {
        response: {
          data: {
            message: 'Archive failed',
          },
        },
      };
      jest.mocked(authAxios.post).mockRejectedValueOnce(error);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      const archiveButtons = screen.getAllByText('Archive');
      await fireEvent.click(archiveButtons[0]);

      await waitFor(() => {
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'error',
          message: error,
        });
      });
    });

    it('should not archive if user cancels confirmation', async () => {
      mocksOpts.mocks.$confirm.mockRejectedValue('user cancelled');

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      const archiveButtons = screen.getAllByText('Archive');
      await fireEvent.click(archiveButtons[0]);

      await waitFor(() => {
        expect(mocksOpts.mocks.$confirm).toHaveBeenCalled();
      });

      // Wait a bit to ensure API calls don't happen
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(authAxios.post).not.toHaveBeenCalledWith(
        'accounts/assets/delete',
        expect.anything()
      );
      expect(mocksOpts.mocks.$message).not.toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'success',
          message: 'Link archived successfully',
        })
      );
    });
  });

  describe('Navigation', () => {
    it('should navigate to correct routes when tabs are clicked', async () => {
      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Saved Links')).toBeTruthy();
      });

      // Test media tab
      await user.click(screen.getByText('Media'));
      expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
        '/account/assets'
      );

      // Test saved pdfs tab
      await user.click(screen.getByText('Saved PDFs'));
      expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
        '/account/saved-pdfs'
      );

      // Test templates tab
      await user.click(screen.getByText('Templates'));
      expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
        '/account/templates'
      );

      // Test tags tab
      await user.click(screen.getByText('Tags'));
      expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
        '/account/tags'
      );
    });
  });

  describe('API error handling', () => {
    it('should handle fetch links error', async () => {
      const error = {
        response: {
          data: {
            message: 'Failed to fetch links',
          },
        },
      };
      jest.mocked(authAxios.get).mockRejectedValueOnce(error);

      renderComponent();

      await waitFor(() => {
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'error',
          message: error,
        });
      });
    });
  });

  describe('Loading states', () => {
    it('should show loading state during operations', async () => {
      // Mock a slow API call
      jest.mocked(authAxios.put).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () =>
                resolve({
                  data: { message: 'Success' },
                  status: 200,
                  statusText: 'OK',
                  headers: {},
                  config: {},
                }),
              100
            );
          })
      );

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Link 1')).toBeTruthy();
      });

      // Click edit and save to trigger loading
      const editButtons = screen.getAllByText('Edit');
      await fireEvent.click(editButtons[0]);

      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      // Check for loading indicator (this would depend on how loading is shown in the UI)
      expect(document.querySelector('.surface-overlay')).toBeTruthy();

      await waitFor(
        () => {
          expect(document.querySelector('.surface-overlay')).toBeNull();
        },
        { timeout: 150 }
      );
    });
  });
});
