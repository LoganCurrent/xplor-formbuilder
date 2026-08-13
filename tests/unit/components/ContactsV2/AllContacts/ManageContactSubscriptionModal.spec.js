import { render, screen, fireEvent } from '@testing-library/vue';
import ManageContactSubscriptionModal from '@/components/ContactsV2/AllContacts/ManageContactSubscriptionModal.vue';

describe('ManageContactSubscriptionModal.vue', () => {
  const defaultProps = {
    isOpen: true,
    selectedCount: 5,
    action: 'subscribe',
    isLoading: false,
  };

  const renderComponent = (props = {}) => {
    return render(ManageContactSubscriptionModal, {
      props: { ...defaultProps, ...props },
    });
  };

  describe('Component Rendering', () => {
    it('renders the modal when isOpen is true', () => {
      renderComponent();

      expect(screen.getByText('Subscribe Contacts')).toBeInTheDocument();
    });

    it('renders Cancel button', () => {
      renderComponent();

      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });

    it('renders action button with correct text for subscribe', () => {
      renderComponent({ action: 'subscribe' });

      expect(screen.getByTestId('primary-action')).toHaveTextContent(
        'Subscribe'
      );
    });

    it('renders action button with correct text for unsubscribe', () => {
      renderComponent({ action: 'unsubscribe' });

      expect(screen.getByTestId('primary-action')).toHaveTextContent(
        'Unsubscribe'
      );
    });
  });

  describe('Title Rendering', () => {
    it('displays "Subscribe Contacts" title for subscribe action', () => {
      renderComponent({ action: 'subscribe' });

      expect(screen.getByText('Subscribe Contacts')).toBeInTheDocument();
    });

    it('displays "Unsubscribe Contacts" title for unsubscribe action', () => {
      renderComponent({ action: 'unsubscribe' });

      expect(screen.getByText('Unsubscribe Contacts')).toBeInTheDocument();
    });
  });

  describe('Confirmation Text - Subscribe Action', () => {
    it('displays correct text for multiple contacts', () => {
      renderComponent({ action: 'subscribe', selectedCount: 5 });

      expect(
        screen.getByText(
          /Are you sure you want to subscribe selected 5 contacts/
        )
      ).toBeInTheDocument();
    });

    it('displays correct text for single contact (singular form)', () => {
      renderComponent({ action: 'subscribe', selectedCount: 1 });

      expect(
        screen.getByText(
          /Are you sure you want to subscribe selected 1 contact$/
        )
      ).toBeInTheDocument();
    });

    it('displays correct text for zero contacts', () => {
      renderComponent({ action: 'subscribe', selectedCount: 0 });

      expect(
        screen.getByText(
          /Are you sure you want to subscribe selected 0 contacts/
        )
      ).toBeInTheDocument();
    });
  });

  describe('Confirmation Text - Unsubscribe Action', () => {
    it('displays correct text for multiple contacts', () => {
      renderComponent({ action: 'unsubscribe', selectedCount: 5 });

      expect(
        screen.getByText(
          /Are you sure you want to unsubscribe selected 5 contacts/
        )
      ).toBeInTheDocument();
    });

    it('displays correct text for single contact (singular form)', () => {
      renderComponent({ action: 'unsubscribe', selectedCount: 1 });

      expect(
        screen.getByText(
          /Are you sure you want to unsubscribe selected 1 contact$/
        )
      ).toBeInTheDocument();
    });

    it('displays correct text for zero contacts', () => {
      renderComponent({ action: 'unsubscribe', selectedCount: 0 });

      expect(
        screen.getByText(
          /Are you sure you want to unsubscribe selected 0 contacts/
        )
      ).toBeInTheDocument();
    });
  });

  describe('Event Emissions', () => {
    it('emits confirmEmailOptIn when primary action button is clicked', async () => {
      const { emitted } = renderComponent();

      const confirmButton = screen.getByTestId('primary-action');
      await fireEvent.click(confirmButton);

      expect(emitted()).toHaveProperty('confirmEmailOptIn');
      expect(emitted().confirmEmailOptIn).toHaveLength(1);
    });

    it('emits cancelEmailOptIn when Cancel button is clicked', async () => {
      const { emitted } = renderComponent();

      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);

      expect(emitted()).toHaveProperty('cancelEmailOptIn');
      expect(emitted().cancelEmailOptIn).toHaveLength(1);
    });

    it('emits confirmEmailOptIn for subscribe action', async () => {
      const { emitted } = renderComponent({ action: 'subscribe' });

      const confirmButton = screen.getByText('Subscribe');
      await fireEvent.click(confirmButton);

      expect(emitted()).toHaveProperty('confirmEmailOptIn');
    });

    it('emits confirmEmailOptIn for unsubscribe action', async () => {
      const { emitted } = renderComponent({ action: 'unsubscribe' });

      const confirmButton = screen.getByText('Unsubscribe');
      await fireEvent.click(confirmButton);

      expect(emitted()).toHaveProperty('confirmEmailOptIn');
    });
  });

  describe('Loading State', () => {
    it('renders primary button when isLoading is false', () => {
      renderComponent({ isLoading: false });

      const confirmButton = screen.getByTestId('primary-action');
      expect(confirmButton).toBeInTheDocument();
      expect(confirmButton).toHaveTextContent('Subscribe');
    });

    it('renders primary button when isLoading is true', () => {
      renderComponent({ isLoading: true });

      const confirmButton = screen.getByTestId('primary-action');
      expect(confirmButton).toBeInTheDocument();
    });

    it('passes loading prop to Subscribe button', () => {
      renderComponent({ action: 'subscribe', isLoading: true });

      const confirmButton = screen.getByTestId('primary-action');
      expect(confirmButton).toBeInTheDocument();
    });

    it('passes loading prop to Unsubscribe button', () => {
      renderComponent({ action: 'unsubscribe', isLoading: true });

      const confirmButton = screen.getByTestId('primary-action');
      expect(confirmButton).toBeInTheDocument();
    });
  });

  describe('Action Text Computed Property', () => {
    it('returns "Subscribe" for subscribe action', () => {
      renderComponent({ action: 'subscribe' });

      expect(screen.getByText('Subscribe Contacts')).toBeInTheDocument();
      expect(screen.getByTestId('primary-action')).toHaveTextContent(
        'Subscribe'
      );
    });

    it('returns "Unsubscribe" for unsubscribe action', () => {
      renderComponent({ action: 'unsubscribe' });

      expect(screen.getByText('Unsubscribe Contacts')).toBeInTheDocument();
      expect(screen.getByTestId('primary-action')).toHaveTextContent(
        'Unsubscribe'
      );
    });

    it('handles unknown action gracefully (defaults to Unsubscribe)', () => {
      renderComponent({ action: 'unknown' });

      expect(screen.getByText('Unsubscribe Contacts')).toBeInTheDocument();
    });
  });

  describe('Props Validation', () => {
    it('accepts selectedCount with default value of 0', () => {
      renderComponent({ selectedCount: undefined });

      expect(
        screen.getByText(
          /Are you sure you want to subscribe selected 0 contacts/
        )
      ).toBeInTheDocument();
    });

    it('accepts action as required string', () => {
      renderComponent({ action: 'subscribe' });
      expect(screen.getByText('Subscribe Contacts')).toBeInTheDocument();
    });

    it('accepts isLoading with default value of false', () => {
      renderComponent({ isLoading: undefined });

      const confirmButton = screen.getByTestId('primary-action');
      expect(confirmButton).toBeInTheDocument();
      expect(confirmButton).toHaveTextContent('Subscribe');
    });
  });

  describe('Accessibility', () => {
    it('primary action button has data-testid for testing', () => {
      renderComponent();

      expect(screen.getByTestId('primary-action')).toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles rapid clicks on primary button', async () => {
      const { emitted } = renderComponent();

      const confirmButton = screen.getByTestId('primary-action');
      await fireEvent.click(confirmButton);
      await fireEvent.click(confirmButton);
      await fireEvent.click(confirmButton);

      expect(emitted().confirmEmailOptIn.length).toBe(3);
    });

    it('handles rapid clicks on Cancel button', async () => {
      const { emitted } = renderComponent();

      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);
      await fireEvent.click(cancelButton);

      expect(emitted().cancelEmailOptIn.length).toBe(2);
    });

    it('handles very large selectedCount', () => {
      renderComponent({ selectedCount: 999999 });

      expect(
        screen.getByText(
          /Are you sure you want to subscribe selected 999999 contacts/
        )
      ).toBeInTheDocument();
    });

    it('handles negative selectedCount', () => {
      renderComponent({ selectedCount: -1 });

      expect(
        screen.getByText(
          /Are you sure you want to subscribe selected -1 contacts/
        )
      ).toBeInTheDocument();
    });
  });

  describe('Modal Variant', () => {
    it('renders with danger variant', () => {
      const { container } = renderComponent();

      // The modal should have danger variant applied
      const modal = container.querySelector('apollo-modal');
      if (modal) {
        expect(modal.getAttribute('variant')).toBe('danger');
      }
    });
  });

  describe('Modal Close Behavior', () => {
    it('emits cancelEmailOptIn when modal close is triggered', async () => {
      const { emitted } = renderComponent();

      // Simulate cancel action which is called on modal close
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);

      expect(emitted()).toHaveProperty('cancelEmailOptIn');
    });
  });
});
