import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/vue';
import AllContactsSnackbar from '@/components/ContactsV2/AllContacts/AllContactsSnackbar.vue';
import * as contactsApi from '@/api/contacts.api';
import * as api from '@/api';

// Mock API functions
jest.mock('@/api/contacts.api', () => ({
  removeContacts: jest.fn(),
  subscribeContacts: jest.fn(),
  unsubscribeContacts: jest.fn(),
  unarchiveContacts: jest.fn(),
  getCustomTags: jest.fn(),
  addCustomTag: jest.fn(),
  addContactCustomTagMass: jest.fn(),
}));

jest.mock('@/api', () => ({
  unarchiveContactsStatus: jest.fn(),
}));

/** Resolves the primary confirm button inside the open modal identified by its title text. */
async function getPrimaryActionInModalWithTitle(titleText) {
  await waitFor(() => {
    expect(screen.getByText(titleText)).toBeInTheDocument();
  });
  const titleEl = screen.getByText(titleText);
  const modal = titleEl.closest('xpl-modal');
  expect(modal).toBeTruthy();
  const btn = modal.querySelector('[data-testid="primary-action"]');
  expect(btn).toBeTruthy();
  return btn;
}

describe('AllContactsSnackbar.vue', () => {
  const mockAddToast = jest.fn();
  const mockRefreshCallback = jest.fn().mockResolvedValue();

  const defaultProps = {
    selectedContacts: {
      'contact-1': { id: 'contact-1' },
      'contact-2': { id: 'contact-2' },
    },
    selectedEverything: false,
    refreshCallback: mockRefreshCallback,
    totalContacts: 100,
    isArchived: false,
  };

  const renderComponent = (props = {}) => {
    const TestWrapper = {
      template: `<AllContactsSnackbar
        v-bind="$attrs"
        @unselectAll="$emit('unselectAll')"
        @pollingStatusChange="$emit('pollingStatusChange', $event)"
      />`,
      components: { AllContactsSnackbar },
      provide() {
        return {
          toastService: { addToast: mockAddToast },
        };
      },
    };

    return render(TestWrapper, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: ['xpl-icon'],
      },
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    contactsApi.getCustomTags.mockResolvedValue({ tags: [] });
    api.unarchiveContactsStatus.mockResolvedValue({
      processing_count: 0,
      failed_count: 0,
    });
  });

  describe('Component Rendering', () => {
    it('does not render toolbar when no contacts are selected', () => {
      const { container } = renderComponent({
        selectedContacts: {},
      });

      expect(container.querySelector('.xpl-toolbar')).not.toBeInTheDocument();
    });

    it('renders toolbar with action buttons when contacts are selected', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getAllByText('Tag Management').length).toBeGreaterThan(0);
        expect(
          screen.getAllByText('Email Subscription Status').length
        ).toBeGreaterThan(0);
        expect(screen.getAllByText('Archive').length).toBeGreaterThan(0);
      });
    });

    it('hides Email Opt-In and Archive Selected when selectedEverything is true', async () => {
      renderComponent({ selectedEverything: true });

      await waitFor(() => {
        expect(screen.getAllByText('Tag Management').length).toBeGreaterThan(0);
      });

      expect(
        screen.queryByText('Email Subscription Status')
      ).not.toBeInTheDocument();
      expect(screen.getAllByText('Archive').length).toBe(1);
    });

    it('hides Tag Management when isArchived is true', async () => {
      const { container } = renderComponent({ isArchived: true });

      await waitFor(() => {
        expect(screen.getAllByText('Unarchive').length).toBeGreaterThan(0);
      });

      const toolbar = container.querySelector('xpl-toolbar');
      expect(toolbar).toBeTruthy();
      expect(
        within(toolbar).queryByText('Tag Management')
      ).not.toBeInTheDocument();
    });

    it('hides Email Subscription Status when isArchived is true', async () => {
      renderComponent({ isArchived: true });

      await waitFor(() => {
        expect(screen.getAllByText('Unarchive').length).toBeGreaterThan(0);
      });

      expect(
        screen.queryByText('Email Subscription Status')
      ).not.toBeInTheDocument();
    });
  });

  describe('Selected Items Count', () => {
    it('shows totalContacts count when selectedEverything is true', async () => {
      const { container } = renderComponent({
        selectedEverything: true,
        totalContacts: 250,
        selectedContacts: {},
      });

      await waitFor(() => {
        const toolbar = container.querySelector('xpl-toolbar');
        expect(toolbar).toBeInTheDocument();
        // Check that the toolbar receives totalContacts as selected-item-count
        expect(toolbar.getAttribute('selected-item-count')).toBe('250');
      });
    });

    it('shows count of selectedContacts when selectedEverything is false', async () => {
      const { container } = renderComponent({
        selectedEverything: false,
        totalContacts: 100,
        selectedContacts: {
          'contact-1': { id: 'contact-1' },
          'contact-2': { id: 'contact-2' },
          'contact-3': { id: 'contact-3' },
        },
      });

      await waitFor(() => {
        const toolbar = container.querySelector('xpl-toolbar');
        expect(toolbar).toBeInTheDocument();
        // Check that the toolbar receives the count of selectedContacts as selected-item-count
        expect(toolbar.getAttribute('selected-item-count')).toBe('3');
      });
    });
  });

  describe('Archive Selected - Modal Flow', () => {
    it('opens Archive modal when Archive Selected is clicked', async () => {
      renderComponent();

      const removeButton = screen.getAllByText('Archive')[0];
      await fireEvent.click(removeButton);

      await waitFor(() => {
        expect(screen.getByText('Archive Contacts')).toBeInTheDocument();
      });
    });

    it('closes modal when cancel is clicked', async () => {
      const { container } = renderComponent();

      await fireEvent.click(screen.getAllByText('Archive')[0]);

      await waitFor(() => {
        expect(screen.getByText('Archive Contacts')).toBeInTheDocument();
      });

      // Verify modal is open
      const openModal = container.querySelector('xpl-modal[is-open="true"]');
      expect(openModal).toBeInTheDocument();

      // Use getAllByText since there are multiple Cancel buttons (one per modal)
      const cancelButtons = screen.getAllByText('Cancel');
      await fireEvent.click(cancelButtons[0]);

      // Verify modal is closed (is-open is no longer true)
      await waitFor(() => {
        const closedModal = container.querySelector(
          'xpl-modal[is-open="true"][variant="danger"]'
        );
        expect(closedModal).not.toBeInTheDocument();
      });
    });

    it('calls ArchiveContacts API when confirmed', async () => {
      contactsApi.removeContacts.mockResolvedValue({
        message: 'Contacts deleted successfully',
      });

      renderComponent();

      const archiveButtons = screen.getAllByText('Archive');
      await fireEvent.click(archiveButtons[archiveButtons.length - 1]);

      await waitFor(() => {
        expect(screen.getByText('Archive Contacts')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getAllByText('Archive')[0]);

      await waitFor(() => {
        expect(contactsApi.removeContacts).toHaveBeenCalledWith([
          'contact-1',
          'contact-2',
        ]);
      });
    });

    it('shows success toast after successful deletion', async () => {
      const successMessage = 'Contact(s) successfully archived.';
      contactsApi.removeContacts.mockResolvedValue({
        message: successMessage,
      });

      renderComponent();

      await fireEvent.click(screen.getAllByText('Archive')[0]);

      const archiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Archive Contacts');
      await fireEvent.click(archiveConfirmButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: successMessage,
          variant: 'success',
        });
      });
    });

    it('shows error toast when deletion fails', async () => {
      const error = { message: 'Failed to delete contacts' };
      contactsApi.removeContacts.mockRejectedValue(error);

      renderComponent();

      await fireEvent.click(screen.getAllByText('Archive')[0]);

      const archiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Archive Contacts');
      await fireEvent.click(archiveConfirmButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Error Archiving Contacts',
          caption: error,
          variant: 'warning',
        });
      });
    });

    it('emits unselectAll and calls refreshCallback after successful deletion', async () => {
      contactsApi.removeContacts.mockResolvedValue({
        message: 'Success',
      });

      const { emitted } = renderComponent();

      await fireEvent.click(screen.getAllByText('Archive')[0]);

      const archiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Archive Contacts');
      await fireEvent.click(archiveConfirmButton);

      await waitFor(() => {
        expect(emitted('unselectAll')).toBeTruthy();
        expect(mockRefreshCallback).toHaveBeenCalled();
      });
    });

    it('emits unselectAll only after refreshCallback resolves (avoids modal count dropping to 0 early)', async () => {
      const callOrder = [];
      contactsApi.removeContacts.mockImplementation(async () => {
        callOrder.push('removeContacts');
        return { message: 'Success' };
      });
      mockRefreshCallback.mockImplementation(async () => {
        callOrder.push('refreshCallback');
      });

      const TestWrapper = {
        template: `<AllContactsSnackbar
          v-bind="$attrs"
          @unselectAll="onUnselect"
          @pollingStatusChange="$emit('pollingStatusChange', $event)"
        />`,
        components: { AllContactsSnackbar },
        methods: {
          onUnselect() {
            callOrder.push('unselectAll');
          },
        },
        provide() {
          return {
            toastService: { addToast: mockAddToast },
          };
        },
      };

      render(TestWrapper, {
        props: { ...defaultProps },
        global: {
          stubs: ['xpl-icon'],
        },
      });

      await fireEvent.click(screen.getAllByText('Archive')[0]);
      const archiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Archive Contacts');
      await fireEvent.click(archiveConfirmButton);

      await waitFor(() => {
        expect(callOrder).toEqual([
          'removeContacts',
          'refreshCallback',
          'unselectAll',
        ]);
      });
    });

    it('does not emit unselectAll when archive API fails', async () => {
      const error = { message: 'Failed' };
      contactsApi.removeContacts.mockRejectedValue(error);

      const { emitted } = renderComponent();

      await fireEvent.click(screen.getAllByText('Archive')[0]);
      const archiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Archive Contacts');
      await fireEvent.click(archiveConfirmButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Error Archiving Contacts',
          caption: error,
          variant: 'warning',
        });
      });

      expect(emitted('unselectAll')).toBeUndefined();
    });

    it('emits unselectAll when removeContacts succeeds but refreshCallback rejects', async () => {
      contactsApi.removeContacts.mockResolvedValue({
        message: 'Success',
      });
      const refreshError = new Error('Refresh failed');
      mockRefreshCallback.mockRejectedValueOnce(refreshError);

      const { emitted } = renderComponent();

      await fireEvent.click(screen.getAllByText('Archive')[0]);
      const archiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Archive Contacts');
      await fireEvent.click(archiveConfirmButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Error Archiving Contacts',
          caption: refreshError,
          variant: 'warning',
        });
      });

      expect(emitted('unselectAll')).toBeTruthy();
    });
  });

  describe('Email Opt-In Dropdown', () => {
    it('shows subscribe and unsubscribe options when clicked', async () => {
      renderComponent();

      await fireEvent.click(screen.getByText('Email Subscription Status'));

      await waitFor(() => {
        expect(screen.getByText('Subscribe to Email')).toBeInTheDocument();
        expect(screen.getByText('Unsubscribe from Email')).toBeInTheDocument();
      });
    });
  });

  describe('Subscribe - Modal Flow', () => {
    it('opens subscription modal when Subscribe Selected is clicked', async () => {
      renderComponent();

      await fireEvent.click(screen.getByText('Email Subscription Status'));

      await waitFor(() => {
        expect(screen.getByText('Subscribe to Email')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Subscribe to Email'));

      await waitFor(() => {
        expect(screen.getByText('Subscribe Contacts')).toBeInTheDocument();
      });
    });

    it('calls subscribeContacts API when confirmed', async () => {
      contactsApi.subscribeContacts.mockResolvedValue({
        message: 'Contacts subscribed successfully',
      });

      renderComponent();

      await fireEvent.click(screen.getByText('Email Subscription Status'));
      await waitFor(() => {
        expect(screen.getByText('Subscribe to Email')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Subscribe to Email'));
      await waitFor(() => {
        expect(screen.getByText('Subscribe Contacts')).toBeInTheDocument();
      });

      // Click the Subscribe button in the modal
      const subscribeButtons = screen.getAllByText('Subscribe');
      await fireEvent.click(subscribeButtons[subscribeButtons.length - 1]);

      await waitFor(() => {
        expect(contactsApi.subscribeContacts).toHaveBeenCalledWith([
          'contact-1',
          'contact-2',
        ]);
      });
    });

    it('shows success toast after successful subscription', async () => {
      const successMessage = 'Contacts subscribed successfully';
      contactsApi.subscribeContacts.mockResolvedValue({
        message: successMessage,
      });

      renderComponent();

      await fireEvent.click(screen.getByText('Email Subscription Status'));
      await waitFor(() => {
        expect(screen.getByText('Subscribe to Email')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Subscribe to Email'));
      await waitFor(() => {
        expect(screen.getByText('Subscribe Contacts')).toBeInTheDocument();
      });

      const subscribeButtons = screen.getAllByText('Subscribe');
      await fireEvent.click(subscribeButtons[subscribeButtons.length - 1]);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Email Subscription Updated',
          caption: successMessage,
          variant: 'success',
        });
      });
    });

    it('shows error toast when subscription fails', async () => {
      const error = { message: 'Failed to subscribe contacts' };
      contactsApi.subscribeContacts.mockRejectedValue(error);

      renderComponent();

      await fireEvent.click(screen.getByText('Email Subscription Status'));
      await waitFor(() => {
        expect(screen.getByText('Subscribe to Email')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Subscribe to Email'));
      await waitFor(() => {
        expect(screen.getByText('Subscribe Contacts')).toBeInTheDocument();
      });

      const subscribeButtons = screen.getAllByText('Subscribe');
      await fireEvent.click(subscribeButtons[subscribeButtons.length - 1]);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Error Updating Subscription',
          caption: error,
          variant: 'warning',
        });
      });
    });
  });

  describe('Unsubscribe - Modal Flow', () => {
    it('opens unsubscription modal when Unsubscribe Selected is clicked', async () => {
      renderComponent();

      await fireEvent.click(screen.getByText('Email Subscription Status'));

      await waitFor(() => {
        expect(screen.getByText('Unsubscribe from Email')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Unsubscribe from Email'));

      await waitFor(() => {
        expect(screen.getByText('Unsubscribe Contacts')).toBeInTheDocument();
      });
    });

    it('calls unsubscribeContacts API when confirmed', async () => {
      contactsApi.unsubscribeContacts.mockResolvedValue({
        message: 'Contacts unsubscribed successfully',
      });

      renderComponent();

      await fireEvent.click(screen.getByText('Email Subscription Status'));
      await waitFor(() => {
        expect(screen.getByText('Unsubscribe from Email')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Unsubscribe from Email'));
      await waitFor(() => {
        expect(screen.getByText('Unsubscribe Contacts')).toBeInTheDocument();
      });

      const unsubscribeButtons = screen.getAllByText('Unsubscribe');
      await fireEvent.click(unsubscribeButtons[unsubscribeButtons.length - 1]);

      await waitFor(() => {
        expect(contactsApi.unsubscribeContacts).toHaveBeenCalledWith([
          'contact-1',
          'contact-2',
        ]);
      });
    });

    it('shows success toast after successful unsubscription', async () => {
      const successMessage = 'Contacts unsubscribed successfully';
      contactsApi.unsubscribeContacts.mockResolvedValue({
        message: successMessage,
      });

      renderComponent();

      await fireEvent.click(screen.getByText('Email Subscription Status'));
      await waitFor(() => {
        expect(screen.getByText('Unsubscribe from Email')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Unsubscribe from Email'));
      await waitFor(() => {
        expect(screen.getByText('Unsubscribe Contacts')).toBeInTheDocument();
      });

      const unsubscribeButtons = screen.getAllByText('Unsubscribe');
      await fireEvent.click(unsubscribeButtons[unsubscribeButtons.length - 1]);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Email Subscription Updated',
          caption: successMessage,
          variant: 'success',
        });
      });
    });

    it('shows error toast when unsubscription fails', async () => {
      const error = { message: 'Failed to unsubscribe contacts' };
      contactsApi.unsubscribeContacts.mockRejectedValue(error);

      renderComponent();

      await fireEvent.click(screen.getByText('Email Subscription Status'));
      await waitFor(() => {
        expect(screen.getByText('Unsubscribe from Email')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Unsubscribe from Email'));
      await waitFor(() => {
        expect(screen.getByText('Unsubscribe Contacts')).toBeInTheDocument();
      });

      const unsubscribeButtons = screen.getAllByText('Unsubscribe');
      await fireEvent.click(unsubscribeButtons[unsubscribeButtons.length - 1]);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Error Updating Subscription',
          caption: error,
          variant: 'warning',
        });
      });
    });
  });

  describe('Manage Tags Dropdown', () => {
    it('shows tag and untag options when clicked', async () => {
      renderComponent();

      await fireEvent.click(screen.getAllByText('Tag Management')[0]);

      await waitFor(() => {
        expect(screen.getByText('Add Tag')).toBeInTheDocument();
        expect(screen.getByText('Remove Tag')).toBeInTheDocument();
      });
    });

    it('opens tag modal when Add Tag is clicked', async () => {
      renderComponent();

      await fireEvent.click(screen.getAllByText('Tag Management')[0]);

      await waitFor(() => {
        expect(screen.getByText('Add Tag')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Add Tag'));

      await waitFor(() => {
        expect(screen.getAllByText('Tag Management').length).toBeGreaterThan(1);
      });
    });

    it('opens tag modal when Remove Tag is clicked', async () => {
      renderComponent();

      await fireEvent.click(screen.getAllByText('Tag Management')[0]);

      await waitFor(() => {
        expect(screen.getByText('Remove Tag')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Remove Tag'));

      await waitFor(() => {
        expect(screen.getAllByText('Tag Management').length).toBeGreaterThan(1);
      });
    });
  });

  describe('Unarchive Selected - Polling Behavior', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
      jest.clearAllTimers();
    });

    it('shows Unarchive button when isArchived is true', async () => {
      renderComponent({ isArchived: true });
      await waitFor(() => {
        expect(screen.getAllByText('Unarchive').length).toBeGreaterThan(0);
      });
    });

    it('hides Unarchive button when isArchived is false', () => {
      const { container } = renderComponent({ isArchived: false });
      const actionsRight = container.querySelector('.actions-right-container');
      expect(actionsRight).toBeInTheDocument();
      expect(
        within(actionsRight).queryByText('Unarchive')
      ).not.toBeInTheDocument();
    });

    it('opens Unarchive modal when Unarchive is clicked', async () => {
      renderComponent({ isArchived: true });
      await fireEvent.click(screen.getAllByText('Unarchive')[0]);
      await waitFor(() => {
        expect(screen.getByText('Unarchive Contacts')).toBeInTheDocument();
      });
    });

    it('emits pollingStatusChange when unarchive starts', async () => {
      contactsApi.unarchiveContacts.mockResolvedValue({ count: 2 });
      api.unarchiveContactsStatus.mockResolvedValue({
        processing_count: 1,
        failed_count: 0,
        processing: { 1: {} },
      });

      const { emitted } = renderComponent({ isArchived: true });

      // Wait for initial status check to complete
      await waitFor(() => {
        expect(api.unarchiveContactsStatus).toHaveBeenCalled();
      });

      await fireEvent.click(screen.getAllByText('Unarchive')[0]);
      const unarchiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Unarchive Contacts');
      await fireEvent.click(unarchiveConfirmButton);

      // Wait for the API call to be made (event is emitted synchronously before this)
      await waitFor(() => {
        expect(contactsApi.unarchiveContacts).toHaveBeenCalled();
      });

      // Check that the event was emitted (similar to how unselectAll is checked)
      await waitFor(() => {
        expect(emitted('pollingStatusChange')).toBeTruthy();
      });
    });

    it('shows success toast when all contacts unarchived', async () => {
      contactsApi.unarchiveContacts.mockResolvedValue({ count: 2 });
      api.unarchiveContactsStatus.mockResolvedValue({
        processing_count: 0,
        failed_count: 0,
        processing: {},
      });

      renderComponent({ isArchived: true });
      await fireEvent.click(screen.getAllByText('Unarchive')[0]);
      const unarchiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Unarchive Contacts');
      await fireEvent.click(unarchiveConfirmButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: '2 contact(s) have been unarchived.',
          variant: 'success',
        });
      });
    });

    it('shows warning toast when some contacts fail', async () => {
      contactsApi.unarchiveContacts.mockResolvedValue({ count: 2 });
      api.unarchiveContactsStatus.mockResolvedValue({
        processing_count: 0,
        failed_count: 1,
        processing: {},
        failed: { 2: {} },
      });

      renderComponent({ isArchived: true });
      await fireEvent.click(screen.getAllByText('Unarchive')[0]);
      const unarchiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Unarchive Contacts');
      await fireEvent.click(unarchiveConfirmButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Unarchive Completed with Errors',
          caption: '1 contact(s) failed to unarchive.',
          variant: 'warning',
        });
      });
    });

    it('does not poll for single contact', async () => {
      contactsApi.unarchiveContacts.mockResolvedValue({
        count: 1,
        message: 'Contact unarchived',
      });

      renderComponent({
        isArchived: true,
        selectedContacts: { 1: true },
      });

      // Wait for initial status check to complete (happens on mount when isArchived is true)
      await waitFor(() => {
        expect(api.unarchiveContactsStatus).toHaveBeenCalled();
      });

      // Clear the mock to only count calls after unarchive action
      api.unarchiveContactsStatus.mockClear();

      await fireEvent.click(screen.getAllByText('Unarchive')[0]);
      const unarchiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Unarchive Contacts');
      await fireEvent.click(unarchiveConfirmButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Contact unarchived',
          variant: 'success',
        });
      });

      // Should not poll after unarchive action for single contact
      expect(api.unarchiveContactsStatus).not.toHaveBeenCalled();
    });

    it('shows error toast when unarchive API fails', async () => {
      const error = { message: 'Server error' };
      contactsApi.unarchiveContacts.mockRejectedValue(error);

      renderComponent({ isArchived: true });
      await fireEvent.click(screen.getAllByText('Unarchive')[0]);
      const unarchiveConfirmButton =
        await getPrimaryActionInModalWithTitle('Unarchive Contacts');
      await fireEvent.click(unarchiveConfirmButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Error Unarchiving Contacts',
          caption: error,
          variant: 'warning',
        });
      });
    });
  });
});
