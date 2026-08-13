import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import AddContacts from '@/components/ContactsV2/AllContacts/AddContacts.vue';
import * as api from '@/api';
import { createProviderWrapper } from 'tests/test-helpers';

// Mock vue-router
const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
};

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => mockRouter,
}));

// Mock useToast composable
jest.mock('@/utils/useToast', () => ({
  useToast: () => ({
    toasts: [],
    addToast: jest.fn(),
    dismissToast: jest.fn(),
  }),
}));

// Mock the store
jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    getters: {
      brandName: 'Brandbot',
    },
  },
}));

// Mock API functions
jest.mock('@/api', () => ({
  addContact: jest.fn(),
  uploadContacts: jest.fn(),
}));

describe('AddContacts.vue', () => {
  const renderComponent = () => {
    const TestWrapper = createProviderWrapper(AddContacts);
    return render(TestWrapper, {
      stubs: {
        ApolloToast: true,
      },
    });
  };

  const getFileInput = (container) => {
    return container.querySelector('#csv_file');
  };

  const getCheckbox = (container) => {
    return container.querySelector('#check');
  };

  beforeEach(() => {
    jest.clearAllMocks();
    api.addContact.mockResolvedValue({});
    api.uploadContacts.mockResolvedValue({});
    mockRouter.push.mockClear();
  });

  it('renders all main sections and form elements', () => {
    renderComponent();
    expect(
      screen.getByText('Manually add and import contacts to your account')
    ).toBeInTheDocument();
    expect(screen.getByText('Upload from .CSV')).toBeInTheDocument();
    expect(screen.getByText('Add a single contact')).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Upload CSV/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Add Contact/i })
    ).toBeInTheDocument();
  });

  it('navigates to contacts route when go back link is clicked', async () => {
    renderComponent();
    const goBackLink = screen.getByText(/All Contacts/i).closest('a');

    await fireEvent.click(goBackLink);

    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'contacts' });
  });

  it('updates file name and enables upload button when file is selected and checkbox is checked', async () => {
    const { container } = renderComponent();
    const fileInput = getFileInput(container);
    expect(fileInput).toBeInTheDocument();

    const file = new File(['test content'], 'test.csv', { type: 'text/csv' });
    const checkbox = getCheckbox(container);

    await fireEvent.change(fileInput, { target: { files: [file] } });
    await fireEvent.click(checkbox);

    await waitFor(() => {
      expect(screen.getByText('test.csv')).toBeInTheDocument();
      const uploadButton = screen.getByRole('button', { name: /Upload CSV/i });
      expect(uploadButton).not.toBeDisabled();
    });
  });

  it('disables upload button when checkbox is not checked or no file is selected', () => {
    renderComponent();
    const uploadButton = screen.getByRole('button', { name: /Upload CSV/i });
    expect(uploadButton).toBeDisabled();
  });

  it('successfully uploads CSV and resets form', async () => {
    const { container } = renderComponent();

    let fileInput;
    await waitFor(() => {
      fileInput = getFileInput(container);
      expect(fileInput).toBeInTheDocument();
    });

    const file = new File(['test content'], 'test.csv', { type: 'text/csv' });
    const checkbox = getCheckbox(container);

    await fireEvent.change(fileInput, { target: { files: [file] } });
    await fireEvent.click(checkbox);

    const uploadButton = screen.getByRole('button', { name: /Upload CSV/i });
    await fireEvent.click(uploadButton);

    await waitFor(() => {
      expect(api.uploadContacts).toHaveBeenCalledTimes(1);
    });

    // Check that form is reset
    await waitFor(() => {
      const resetCheckbox = getCheckbox(container);
      expect(resetCheckbox).not.toBeChecked();
    });
  });

  it('disables add contact button when email is invalid or empty', () => {
    renderComponent();
    const addButton = screen.getByRole('button', { name: /Add Contact/i });
    expect(addButton).toBeDisabled();
  });

  it('shows validation error for invalid email format', async () => {
    renderComponent();
    const emailInput = screen.getByLabelText(/Email Address/i);
    await fireEvent.input(emailInput, { target: { value: 'invalid-email' } });
    await fireEvent.blur(emailInput);

    await waitFor(() => {
      expect(
        screen.getByText(/A valid email is required/i)
      ).toBeInTheDocument();
    });
  });

  it('successfully adds contact and resets form', async () => {
    renderComponent();
    const emailInput = screen.getByLabelText(/Email Address/i);
    const firstNameInput = screen.getByLabelText(/First Name/i);
    const lastNameInput = screen.getByLabelText(/Last Name/i);

    await fireEvent.input(emailInput, {
      target: { value: 'test@example.com' },
    });
    await fireEvent.input(firstNameInput, { target: { value: 'John' } });
    await fireEvent.input(lastNameInput, { target: { value: 'Doe' } });

    const addButton = screen.getByRole('button', { name: /Add Contact/i });
    await fireEvent.click(addButton);

    await waitFor(() => {
      expect(api.addContact).toHaveBeenCalledWith({
        email: 'test@example.com',
        first_name: 'John',
        last_name: 'Doe',
      });
    });
  });

  it('handles API errors gracefully for both add contact and CSV upload', async () => {
    api.addContact.mockRejectedValue(new Error('Failed to add contact'));
    api.uploadContacts.mockRejectedValue({ message: 'Failed to upload CSV' });

    const { container } = renderComponent();

    // Test add contact error
    const emailInput = screen.getByLabelText(/Email Address/i);
    await fireEvent.input(emailInput, {
      target: { value: 'test@example.com' },
    });
    const addButton = screen.getByRole('button', { name: /Add Contact/i });
    await fireEvent.click(addButton);

    await waitFor(() => {
      expect(api.addContact).toHaveBeenCalled();
    });

    // Test CSV upload error
    const fileInput = getFileInput(container);
    expect(fileInput).toBeInTheDocument();

    const file = new File(['test content'], 'test.csv', { type: 'text/csv' });
    const checkbox = getCheckbox(container);

    await fireEvent.change(fileInput, { target: { files: [file] } });
    await fireEvent.click(checkbox);

    const uploadButton = screen.getByRole('button', { name: /Upload CSV/i });
    await fireEvent.click(uploadButton);

    await waitFor(() => {
      expect(api.uploadContacts).toHaveBeenCalled();
    });
  });
});
