import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import authAxios from '@/api/AuthAxios';
import Tags from '@/components/Account/Tags/Tags.vue';
import flushPromises from 'flush-promises';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $emit: jest.fn(),
}));

describe('Tags.vue', () => {
  let mocksOpts;

  const getMockTags = () => [
    {
      id: 1,
      name: 'Test Tag 1',
    },
    {
      id: 2,
      name: 'Another Tag',
    },
    {
      id: 3,
      name: 'Third Tag',
    },
  ];

  let wrapper;

  const renderComponent = () => {
    wrapper = render(Tags, {
      ...mocksOpts,
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'tags?type=custom': { tags: getMockTags() },
    });
    setupIntegrationsAuthAxiosPut({
      'tags/1': { message: 'Tag updated', tag: { id: 1, name: 'Updated Tag' } },
      'tags/2': {
        message: 'Tag updated',
        tag: { id: 2, name: 'Updated Tag 2' },
      },
      'tags/3': {
        message: 'Tag updated',
        tag: { id: 3, name: 'Updated Tag 3' },
      },
    });
    setupIntegrationsAuthAxiosDelete({
      'tags/1': { message: 'Tag deleted' },
      'tags/2': { message: 'Tag deleted' },
      'tags/3': { message: 'Tag deleted' },
    });

    mocksOpts = createDefaultMocks();

    // Clean up any existing wrapper
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  describe('Component initialization', () => {
    it('should render correctly with initial data', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Account Tags')).toBeTruthy();
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });

      expect(authAxios.get).toHaveBeenCalledWith('tags?type=custom');

      expect(screen.getByText('Another Tag')).toBeTruthy();
      expect(screen.getByText('Third Tag')).toBeTruthy();
    });

    it('should fetch tags on mount', async () => {
      renderComponent();

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith('tags?type=custom');
      });
    });

    it('should display correct tab navigation', async () => {
      renderComponent();

      await waitFor(() => {
        const tagsTab = screen.getByText('Tags');
        expect(tagsTab).toBeTruthy();
        expect(tagsTab).toHaveClass('active');
      });

      // Check other tabs exist
      expect(screen.getByText('Media')).toBeTruthy();
      expect(screen.getByText('Saved Links')).toBeTruthy();
      expect(screen.getByText('Saved PDFs')).toBeTruthy();
      expect(screen.getByText('Templates')).toBeTruthy();
    });

    it('should setup EventBus listener for modal close', async () => {
      renderComponent();

      expect(EventBus.$on).toHaveBeenCalledWith(
        'new_tag_modal.close',
        expect.any(Function)
      );
    });
  });

  describe('Modal functionality', () => {
    it('should open new tag modal when create button is clicked', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });

      // Click create button
      const createButton = screen.getByText('Create a New Tag');
      await fireEvent.click(createButton);

      // Check if modal is rendered (component should show NewTagModal)
      await waitFor(() => {
        const modalDialog = document.querySelector('.modal-dialog');
        expect(modalDialog).toBeTruthy();
      });
    });

    it('should close modal when modal emits close event', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });

      // Simulate opening modal
      const createButton = screen.getByText('Create a New Tag');
      await fireEvent.click(createButton);

      // Simulate modal close event
      const closeButton = document.querySelector('.btn-close-wrapper');
      await fireEvent.click(closeButton);
      expect(EventBus.$emit).toHaveBeenCalledWith('new_tag_modal.close');
      const closeEvent = EventBus.$on.mock.calls[0];
      expect(closeEvent[0]).toBe('new_tag_modal.close');
    });
  });

  describe('Edit functionality', () => {
    it('should toggle row editing mode', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });

      // Find and click edit button for first tag
      const editButtons = screen.getAllByText('Edit');
      await fireEvent.click(editButtons[0]);
      await flushPromises();

      // Should show save button when in edit mode
      await waitFor(() => {
        expect(screen.getByTestId('save-button')).toBeTruthy();
      });
    });

    it('should update tag successfully', async () => {
      setupIntegrationsAuthAxiosPut({
        'tags/1': { message: 'Tag updated successfully' },
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });

      // Click edit button
      const editButtons = screen.getAllByText('Edit');
      await fireEvent.click(editButtons[0]);

      // Wait for edit mode and modify name
      await waitFor(() => {
        expect(screen.getByDisplayValue('Test Tag 1')).toBeTruthy();
      });

      const nameInput = screen.getByDisplayValue('Test Tag 1');
      await fireEvent.input(nameInput, {
        target: { value: 'Updated Tag Name' },
      });

      // Click save
      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      await waitFor(() => {
        expect(authAxios.put).toHaveBeenCalledWith('tags/1', {
          name: 'Updated Tag Name',
        });
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'success',
          message: 'Tag updated successfully',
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
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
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
    it('should archive tag successfully', async () => {
      setupIntegrationsAuthAxiosDelete({
        'tags/1': { message: 'Tag archived successfully' },
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });

      // Find and click archive button
      const archiveButtons = screen.getAllByText('Archive');
      await fireEvent.click(archiveButtons[0]);

      await waitFor(() => {
        expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
          'Are you sure you want to archive this Tag?'
        );
        expect(authAxios.delete).toHaveBeenCalledWith('tags/1');
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'success',
          message: 'Tag archived successfully',
        });
        expect(
          jest
            .mocked(authAxios.get)
            .mock.calls.filter(([url]) => url === 'tags?type=custom').length
        ).toBe(2);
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
      jest.mocked(authAxios.delete).mockRejectedValueOnce(error);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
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
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });

      const archiveButtons = screen.getAllByText('Archive');
      await fireEvent.click(archiveButtons[0]);

      await waitFor(() => {
        expect(mocksOpts.mocks.$confirm).toHaveBeenCalled();
      });

      // Wait a bit to ensure API calls don't happen
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(authAxios.delete).not.toHaveBeenCalled();
      expect(mocksOpts.mocks.$message).not.toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'success',
          message: 'Tag archived successfully',
        })
      );
    });
  });

  describe('Navigation', () => {
    it('should navigate to correct routes when tabs are clicked', async () => {
      const user = userEvent.setup();
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Tags')).toBeTruthy();
      });

      // Test media tab
      await user.click(screen.getByText('Media'));
      expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
        '/account/assets'
      );

      // Test saved links tab
      await user.click(screen.getByText('Saved Links'));
      expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
        '/account/saved-links'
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
    });
  });

  describe('API error handling', () => {
    it('should handle fetch tags error', async () => {
      const error = {
        response: {
          data: {
            message: 'Failed to fetch tags',
          },
        },
      };
      resetIntegrationsAuthAxiosMocks();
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
    it('should show loading state during tag update operations', async () => {
      // Mock a slow API call
      jest.mocked(authAxios.put).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () => resolve({ data: { message: 'Success' }, status: 200 }),
              100
            );
          })
      );

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });

      // Click edit and save to trigger loading
      const editButtons = screen.getAllByText('Edit');
      await fireEvent.click(editButtons[0]);

      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      // Check for loading state (component should show loading)
      expect(document.querySelector('.surface-overlay')).toBeTruthy();

      await waitFor(
        () => {
          expect(document.querySelector('.surface-overlay')).toBeNull();
        },
        { timeout: 150 }
      );
    });

    it('should show loading state during archive operations', async () => {
      // Mock a slow API call
      jest.mocked(authAxios.delete).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () => resolve({ data: { message: 'Success' }, status: 200 }),
              100
            );
          })
      );

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });

      // Click archive to trigger loading
      const archiveButtons = screen.getAllByText('Archive');
      await fireEvent.click(archiveButtons[0]);

      // Check for loading state during archive
      expect(document.querySelector('.surface-overlay')).toBeTruthy();

      await waitFor(
        () => {
          expect(document.querySelector('.surface-overlay')).toBeNull();
        },
        { timeout: 150 }
      );
    });

    it('should show loading state during fetch operations', async () => {
      // Mock a slow API call
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () =>
                resolve({
                  data: { tags: getMockTags() },
                  status: 200,
                }),
              100
            );
          })
      );

      renderComponent();

      // Check for loading state during initial fetch
      expect(document.querySelector('.surface-overlay')).toBeTruthy();

      await waitFor(
        () => {
          expect(document.querySelector('.surface-overlay')).toBeNull();
        },
        { timeout: 150 }
      );

      await waitFor(() => {
        expect(screen.getByText('Test Tag 1')).toBeTruthy();
      });
    });
  });
});
