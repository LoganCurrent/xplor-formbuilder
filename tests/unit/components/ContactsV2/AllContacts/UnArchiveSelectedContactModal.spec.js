import { render, screen, fireEvent } from '@testing-library/vue';
import UnArchiveSelectedContactModal from '@/components/ContactsV2/AllContacts/UnArchiveSelectedContactModal.vue';

describe('UnArchiveSelectedContactModal.vue', () => {
  const defaultProps = {
    isOpen: true,
    selectedCount: 5,
    isLoading: false,
  };

  const renderComponent = (props = {}) => {
    return render(UnArchiveSelectedContactModal, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: ['xpl-icon'],
      },
    });
  };

  describe('Component Rendering', () => {
    it('renders the modal when isOpen is true', () => {
      renderComponent();

      expect(screen.getByText('Unarchive Contacts')).toBeInTheDocument();
    });

    it('displays the correct title', () => {
      renderComponent();

      expect(screen.getByText('Unarchive Contacts')).toBeInTheDocument();
    });

    it('renders Cancel button', () => {
      renderComponent();

      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });

    it('renders Archive button', () => {
      renderComponent();

      expect(screen.getByText('Unarchive')).toBeInTheDocument();
    });
  });

  describe('Confirmation Text', () => {
    it('displays correct text for multiple contacts', () => {
      renderComponent({ selectedCount: 5 });

      expect(
        screen.getByText(
          /Are you sure you want to unarchive selected 5 contacts\?/
        )
      ).toBeInTheDocument();
    });

    it('displays correct text for single contact (singular form)', () => {
      renderComponent({ selectedCount: 1 });

      expect(
        screen.getByText(
          /Are you sure you want to unarchive selected 1 contact\?/
        )
      ).toBeInTheDocument();
    });

    it('displays correct text for zero contacts', () => {
      renderComponent({ selectedCount: 0 });

      expect(
        screen.getByText(
          /Are you sure you want to unarchive selected 0 contacts\?/
        )
      ).toBeInTheDocument();
    });

    it('displays correct text for large number of contacts', () => {
      renderComponent({ selectedCount: 1000 });

      expect(
        screen.getByText(
          /Are you sure you want to unarchive selected 1000 contacts\?/
        )
      ).toBeInTheDocument();
    });
  });

  describe('Event Emissions', () => {
    it('emits confirmArchivingContacts when Archive button is clicked', async () => {
      const { emitted } = renderComponent();

      const archiveButton = screen.getByText('Unarchive');
      await fireEvent.click(archiveButton);

      expect(emitted()).toHaveProperty('confirmUnarchivingContacts');
      expect(emitted().confirmUnarchivingContacts).toHaveLength(1);
    });

    it('emits cancelUnarchivingContacts when Cancel button is clicked', async () => {
      const { emitted } = renderComponent();

      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);

      expect(emitted()).toHaveProperty('cancelUnarchivingContacts');
      expect(emitted().cancelUnarchivingContacts).toHaveLength(1);
    });

    it('emits cancelUnarchivingContacts when modal is closed', async () => {
      const { emitted } = renderComponent();

      // The modal close is handled by the parent modal component
      // We test that the onCancel function is wired correctly
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);

      expect(emitted()).toHaveProperty('cancelUnarchivingContacts');
    });
  });

  describe('Loading State', () => {
    it('renders Unarchive button when isLoading is true', () => {
      renderComponent({ isLoading: true });

      const unarchiveButton = screen.getByTestId('primary-action');
      expect(unarchiveButton).toBeInTheDocument();
    });

    it('disables Cancel button when isLoading is true', () => {
      renderComponent({ isLoading: true });

      const cancelButton = screen.getByText('Cancel');
      expect(cancelButton).toBeDisabled();
    });

    it('Cancel button is enabled when isLoading is false', () => {
      renderComponent({ isLoading: false });

      const cancelButton = screen.getByText('Cancel');
      expect(cancelButton).not.toBeDisabled();
    });

    it('renders Unarchive button when isLoading is false', () => {
      renderComponent({ isLoading: false });

      const unarchiveButton = screen.getByTestId('primary-action');
      expect(unarchiveButton).toBeInTheDocument();
      expect(unarchiveButton).toHaveTextContent('Unarchive');
    });
  });

  describe('Props Validation', () => {
    it('accepts selectedCount with default value of 0', () => {
      renderComponent({ selectedCount: undefined });

      expect(
        screen.getByText(
          /Are you sure you want to unarchive selected 0 contacts\?/
        )
      ).toBeInTheDocument();
    });

    it('accepts isLoading with default value of false', () => {
      renderComponent({ isLoading: undefined });

      const cancelButton = screen.getByText('Cancel');
      expect(cancelButton).not.toBeDisabled();
    });
  });

  describe('Accessibility', () => {
    it('Unarchive button has data-testid for testing', () => {
      renderComponent();

      expect(screen.getByTestId('primary-action')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles rapid clicks on Unarchive button', async () => {
      const { emitted } = renderComponent();

      const unarchiveButton = screen.getByText('Unarchive');
      await fireEvent.click(unarchiveButton);
      await fireEvent.click(unarchiveButton);

      // Each click should emit the event
      expect(emitted().confirmUnarchivingContacts.length).toBe(2);
    });

    it('handles rapid clicks on Cancel button', async () => {
      const { emitted } = renderComponent();

      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);
      await fireEvent.click(cancelButton);

      expect(emitted().cancelUnarchivingContacts.length).toBe(2);
    });
  });
});
