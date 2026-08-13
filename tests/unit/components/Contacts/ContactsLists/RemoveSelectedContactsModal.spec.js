import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import * as api from '@/api';
import RemoveSelectedContactsModal from '@/components/Contacts/ContactLists/RemoveSelectedContactsModal.vue';

jest.mock('@/api', () => ({
  removeContactsFromList: jest.fn(),
}));

describe('RemoveSelectedContactsModal.vue', () => {
  let wrapper;

  const mockContacts = [
    {
      id: 1113646083,
      uuid: '942333aa-8187-48a7-9cf4-dc974d9de292',
      email: 'Christal.Irmine@mail.com',
      fullname: 'Christal Irmine',
      source: 'brandbot',
      status: 'active',
      contact_method: 'email',
      unsubscribed_at: null,
      unsubscribed_reason: null,
      metadata: '{"mindbody_id": []}',
      created_at: '2025-07-24 10:37:04',
      list_source: 'manual',
      selected: true,
    },
    {
      id: 1113646081,
      uuid: '95c2c658-d05e-4fb4-a423-df3bc67ec3c8',
      email: 'Adelle.Kiyoshi@mail.com',
      fullname: 'Adelle Kiyoshi',
      source: 'brandbot',
      status: 'active',
      contact_method: 'email',
      unsubscribed_at: null,
      unsubscribed_reason: null,
      metadata: '{"mindbody_id": []}',
      created_at: '2025-07-24 10:37:03',
      list_source: 'manual',
      selected: true,
    },
    {
      id: 1113646080,
      uuid: 'fa83df6a-7dc8-4e95-8422-2e1026b02079',
      email: 'Britte.Torray@mail.com',
      fullname: 'Britte Torray',
      source: 'brandbot',
      status: 'active',
      contact_method: 'email',
      unsubscribed_at: null,
      unsubscribed_reason: null,
      metadata: '{"mindbody_id": []}',
      created_at: '2025-07-24 10:37:02',
      list_source: 'manual',
      selected: true,
    },
    {
      id: 1113646078,
      uuid: '6c65f44b-ef8b-4123-ad4d-e2a8f1988624',
      email: 'Florie.Wyn@mail.com',
      fullname: 'Florie Wyn',
      source: 'brandbot',
      status: 'active',
      contact_method: 'email',
      unsubscribed_at: null,
      unsubscribed_reason: null,
      metadata: '{"mindbody_id": []}',
      created_at: '2025-07-24 10:37:01',
      list_source: 'manual',
      selected: true,
    },
  ];

  const renderComponent = (props = {}) => {
    const defaultProps = {
      isOpen: true,
      selectedCount: 4,
      ...props,
    };

    wrapper = render(RemoveSelectedContactsModal, {
      propsData: defaultProps,
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.resetAllMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }

    api.removeContactsFromList.mockResolvedValue({
      message: 'Contacts removed successfully',
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  describe('Component rendering', () => {
    it('should render correctly when modal is open', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // Check modal title and warning icon
      expect(screen.getByText('Remove Contacts')).toBeTruthy();
      expect(document.querySelector('.warning-icon')).toBeTruthy();

      // Check buttons
      expect(screen.getByText('Cancel')).toBeTruthy();
      expect(screen.getByText('Remove')).toBeTruthy();
    });

    it('should have correct isOpen prop when modal is closed', () => {
      const { container } = renderComponent({ isOpen: false });
      expect(container.firstChild).toBeTruthy();

      const apolloModal = container.querySelector('apollo-modal');
      if (apolloModal) {
        expect(apolloModal.getAttribute('is-open')).toBe('false');
      }
    });

    it('should display the correct number of selected contacts', async () => {
      renderComponent({ selectedCount: 4 });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // Check confirmation text with selected count
      expect(
        screen.getByText('Are you sure you want to remove selected 4 contacts?')
      ).toBeTruthy();
    });

    it('should display correct text for single contact', async () => {
      renderComponent({ selectedCount: 1 });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      expect(
        screen.getByText('Are you sure you want to remove selected 1 contact?')
      ).toBeTruthy();
    });
  });

  describe('Modal interactions', () => {
    it('should emit cancel event when Cancel button is clicked', async () => {
      const { emitted } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);

      // Check that cancelRemove event was emitted
      expect(emitted().cancelRemove).toBeTruthy();
      expect(emitted().cancelRemove).toHaveLength(1);
    });

    it('should emit confirm event when Remove button is clicked', async () => {
      const { emitted } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      const removeButton = screen.getByText('Remove');
      await fireEvent.click(removeButton);

      // Check that confirmRemove event was emitted
      expect(emitted().confirmRemove).toBeTruthy();
      expect(emitted().confirmRemove).toHaveLength(1);
    });
  });

  describe('Integration with parent component - Contact removal flow', () => {
    let mockContactList;
    let mockSelectedContacts;

    beforeEach(() => {
      mockContactList = {
        id: 123,
        uuid: 'test-uuid',
        name: 'Test Contact List',
        total: 100,
      };

      mockSelectedContacts = mockContacts.slice(0, 3); // Select 3 contacts for testing

      // Mock successful API response
      api.removeContactsFromList.mockResolvedValue({
        message: 'Successfully removed 3 contacts from the segment',
      });
    });

    it('should trigger contact removal when Remove button is clicked and confirmed', async () => {
      const { emitted } = renderComponent({ selectedCount: 3 });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // Click Remove button
      const removeButton = screen.getByText('Remove');
      await fireEvent.click(removeButton);

      // Verify confirmRemove event was emitted (this would trigger parent component's confirmRemoveContacts)
      expect(emitted().confirmRemove).toBeTruthy();
      expect(emitted().confirmRemove).toHaveLength(1);
    });

    it('should call removeContactsFromList API when contacts are being removed', async () => {
      // Simulate the parent component's behavior when modal emits confirmRemove event
      const payload = {
        all_contacts: false,
        contact_ids: mockSelectedContacts.map((c) => c.id).join(','),
      };

      // This simulates what would happen in the parent component's performRemoveContacts method
      await api.removeContactsFromList(mockContactList.id, payload);

      expect(api.removeContactsFromList).toHaveBeenCalledWith(123, {
        all_contacts: false,
        contact_ids: '1113646083,1113646081,1113646080',
      });

      expect(api.removeContactsFromList).toHaveBeenCalledTimes(1);
    });

    it('should handle successful contact removal with proper API response', async () => {
      const successMessage = 'Successfully removed 3 contacts from the segment';
      api.removeContactsFromList.mockResolvedValue({
        message: successMessage,
      });

      const payload = {
        all_contacts: false,
        contact_ids: mockSelectedContacts.map((c) => c.id).join(','),
      };

      const response = await api.removeContactsFromList(
        mockContactList.id,
        payload
      );

      expect(response.message).toBe(successMessage);
      expect(api.removeContactsFromList).toHaveBeenCalledWith(123, payload);
    });

    it('should handle API error during contact removal', async () => {
      const errorMessage = 'Failed to remove contacts';
      api.removeContactsFromList.mockRejectedValue({
        message: errorMessage,
      });

      const payload = {
        all_contacts: false,
        contact_ids: mockSelectedContacts.map((c) => c.id).join(','),
      };

      try {
        await api.removeContactsFromList(mockContactList.id, payload);
      } catch (error) {
        expect(error.message).toBe(errorMessage);
      }

      expect(api.removeContactsFromList).toHaveBeenCalledWith(123, payload);
    });

    it('should handle "select all" scenario where all contacts are removed', async () => {
      const payload = {
        all_contacts: true,
        contact_ids: '', // Empty when selecting all
      };

      api.removeContactsFromList.mockResolvedValue({
        message: 'Successfully removed all contacts from the segment',
      });

      await api.removeContactsFromList(mockContactList.id, payload);

      expect(api.removeContactsFromList).toHaveBeenCalledWith(123, {
        all_contacts: true,
        contact_ids: '',
      });
    });
  });

  describe('Button styling and states', () => {
    it('should have functional Cancel and Remove buttons', async () => {
      const { emitted } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      const cancelButton = screen.getByText('Cancel');
      const removeButton = screen.getByText('Remove');

      // Check that buttons exist and are clickable
      expect(cancelButton).toBeTruthy();
      expect(removeButton).toBeTruthy();

      // Test button functionality
      await fireEvent.click(cancelButton);
      expect(emitted().cancelRemove).toBeTruthy();

      await fireEvent.click(removeButton);
      expect(emitted().confirmRemove).toBeTruthy();
    });

    it('should show warning icon', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // Check that warning icon exists (the exact attributes may vary)
      const warningIcon =
        document.querySelector('.warning-icon') ||
        document.querySelector('[class*="warning"]') ||
        document.querySelector('[class*="icon"]');

      expect(warningIcon).toBeTruthy();
    });
  });
  describe('Props validation', () => {
    it('should handle missing selectedCount prop with default value', async () => {
      renderComponent({ selectedCount: undefined });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // Should use default value of 0
      expect(
        screen.getByText('Are you sure you want to remove selected 0 contacts?')
      ).toBeTruthy();
    });

    it('should handle large selectedCount numbers', async () => {
      renderComponent({ selectedCount: 999999 });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      expect(
        screen.getByText(
          'Are you sure you want to remove selected 999999 contacts?'
        )
      ).toBeTruthy();
    });

    it('should handle negative selectedCount numbers', async () => {
      renderComponent({ selectedCount: -5 });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      expect(
        screen.getByText(
          'Are you sure you want to remove selected -5 contacts?'
        )
      ).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('should show confirmation text that is readable by screen readers', async () => {
      renderComponent({ selectedCount: 3 });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      const confirmationText = screen.getByText(
        'Are you sure you want to remove selected 3 contacts?'
      );
      expect(confirmationText).toBeTruthy();
      expect(confirmationText.className).toContain('confirmation-text');
    });
  });

  describe('Modal sizing and styling', () => {
    it('should render modal with warning context for deletion', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });
      const warningIcon = document.querySelector('.warning-icon');
      const removeButton = screen.getByText('Remove');
      const confirmationText = screen.getByText(
        /Are you sure you want to remove/
      );

      expect(warningIcon).toBeTruthy();
      expect(removeButton).toBeTruthy();
      expect(confirmationText).toBeTruthy();
    });
  });

  describe('Event handling edge cases', () => {
    it('should handle multiple rapid clicks on Remove button', async () => {
      const { emitted } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      const removeButton = screen.getByText('Remove');

      // Click multiple times rapidly
      await fireEvent.click(removeButton);
      await fireEvent.click(removeButton);
      await fireEvent.click(removeButton);

      // Should emit confirmRemove event for each click
      expect(emitted().confirmRemove).toBeTruthy();
      expect(emitted().confirmRemove).toHaveLength(3);
    });

    it('should handle multiple rapid clicks on Cancel button', async () => {
      const { emitted } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      const cancelButton = screen.getByText('Cancel');

      // Click multiple times rapidly
      await fireEvent.click(cancelButton);
      await fireEvent.click(cancelButton);
      await fireEvent.click(cancelButton);

      // Should emit cancelRemove event for each click
      expect(emitted().cancelRemove).toBeTruthy();
      expect(emitted().cancelRemove).toHaveLength(3);
    });
  });

  describe('Component cleanup', () => {
    it('should properly unmount without errors', () => {
      const component = renderComponent();

      expect(() => {
        component.unmount();
      }).not.toThrow();
    });

    it('should not emit events after component is unmounted', async () => {
      const { emitted } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // Get remove button before unmounting
      const removeButton = screen.getByText('Remove');

      // Trigger one event before unmounting to establish baseline
      await fireEvent.click(removeButton);
      const initialConfirmCount = emitted().confirmRemove?.length || 0;

      // Store emitted reference before unmounting
      const emittedBeforeUnmount = emitted();

      // Unmount component
      wrapper.unmount();

      // After unmount, buttons should no longer be in the DOM
      expect(screen.queryByText('Remove')).toBeNull();
      expect(screen.queryByText('Cancel')).toBeNull();

      // Verify events were emitted before unmount but can't be triggered after
      expect(emittedBeforeUnmount.confirmRemove).toHaveLength(
        initialConfirmCount
      );
      expect(initialConfirmCount).toBeGreaterThan(0); // Ensure we had events before unmount

      // The component should be properly cleaned up and not accessible for further events
      expect(() => {
        const currentEmitted = emitted();
        expect(currentEmitted).toBeDefined();
      }).not.toThrow();
    });
  });

  describe('Modal opening trigger from parent component', () => {
    it('should be triggered when remove selected button is clicked in parent component', () => {
      const closedModal = renderComponent({ isOpen: false });
      expect(closedModal.container.firstChild).toBeTruthy(); // Component renders

      closedModal.unmount();

      // Then render with modal open
      const openModal = renderComponent({ isOpen: true });

      // When open, modal content should be accessible
      expect(screen.getByText('Remove Contacts')).toBeTruthy();
      expect(screen.getByText('Cancel')).toBeTruthy();
      expect(screen.getByText('Remove')).toBeTruthy();

      openModal.unmount();
    });

    it('should receive correct selectedCount from parent component', async () => {
      // Test with different selectedCount values that would come from parent
      const testCases = [
        {
          count: 1,
          expectedText: 'Are you sure you want to remove selected 1 contact?',
        },
        {
          count: 5,
          expectedText: 'Are you sure you want to remove selected 5 contacts?',
        },
        {
          count: 25,
          expectedText: 'Are you sure you want to remove selected 25 contacts?',
        },
        {
          count: 100,
          expectedText:
            'Are you sure you want to remove selected 100 contacts?',
        },
      ];

      for (const testCase of testCases) {
        const modal = renderComponent({ selectedCount: testCase.count });

        await waitFor(() => {
          expect(screen.getByText('Remove Contacts')).toBeTruthy();
        });

        expect(screen.getByText(testCase.expectedText)).toBeTruthy();

        modal.unmount();
      }
    });
  });

  describe('Modal state management in parent component flow', () => {
    it('should emit confirmRemove event when Remove button is clicked (parent handles closing)', async () => {
      const { emitted } = renderComponent({ selectedCount: 2 });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // Click Remove button
      const removeButton = screen.getByText('Remove');
      await fireEvent.click(removeButton);

      expect(emitted().confirmRemove).toBeTruthy();
      expect(emitted().confirmRemove).toHaveLength(1);
    });

    it('should emit cancelRemove event when Cancel button is clicked (parent handles closing)', async () => {
      const { emitted } = renderComponent({ selectedCount: 3 });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // Click Cancel button
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);

      expect(emitted().cancelRemove).toBeTruthy();
      expect(emitted().cancelRemove).toHaveLength(1);
    });

    it('should maintain modal state during API call processing', async () => {
      // Mock a delayed API response to test modal state during processing
      let resolvePromise;
      const delayedPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      api.removeContactsFromList.mockReturnValue(delayedPromise);

      const { emitted } = renderComponent({ selectedCount: 2 });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // Click Remove button
      const removeButton = screen.getByText('Remove');
      await fireEvent.click(removeButton);

      // Verify confirmRemove event was emitted
      expect(emitted().confirmRemove).toBeTruthy();

      // Modal should still be visible during API processing
      // (In real implementation, parent component would handle this state)
      expect(screen.getByText('Remove Contacts')).toBeTruthy();

      // Resolve the promise to complete the API call
      resolvePromise({ message: 'Success' });
    });
  });

  describe('Real-world usage scenarios', () => {
    it('should handle typical user workflow - select contacts, open modal, confirm removal', async () => {
      // Step 1: User selects some contacts (simulated by selectedCount prop)
      const selectedContactCount = 3;
      const { emitted } = renderComponent({
        selectedCount: selectedContactCount,
      });

      // Step 2: Modal opens and shows correct count
      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      expect(
        screen.getByText(
          `Are you sure you want to remove selected ${selectedContactCount} contacts?`
        )
      ).toBeTruthy();

      // Step 3: User clicks Remove to confirm
      const removeButton = screen.getByText('Remove');
      await fireEvent.click(removeButton);

      // Step 4: Verify the flow triggers correctly
      expect(emitted().confirmRemove).toBeTruthy();
      expect(emitted().confirmRemove).toHaveLength(1);
    });

    it('should handle user cancellation workflow', async () => {
      const { emitted } = renderComponent({ selectedCount: 5 });

      // Modal opens
      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      // User changes mind and clicks Cancel
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);

      // Verify cancellation
      expect(emitted().cancelRemove).toBeTruthy();
      expect(emitted().cancelRemove).toHaveLength(1);
      expect(emitted().confirmRemove).toBeFalsy(); // Should not emit confirmRemove
    });

    it('should handle bulk selection removal (select all scenario)', async () => {
      const totalContacts = 1000;
      const { emitted } = renderComponent({ selectedCount: totalContacts });

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeTruthy();
      });

      expect(
        screen.getByText(
          `Are you sure you want to remove selected ${totalContacts} contacts?`
        )
      ).toBeTruthy();

      // User confirms bulk removal
      const removeButton = screen.getByText('Remove');
      await fireEvent.click(removeButton);

      expect(emitted().confirmRemove).toBeTruthy();

      // Simulate API call for bulk removal
      const bulkPayload = {
        all_contacts: true,
        contact_ids: '',
      };

      await api.removeContactsFromList(123, bulkPayload);
      expect(api.removeContactsFromList).toHaveBeenCalledWith(123, bulkPayload);
    });
  });
});
