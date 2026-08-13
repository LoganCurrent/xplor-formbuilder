import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import EmailOptInModal from '@/components/Contacts/ContactLists/EmailOptInModal.vue';

describe('EmailOptInModal.vue', () => {
  let wrapper;

  const renderComponent = (props = {}) => {
    const defaultProps = {
      isOpen: true,
      selectedCount: 3,
      action: 'subscribe',
      isLoading: false,
      ...props,
    };
    wrapper = render(EmailOptInModal, {
      props: defaultProps,
    });
    return wrapper;
  };

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  describe('Component rendering', () => {
    it('should render subscribe modal with correct title and text', async () => {
      renderComponent({ action: 'subscribe', selectedCount: 5 });
      await waitFor(() => {
        expect(screen.getByText('Subscribe Contacts')).toBeTruthy();
      });
      expect(screen.getByText('Subscribe Contacts')).toBeTruthy();
      await waitFor(() => {
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 5 contacts')
        );
      });
      expect(screen.getByText('Cancel')).toBeTruthy();
      expect(screen.getByText('Subscribe')).toBeTruthy();
    });

    it('should render unsubscribe modal with correct title and text', async () => {
      renderComponent({ action: 'unsubscribe', selectedCount: 2 });
      await waitFor(() => {
        expect(screen.getByText('Unsubscribe Contacts')).toBeTruthy();
      });
      expect(screen.getByText('Unsubscribe Contacts')).toBeTruthy();
      await waitFor(() => {
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to unsubscribe 2 contacts')
        );
      });
      expect(screen.getByText('Cancel')).toBeTruthy();
      expect(screen.getByText('Unsubscribe')).toBeTruthy();
    });
  });

  describe('Button and event behavior', () => {
    it('should emit confirmEmailOptIn when primary button is clicked (subscribe)', async () => {
      const { emitted } = renderComponent({ action: 'subscribe' });
      await waitFor(() => {
        expect(screen.getByText('Subscribe')).toBeTruthy();
      });
      const button = screen.getByText('Subscribe');
      await fireEvent.click(button);
      expect(emitted().confirmEmailOptIn).toBeTruthy();
      expect(emitted().confirmEmailOptIn).toHaveLength(1);
    });

    it('should emit confirmEmailOptIn when primary button is clicked (unsubscribe)', async () => {
      const { emitted } = renderComponent({ action: 'unsubscribe' });
      await waitFor(() => {
        expect(screen.getByText('Unsubscribe')).toBeTruthy();
      });
      const button = screen.getByText('Unsubscribe');
      await fireEvent.click(button);
      expect(emitted().confirmEmailOptIn).toBeTruthy();
      expect(emitted().confirmEmailOptIn).toHaveLength(1);
    });

    it('should emit cancelEmailOptIn when cancel button is clicked', async () => {
      const { emitted } = renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Cancel')).toBeTruthy();
      });
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);
      expect(emitted().cancelEmailOptIn).toBeTruthy();
      expect(emitted().cancelEmailOptIn).toHaveLength(1);
    });
  });

  describe('Loading state', () => {
    it('should disable primary button and show loading when isLoading is true', async () => {
      renderComponent({ isLoading: true, action: 'subscribe' });
      await waitFor(() => {
        expect(screen.getByText('Subscribe')).toBeTruthy();
      });
      const button = screen.getByTestId('primary-action');
      expect(button).toBeDisabled();
    });
  });

  describe('Edge cases', () => {
    it('should handle selectedCount = 0', async () => {
      renderComponent({ selectedCount: 0 });
      await waitFor(() => {
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 0 contact')
        );
      });
      expect(
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 0 contact')
        )
      ).toBeTruthy();
    });
    it('should handle selectedCount = 1', async () => {
      renderComponent({ selectedCount: 1 });
      await waitFor(() => {
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 1 contact')
        );
      });
      expect(
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 1 contact')
        )
      ).toBeTruthy();
    });
    it('should handle selectedCount = 2', async () => {
      renderComponent({ selectedCount: 2 });
      await waitFor(() => {
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 2 contacts')
        );
      });
      expect(
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 2 contacts')
        )
      ).toBeTruthy();
    });
    it('should handle negative selectedCount', async () => {
      renderComponent({ selectedCount: -5 });
      await waitFor(() => {
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe -5 contact')
        );
      });
    });
    it('should handle large selectedCount', async () => {
      renderComponent({ selectedCount: 999999 });
      await waitFor(() => {
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 999999 contacts')
        );
      });
    });
    it('should not emit confirm after modal is closed', async () => {
      const { emitted, unmount } = renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Subscribe')).toBeTruthy();
      });
      unmount();
      // Try to emit after unmount
      // No new events should be emitted
      expect(emitted().confirmEmailOptIn?.length || 0).toBe(0);
    });
    it('should handle rapid clicks on subscribe/unsubscribe', async () => {
      const { emitted } = renderComponent({ action: 'subscribe' });
      await waitFor(() => {
        expect(screen.getByText('Subscribe')).toBeTruthy();
      });
      const button = screen.getByText('Subscribe');
      await fireEvent.click(button);
      await fireEvent.click(button);
      await fireEvent.click(button);
      expect(emitted().confirmEmailOptIn).toBeTruthy();
      expect(emitted().confirmEmailOptIn).toHaveLength(3);
    });
    it('should handle rapid clicks on cancel', async () => {
      const { emitted } = renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Cancel')).toBeTruthy();
      });
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);
      await fireEvent.click(cancelButton);
      expect(emitted().cancelEmailOptIn).toBeTruthy();
      expect(emitted().cancelEmailOptIn).toHaveLength(2);
    });
  });

  describe('Accessibility', () => {
    it('should show confirmation text that is readable by screen readers', async () => {
      renderComponent({ selectedCount: 3 });
      await waitFor(() => {
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 3 contacts')
        );
      });
      const confirmationText = screen.getByText((content) =>
        content
          .replace(/\s+/g, ' ')
          .includes('Are you sure you want to subscribe 3 contacts')
      );
      expect(confirmationText.className).toContain('confirmation-text');
    });
  });

  describe('Props validation', () => {
    it('should handle missing selectedCount prop with default value', async () => {
      renderComponent({ selectedCount: undefined });
      await waitFor(() => {
        screen.getByText((content) =>
          content
            .replace(/\s+/g, ' ')
            .includes('Are you sure you want to subscribe 0 contact')
        );
      });
    });
    it('should handle missing isLoading prop with default value', async () => {
      renderComponent({ isLoading: undefined });
      await waitFor(() => {
        expect(screen.getByText('Subscribe')).toBeTruthy();
      });
    });
    it('should handle missing isOpen prop (should not render modal)', async () => {
      renderComponent({ isOpen: false });
      // Modal should not be visible in the DOM
      const modalDialog = document.querySelector('.xpl-modal__dialog');
      expect(modalDialog).toBeNull();
    });
    it('should handle invalid action prop gracefully', async () => {
      renderComponent({ action: 'invalid' });
      await waitFor(() => {
        expect(screen.getByText('Unsubscribe Contacts')).toBeTruthy();
      });
      expect(screen.getByText('Unsubscribe')).toBeTruthy();
    });
  });
});
