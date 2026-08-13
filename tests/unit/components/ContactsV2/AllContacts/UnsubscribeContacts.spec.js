import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import authAxios from '@/api/AuthAxios';
import UnsubscribeContacts from '@/components/ContactsV2/AllContacts/UnsubscribeContacts.vue';
import {
  mockToastService,
  createProviderWrapper,
  axiosHttpErr,
} from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
};

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => mockRouter,
}));

jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    getters: {},
  },
}));

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('UnsubscribeContacts.vue', () => {
  const renderComponent = () => {
    const TestWrapper = createProviderWrapper(UnsubscribeContacts);
    return render(TestWrapper, {
      stubs: {
        ApolloToast: true,
      },
    });
  };

  const getFileInput = (container) => container.querySelector('#csv_file');

  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      contacts: { message: 'Unsubscribed' },
      'contacts/upload-unsubscribes': { message: 'Uploaded' },
    });
    mockRouter.push.mockClear();
    mockToastService.addToast.mockClear();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders all main sections and form elements', () => {
    renderComponent();
    expect(
      screen.getByText('Manually unsubscribe contacts')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Unsubscribe in bulk from CSV')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Unsubscribe a single contact')
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Upload CSV/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Unsubscribe Contact/i })
    ).toBeInTheDocument();
  });

  it('updates file name and enables upload button when file is selected', async () => {
    const { container } = renderComponent();
    const fileInput = getFileInput(container);
    expect(fileInput).toBeInTheDocument();

    const file = new File(['test content'], 'test.csv', { type: 'text/csv' });

    await fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText('test.csv')).toBeInTheDocument();
      const uploadButton = screen.getByRole('button', { name: /Upload CSV/i });
      expect(uploadButton).not.toBeDisabled();
    });
  });

  it('disables upload button when no file is selected', () => {
    renderComponent();
    const uploadButton = screen.getByRole('button', { name: /Upload CSV/i });
    expect(uploadButton).toBeDisabled();
  });

  it('successfully uploads CSV, shows success toast, and resets form', async () => {
    const { container } = renderComponent();

    let fileInput;
    await waitFor(() => {
      fileInput = getFileInput(container);
      expect(fileInput).toBeInTheDocument();
    });

    const file = new File(['test content'], 'test.csv', { type: 'text/csv' });

    await fireEvent.change(fileInput, { target: { files: [file] } });

    const uploadButton = screen.getByRole('button', { name: /Upload CSV/i });
    await fireEvent.click(uploadButton);

    await waitFor(() => {
      expect(authAxios.post).toHaveBeenCalledTimes(1);
      const formData = jest.mocked(authAxios.post).mock.calls[0][1];
      const uploadedFile = formData.get('csv_file');
      expect(uploadedFile.name).toBe('test.csv');
    });

    expect(mockToastService.addToast).toHaveBeenCalledWith({
      variant: 'success',
      caption: 'Contacts unsubscribed from CSV file successfully!',
    });

    await waitFor(() => {
      expect(screen.queryByText('test.csv')).not.toBeInTheDocument();
      expect(getFileInput(container).value).toBe('');
      expect(
        screen.getByRole('button', { name: /Upload CSV/i })
      ).toBeDisabled();
    });
  });

  it('disables unsubscribe button when email is invalid or empty', () => {
    renderComponent();
    const unsubscribeButton = screen.getByRole('button', {
      name: /Unsubscribe Contact/i,
    });
    expect(unsubscribeButton).toBeDisabled();
  });

  it('successfully unsubscribes contact, shows success toast, and resets form', async () => {
    renderComponent();
    const emailInput = screen.getByLabelText(/Email Address/i);

    await fireEvent.input(emailInput, {
      target: { value: 'test@example.com' },
    });

    const unsubscribeButton = screen.getByRole('button', {
      name: /Unsubscribe Contact/i,
    });
    await fireEvent.click(unsubscribeButton);

    await waitFor(() => {
      expect(authAxios.post).toHaveBeenCalledWith('contacts', {
        email: 'test@example.com',
        type: 'unsubscribe',
      });
    });

    expect(mockToastService.addToast).toHaveBeenCalledWith({
      variant: 'success',
      caption: 'Contact unsubscribed successfully!',
    });

    await waitFor(() => {
      expect(emailInput.value).toBe('');
    });
  });

  it('handles unsubscribe contact API error with toast', async () => {
    const error = new Error('Failed to unsubscribe contact');
    jest.mocked(authAxios.post).mockRejectedValueOnce(error);

    renderComponent();
    const emailInput = screen.getByLabelText(/Email Address/i);
    await fireEvent.input(emailInput, {
      target: { value: 'test@example.com' },
    });

    const unsubscribeButton = screen.getByRole('button', {
      name: /Unsubscribe Contact/i,
    });
    await fireEvent.click(unsubscribeButton);

    await waitFor(() => {
      expect(authAxios.post).toHaveBeenCalled();
      expect(mockToastService.addToast).toHaveBeenCalledWith({
        variant: 'warning',
        caption: 'Failed to unsubscribe contact',
      });
    });
  });

  it('handles CSV upload API error with toast', async () => {
    const error = { message: 'Failed to unsubscribe contacts from CSV file' };
    jest.mocked(authAxios.post).mockRejectedValueOnce(error);

    const { container } = renderComponent();
    const fileInput = getFileInput(container);
    const file = new File(['test content'], 'test.csv', { type: 'text/csv' });

    await fireEvent.change(fileInput, { target: { files: [file] } });

    const uploadButton = screen.getByRole('button', { name: /Upload CSV/i });
    await fireEvent.click(uploadButton);

    await waitFor(() => {
      expect(authAxios.post).toHaveBeenCalled();
      expect(mockToastService.addToast).toHaveBeenCalledWith({
        variant: 'warning',
        caption: 'Failed to unsubscribe contacts from CSV file',
      });
    });
  });

  it('uses csv_file validation error from Axios response on CSV upload failure', async () => {
    jest.mocked(authAxios.post).mockRejectedValueOnce(
      axiosHttpErr(422, {
        message: 'The given data was invalid.',
        errors: { csv_file: ['Invalid CSV format'] },
      })
    );

    const { container } = renderComponent();
    const fileInput = getFileInput(container);
    const file = new File(['test content'], 'test.csv', { type: 'text/csv' });

    await fireEvent.change(fileInput, { target: { files: [file] } });
    await fireEvent.click(screen.getByRole('button', { name: /Upload CSV/i }));

    await waitFor(() => {
      expect(mockToastService.addToast).toHaveBeenCalledWith({
        variant: 'warning',
        caption: 'Invalid CSV format',
      });
    });
  });

  it('shows header title toast when CSV is missing Email column', async () => {
    const emailColumnError =
      'Please make sure that your CSV file has a column named "Email".';
    jest.mocked(authAxios.post).mockRejectedValueOnce(
      axiosHttpErr(400, { message: emailColumnError })
    );

    const { container } = renderComponent();
    const fileInput = getFileInput(container);
    const file = new File(['test content'], 'test.csv', { type: 'text/csv' });

    await fireEvent.change(fileInput, { target: { files: [file] } });
    await fireEvent.click(screen.getByRole('button', { name: /Upload CSV/i }));

    await waitFor(() => {
      expect(mockToastService.addToast).toHaveBeenCalledWith({
        title: 'Unable to find valid headers',
        variant: 'warning',
        caption: emailColumnError,
      });
    });
  });
});
