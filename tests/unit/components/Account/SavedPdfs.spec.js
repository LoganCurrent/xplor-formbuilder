import authAxios from '@/api/AuthAxios';
import SavedPdfs from '@/components/Account/SavedPdfs/SavedPdfs.vue';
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

describe('SavedPdfs.vue', () => {
  let mocksOpts;

  const getMockSavedPdfs = () => [
    {
      id: 1,
      name: 'Test PDF 1',
      url: 'https://example.com/test1.pdf',
      created_at: '2023-01-01T00:00:00Z',
    },
    {
      id: 2,
      name: 'Another PDF',
      url: 'https://example.com/test2.pdf',
      created_at: '2023-01-02T00:00:00Z',
    },
    {
      id: 3,
      name: 'Third Document',
      url: 'https://example.com/test3.pdf',
      created_at: '2023-01-03T00:00:00Z',
    },
  ];

  let wrapper;

  const renderComponent = () => {
    wrapper = render(SavedPdfs, {
      ...mocksOpts,
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    // Clean up any existing wrapper
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }

    mocksOpts = createDefaultMocks();

    setupIntegrationsAuthAxiosGet({
      'accounts/assets/pdfs': {
        pdfs: getMockSavedPdfs(),
      },
    });
    setupIntegrationsAuthAxiosPut({
      'accounts/assets/*': { message: 'Asset updated successfully' },
    });
    setupIntegrationsAuthAxiosPost({
      'accounts/assets': { message: 'PDF uploaded successfully' },
      'accounts/assets/delete': { message: 'PDF archived successfully' },
    });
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

      expect(await screen.findByText('Account Saved PDFs')).toBeInTheDocument();

      expect(authAxios.get).toHaveBeenCalledWith('accounts/assets/pdfs');

      // Check that PDF names are displayed
      expect(await screen.findByText('Test PDF 1')).toBeInTheDocument();
      expect(screen.getByText('Another PDF')).toBeInTheDocument();
      expect(screen.getByText('Third Document')).toBeInTheDocument();
    });

    it('should fetch PDFs on mount', async () => {
      renderComponent();

      await screen.findByText('Test PDF 1');

      expect(authAxios.get).toHaveBeenCalledWith('accounts/assets/pdfs');
    });

    it('should display correct tab navigation', async () => {
      renderComponent();

      const savedPdfsTab = await screen.findByText('Saved PDFs');

      expect(savedPdfsTab).toBeInTheDocument();
      expect(savedPdfsTab).toHaveClass('active');

      // Check other tabs exist
      expect(screen.getByText('Media')).toBeInTheDocument();
      expect(screen.getByText('Saved Links')).toBeInTheDocument();
      expect(screen.getByText('Templates')).toBeInTheDocument();
      expect(screen.getByText('Tags')).toBeInTheDocument();
    });
  });

  describe('Search functionality', () => {
    it('should filter PDFs based on search input', async () => {
      const user = userEvent.setup();
      const { container } = renderComponent();

      const pdf1 = await screen.findByText('Test PDF 1');

      // Initial state - all PDFs should be shown
      expect(pdf1).toBeInTheDocument();
      expect(screen.getByText('Another PDF')).toBeInTheDocument();
      expect(screen.getByText('Third Document')).toBeInTheDocument();

      // Wait for xpl-input web component to render, then find the search input
      let searchInput;
      await waitFor(() => {
        searchInput =
          container.querySelector('xpl-input input[placeholder="Search"]') ||
          container.querySelector('input[placeholder="Search"]');
        expect(searchInput).toBeTruthy();
      });
      await user.type(searchInput, 'Test');
      fireEvent.input(searchInput, { target: { value: 'Test' } });

      expect(await screen.findByText('Test PDF 1')).toBeInTheDocument();
      expect(screen.queryByText('Another PDF')).toBeNull();
      expect(screen.queryByText('Third Document')).toBeNull();

      // Clear search and search for "PDF" (case insensitive)
      fireEvent.input(searchInput, { target: { value: 'pdf' } });

      expect(await screen.findByText('Test PDF 1')).toBeInTheDocument();
      expect(screen.getByText('Another PDF')).toBeInTheDocument();
      expect(screen.queryByText('Third Document')).toBeNull();

      // Search for non-existent term
      fireEvent.input(searchInput, { target: { value: 'nonexistent' } });

      expect(await screen.findByText('Test PDF 1')).not.toBeInTheDocument();
      expect(screen.queryByText('Another PDF')).toBeNull();
      expect(screen.queryByText('Third Document')).toBeNull();

      // Clear search
      fireEvent.input(searchInput, { target: { value: '' } });

      expect(await screen.findByText('Account Saved PDFs')).toBeInTheDocument();

      expect(screen.getByText('Test PDF 1')).toBeInTheDocument();
      expect(screen.getByText('Another PDF')).toBeInTheDocument();
      expect(screen.getByText('Third Document')).toBeInTheDocument();
    });
  });

  describe('Edit functionality', () => {
    it('should toggle row editing mode', async () => {
      renderComponent();

      const pdf1 = await screen.findByText('Test PDF 1');
      expect(pdf1).toBeInTheDocument();

      // Find and click edit button for first PDF
      const [editButton] = screen.getAllByText('Edit');
      await fireEvent.click(editButton);
      await flushPromises();

      expect(await screen.findByTestId('save-button')).toBeInTheDocument();
    });

    it('should update account asset successfully', async () => {
      renderComponent();

      const pdf1 = await screen.findByText('Test PDF 1');
      expect(pdf1).toBeInTheDocument();

      // Click edit button
      const [editButton] = screen.getAllByText('Edit');
      await fireEvent.click(editButton);

      // Wait for edit mode and modify name
      await screen.findByTestId('save-button'); // wait for save button to appear

      await flushPromises();

      // Find by display value
      const nameInput = await screen.findByDisplayValue('Test PDF 1');

      expect(nameInput).toBeInTheDocument();

      await fireEvent.input(nameInput, { target: { value: 'Updated Name' } });

      await flushPromises();

      // Click save
      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      await flushPromises();

      expect(authAxios.put).toHaveBeenCalledWith('accounts/assets/1', {
        name: 'Updated Name',
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'Asset updated successfully' },
      });
    });

    it('should handle update error', async () => {
      const errorMessage = 'Update failed';
      jest.mocked(authAxios.put).mockRejectedValueOnce({
        message: errorMessage,
      });

      renderComponent();

      const pdf1 = await screen.findByText('Test PDF 1');
      expect(pdf1).toBeInTheDocument();

      // Click edit and save
      const [editButton] = screen.getAllByText('Edit');
      await fireEvent.click(editButton);

      const saveButton = await screen.findByTestId('save-button'); // wait for save button;
      await fireEvent.click(saveButton);
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: { message: errorMessage },
      });
    });
  });

  describe('Archive functionality', () => {
    it('should archive account asset successfully', async () => {
      renderComponent();

      const pdf1 = await screen.findByText('Test PDF 1');
      expect(pdf1).toBeInTheDocument();

      // Find and click archive button
      const [archiveButton] = screen.getAllByText('Archive');
      await fireEvent.click(archiveButton);

      await flushPromises();

      expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
        'Are you sure you want to archive this Saved PDF?'
      );
      expect(authAxios.post).toHaveBeenCalledWith('accounts/assets/delete', {
        type: 'pdf',
        pdf_id: 1,
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'PDF archived successfully' },
      });
      expect(
        jest
          .mocked(authAxios.get)
          .mock.calls.filter(([url]) => url === 'accounts/assets/pdfs')
      ).toHaveLength(2);
    });

    it('should handle archive error', async () => {
      const errorMessage = 'Archive failed';
      jest.mocked(authAxios.post).mockRejectedValueOnce({
        message: errorMessage,
      });

      renderComponent();

      const pdf1 = await screen.findByText('Test PDF 1');
      expect(pdf1).toBeInTheDocument();

      const [archiveButton] = screen.getAllByText('Archive');
      await fireEvent.click(archiveButton);

      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: { message: errorMessage },
      });
    });
  });

  describe('Upload functionality', () => {
    it('should upload PDF file successfully', async () => {
      const mockFile = new File(['pdf content'], 'test.pdf', {
        type: 'application/pdf',
      });

      renderComponent();

      const pdf1 = await screen.findByText('Test PDF 1');
      expect(pdf1).toBeInTheDocument();

      // Find file input - Element UI creates a hidden input with type="file"
      const fileInput = document.querySelector('input[type="file"]');
      await fireEvent.change(fileInput, {
        target: {
          files: [mockFile],
        },
      });

      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'accounts/assets?path=',
        expect.any(FormData)
      );
      const formDataCall = jest.mocked(authAxios.post).mock.calls.find(
        ([url]) => url === 'accounts/assets?path='
      )?.[1];
      expect(formDataCall).toBeInstanceOf(FormData);
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: { message: 'PDF uploaded successfully' },
      });
      expect(
        jest
          .mocked(authAxios.get)
          .mock.calls.filter(([url]) => url === 'accounts/assets/pdfs')
      ).toHaveLength(2);
    });

    it('should handle upload error', async () => {
      const mockFile = new File(['pdf content'], 'test.pdf', {
        type: 'application/pdf',
      });
      const errorMessage = 'Upload failed';

      jest.mocked(authAxios.post).mockRejectedValueOnce({
        message: errorMessage,
      });

      renderComponent();

      const pdf1 = await screen.findByText('Test PDF 1');
      expect(pdf1).toBeInTheDocument();

      const fileInput = document.querySelector('input[type="file"]');
      await fireEvent.change(fileInput, {
        target: {
          files: [mockFile],
        },
      });

      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: { message: errorMessage },
      });
    });
  });

  describe('Navigation', () => {
    it('should navigate to correct routes when tabs are clicked', async () => {
      const user = userEvent.setup();
      renderComponent();

      await screen.findByText('Saved PDFs');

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
    it('should handle fetch PDFs error', async () => {
      jest.mocked(authAxios.get).mockRejectedValueOnce({
        message: 'Failed to fetch PDFs',
      });

      renderComponent();

      await waitFor(() => {
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'error',
          message: { message: 'Failed to fetch PDFs' },
        });
      });
    });
  });

  describe('Loading states', () => {
    it('should show loading state during operations', async () => {
      // Mock a slow API call
      jest.mocked(authAxios.post).mockImplementationOnce(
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

      const mockFile = new File(['pdf content'], 'test.pdf', {
        type: 'application/pdf',
      });

      renderComponent();

      const pdf1 = await screen.findByText('Test PDF 1');
      expect(pdf1).toBeInTheDocument();

      const fileInput = document.querySelector('input[type="file"]');
      await fireEvent.change(fileInput, {
        target: {
          files: [mockFile],
        },
      });

      await flushPromises();

      // Check for loading indicator (this would depend on how loading is shown in the UI)
      expect(document.querySelector('.surface-overlay')).toBeInTheDocument();

      await waitFor(
        () => {
          expect(document.querySelector('.surface-overlay')).toBeNull();
        },
        { timeout: 150 }
      );
    });
  });
});
