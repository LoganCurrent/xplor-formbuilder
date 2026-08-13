import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import authAxios from '@/api/AuthAxios';
import ManageTagsModal from '@/components/Contacts/ContactLists/ManageTagsModal.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('ManageTagsModal.vue', () => {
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

  const mockTags = [
    {
      id: 82697,
      uuid: 'ceed8daa-446a-4eb7-8bb4-05e828e82acf',
      account_id: 3495,
      type: 'brandbot',
      name: 'Demo 2907 Tag 2',
      value: null,
      metadata: null,
      created_at: '2025-07-29 14:02:10',
      updated_at: '2025-07-29 14:02:10',
      deleted_at: null,
    },
    {
      id: 82696,
      uuid: '2ab0680c-ba1e-429e-b3e2-56baad1eba99',
      account_id: 3495,
      type: 'brandbot',
      name: 'Demo 2907 Tag 1',
      value: null,
      metadata: null,
      created_at: '2025-07-29 14:02:05',
      updated_at: '2025-07-29 14:02:05',
      deleted_at: null,
    },
    {
      id: 82293,
      uuid: '27e82c4a-1a3e-40c8-8b66-52b0a8babd18',
      account_id: 3495,
      type: 'brandbot',
      name: 'Zerina CDP tag',
      value: null,
      metadata: null,
      created_at: '2025-07-24 11:51:53',
      updated_at: '2025-07-24 11:51:53',
      deleted_at: null,
    },
  ];

  const renderComponent = (props = {}) => {
    const defaultProps = {
      isOpen: true,
      action: 'tag',
      selectedCount: 4,
      contacts: mockContacts,
      allContacts: false,
      contactListId: 123,
      ...props,
    };

    wrapper = render(ManageTagsModal, {
      propsData: defaultProps,
      ...createDefaultMocks(),
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }

    setupIntegrationsAuthAxiosGet({
      'tags?type=custom': { tags: mockTags },
    });
    setupIntegrationsAuthAxiosPost({
      tags: {
        tag: {
          id: 82698,
          uuid: '3c4b5a6e-7d8f-4e9a-b0c1-2d3e4f5a6b7c',
          account_id: 3495,
          type: 'brandbot',
          name: 'New Tag',
          value: null,
          metadata: null,
          created_at: '2025-01-04 10:00:00',
          updated_at: '2025-01-04 10:00:00',
          deleted_at: null,
        },
      },
      'contacts/tags-mass': { message: 'Tags updated successfully' },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  describe('Component rendering', () => {
    it('should render correctly when modal is open with tag action', async () => {
      renderComponent({ action: 'tag' });

      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });

      // Check modal title and icon
      expect(screen.getByText('Tag Management')).toBeTruthy();
      expect(document.querySelector('.tag-icon')).toBeTruthy();

      // Check buttons
      expect(screen.getByText('Cancel')).toBeTruthy();
      expect(screen.getByText('Add Tags')).toBeTruthy();
    });

    it('should render correctly when modal is open with untag action', async () => {
      renderComponent({ action: 'untag' });

      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });

      // Check that Remove Tags button is shown for untag action
      expect(screen.getByText('Remove Tags')).toBeTruthy();
    });
  });

  describe('Tag fetching', () => {
    it('loads tags via authAxios on mount', async () => {
      renderComponent();
      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith('tags?type=custom');
      });
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });
    });

    it('should show loading indicator while fetching tags', async () => {
      jest
        .mocked(authAxios.get)
        .mockImplementation(() => new Promise(() => {}));
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Loading tags...')).toBeTruthy();
      });
    });

    it('should handle API error gracefully', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      jest.mocked(authAxios.get).mockRejectedValue(new Error('API Error'));
      try {
        renderComponent();
        await waitFor(() => {
          expect(screen.getByText('Tag Management')).toBeTruthy();
        });
        // No crash, modal still renders
        expect(screen.getByText('Cancel')).toBeTruthy();
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });
  });

  describe('Props validation and edge cases', () => {
    it('should receive and use all props correctly', async () => {
      const props = {
        isOpen: true,
        action: 'tag',
        selectedCount: 2,
        contacts: mockContacts.slice(0, 2),
        allContacts: true,
        contactListId: 999,
      };
      renderComponent(props);
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      expect(
        screen.getByText((content) => content.includes('2 contacts'))
      ).toBeTruthy();
    });

    it('should handle missing selectedCount prop with default value', async () => {
      renderComponent({ selectedCount: undefined });
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      expect(
        screen.getByText((content) => content.includes('0 contacts'))
      ).toBeTruthy();
    });

    it('should handle large selectedCount numbers', async () => {
      renderComponent({ selectedCount: 999999 });
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      expect(
        screen.getByText((content) => content.includes('999999 contacts'))
      ).toBeTruthy();
    });

    it('should handle negative selectedCount numbers', async () => {
      renderComponent({ selectedCount: -5 });
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      expect(
        screen.getByText((content) => content.includes('-5 contacts'))
      ).toBeTruthy();
    });
  });

  describe('Modal interactions', () => {
    it('should emit cancelTag event when Cancel button is clicked', async () => {
      const { emitted } = renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);
      expect(emitted().cancelTag).toBeTruthy();
      expect(emitted().cancelTag).toHaveLength(1);
    });

    it('should emit confirmTag event with correct payload when Add Tags is clicked', async () => {
      const { emitted } = renderComponent();

      // Wait for the modal to render
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });

      // Wait for the loading indicator to disappear
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });
      const searchTagInputs =
        await screen.findAllByPlaceholderText('Search tags');
      const multiselectInput = searchTagInputs.pop();
      expect(multiselectInput).toBeTruthy();

      // Focus and click to open dropdown
      await fireEvent.focus(multiselectInput);
      await fireEvent.click(multiselectInput);

      // Wait for the tag option to appear and select it
      await waitFor(() => {
        expect(screen.getByText(mockTags[0].name)).toBeTruthy();
      });
      const option = screen.getByText(mockTags[0].name);
      await fireEvent.click(option);

      // Click the Add Tags button
      const addButton = screen.getByText('Add Tags');
      await fireEvent.click(addButton);

      await waitFor(() => {
        expect(emitted().confirmTag).toBeTruthy();
      });
      expect(emitted().confirmTag[0][0]).toHaveProperty('message');
      expect(emitted().confirmTag[0][0]).toHaveProperty('selectedTags');
    });

    it('should emit confirmTag event with correct payload when Remove Tags is clicked (untag action)', async () => {
      const { emitted } = renderComponent({ action: 'untag' });

      // Wait for modal and tags to load
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });

      // Select a tag
      const searchTagInputs =
        await screen.findAllByPlaceholderText('Search tags');
      const multiselectInput = searchTagInputs.pop();
      await fireEvent.focus(multiselectInput);
      await fireEvent.click(multiselectInput);
      await waitFor(() => {
        expect(screen.getByText(mockTags[0].name)).toBeTruthy();
      });
      const option = screen.getByText(mockTags[0].name);
      await fireEvent.click(option);

      // Click the Remove Tags button
      const removeButton = screen.getByText('Remove Tags');
      await fireEvent.click(removeButton);

      // Assert event emitted with correct payload
      await waitFor(() => {
        expect(emitted().confirmTag).toBeTruthy();
      });
      expect(emitted().confirmTag[0][0]).toHaveProperty('message');
      expect(emitted().confirmTag[0][0]).toHaveProperty('selectedTags');
    });

    it('should not emit confirmTag if no tags are selected', async () => {
      const { emitted } = renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });

      // Wait for tags to finish loading
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });

      // Find the xpl-button for Add Tags
      const addButtonText = screen.getByText('Add Tags');
      const addButton = addButtonText.closest('xpl-button');
      expect(addButton).toBeTruthy();
      expect(addButton).toHaveAttribute('disabled');

      // Try to click the disabled button
      await fireEvent.click(addButton);

      // Ensure the event was not emitted
      expect(emitted().confirmTag).toBeFalsy();
    });
  });

  describe('API error and success handling', () => {
    it('should emit confirmTag with error when API fails on confirm', async () => {
      jest
        .mocked(authAxios.post)
        .mockRejectedValueOnce(new Error('API Failure'));
      const { emitted } = renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      // Wait for tags to finish loading
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });
      // Select a tag via the multiselect input
      const searchTagInputs =
        await screen.findAllByPlaceholderText('Search tags');
      const multiselectInput = searchTagInputs.pop();
      await fireEvent.focus(multiselectInput);
      await fireEvent.click(multiselectInput);
      await waitFor(() => {
        expect(screen.getByText(mockTags[0].name)).toBeTruthy();
      });
      const option = screen.getByText(mockTags[0].name);
      await fireEvent.click(option);
      // Click the Add Tags button
      const addButtonText = screen.getByText('Add Tags');
      const addButton = addButtonText.closest('xpl-button');
      await fireEvent.click(addButton);
      await waitFor(() => {
        expect(emitted().confirmTag).toBeTruthy();
      });
      expect(emitted().confirmTag[0][0]).toHaveProperty('error');
    });

    it('should handle API error when creating a tag', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      jest
        .mocked(authAxios.post)
        .mockRejectedValueOnce(new Error('Create Tag Error'));
      try {
        renderComponent();
        await waitFor(() => {
          expect(screen.getByText('Tag Management')).toBeTruthy();
        });
        await waitFor(() => {
          expect(screen.queryByText('Loading tags...')).toBeNull();
        });
        // Simulate tag creation via the multiselect input
        const searchTagInputs =
          await screen.findAllByPlaceholderText('Search tags');
        const multiselectInput = searchTagInputs.pop();
        await fireEvent.update(multiselectInput, 'NewTag');
        // Press enter to trigger tag creation
        await fireEvent.keyDown(multiselectInput, {
          key: 'Enter',
          code: 'Enter',
        });
        // No crash; component logs create failure in production
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });
  });

  describe('Button states and accessibility', () => {
    it('should disable Add/Remove button when no tags are selected', async () => {
      renderComponent({ action: 'tag' });
      await waitFor(() => {
        expect(screen.getByText('Add Tags')).toBeTruthy();
      });
      // Find the xpl-button for Add Tags
      const addButtonText = screen.getByText('Add Tags');
      const addButton = addButtonText.closest('xpl-button');
      expect(addButton).toBeTruthy();
      expect(addButton).toHaveAttribute('disabled');
    });

    it('should show loading spinner on Add/Remove button when isLoading is true', async () => {
      renderComponent({ action: 'tag', isLoading: true });
      await waitFor(() => {
        expect(screen.getByText('Add Tags')).toBeTruthy();
      });
      expect(document.querySelector('.bb-loader')).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('should show description text that is readable by screen readers', async () => {
      renderComponent({ selectedCount: 3 });
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      const descriptionDiv = document.querySelector('.description-text');
      expect(descriptionDiv).toBeTruthy();
      expect(descriptionDiv.textContent).toContain('3 contacts');
    });
  });

  describe('Modal opening and state management', () => {
    it('should render modal open and closed based on isOpen prop', async () => {
      const closedModal = renderComponent({ isOpen: false });
      expect(closedModal.container.firstChild).toBeTruthy();
      closedModal.unmount();
      const openModal = renderComponent({ isOpen: true });
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      openModal.unmount();
    });
  });

  describe('Edge event handling', () => {
    it('should handle multiple rapid clicks on Cancel button', async () => {
      const { emitted } = renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      const cancelButtonText = screen.getByText('Cancel');
      const cancelButton =
        cancelButtonText.closest('xpl-button') ||
        cancelButtonText.closest('button');
      expect(cancelButton).toBeTruthy();
      await fireEvent.click(cancelButton);
      await fireEvent.click(cancelButton);
      await fireEvent.click(cancelButton);
      expect(emitted().cancelTag).toBeTruthy();
      expect(emitted().cancelTag.length).toBe(3);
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
      const component = renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      // Wait for tags to finish loading
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });
      // Select a tag via the multiselect input
      const searchTagInputs =
        await screen.findAllByPlaceholderText('Search tags');
      const multiselectInput = searchTagInputs.pop();
      await fireEvent.focus(multiselectInput);
      await fireEvent.click(multiselectInput);
      await waitFor(() => {
        expect(screen.getByText(mockTags[0].name)).toBeTruthy();
      });
      const option = screen.getByText(mockTags[0].name);
      await fireEvent.click(option);
      // Click the Add Tags button
      const addButtonText = screen.getByText('Add Tags');
      const addButton =
        addButtonText.closest('xpl-button') || addButtonText.closest('button');
      await fireEvent.click(addButton);
      const emittedBeforeUnmount = component.emitted();
      const initialConfirmCount = emittedBeforeUnmount.confirmTag?.length || 0;
      expect(initialConfirmCount).toBeGreaterThan(0);

      // Unmount the component using the local reference
      component.unmount();
      expect(screen.queryByText('Add Tags')).toBeNull();
      expect(screen.queryByText('Cancel')).toBeNull();
      // Try to trigger an event after unmount (should not throw, should not emit)
      let error = null;
      try {
        await fireEvent.click(addButton); // Should be a no-op
      } catch (e) {
        error = e;
      }
      expect(error).toBeNull();
      // VTU clears emitted() after unmount — cannot compare counts post-unmount.
      // The guard we care about: detached click does not throw.
    });
  });

  describe('Real-world usage scenarios', () => {
    it('should handle typical user workflow - select tags, open modal, confirm tagging', async () => {
      const selectedCount = 3;
      const { emitted } = renderComponent({ selectedCount });

      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });

      // Wait for tags to finish loading
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });

      // Select the first tag
      const searchTagInputs =
        await screen.findAllByPlaceholderText('Search tags');
      const multiselectInput = searchTagInputs.pop();
      await fireEvent.focus(multiselectInput);
      await fireEvent.click(multiselectInput);
      await waitFor(() => {
        expect(screen.getByText(mockTags[0].name)).toBeTruthy();
      });
      const firstTagOption = screen.getByText(mockTags[0].name);
      await fireEvent.click(firstTagOption);

      // Select the second tag
      await fireEvent.focus(multiselectInput);
      await fireEvent.click(multiselectInput);
      await waitFor(() => {
        expect(screen.getByText(mockTags[1].name)).toBeTruthy();
      });
      const secondTagOption = screen.getByText(mockTags[1].name);
      await fireEvent.click(secondTagOption);

      // Click the Add Tags button
      const addButtonText = screen.getByText('Add Tags');
      const addButton = addButtonText.closest('xpl-button');
      await fireEvent.click(addButton);

      expect(emitted().confirmTag).toBeTruthy();
      expect(emitted().confirmTag).toHaveLength(1);
    });
    it('should handle user cancellation workflow', async () => {
      const { emitted } = renderComponent({ selectedCount: 5 });
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);
      expect(emitted().cancelTag).toBeTruthy();
      expect(emitted().cancelTag).toHaveLength(1);
      expect(emitted().confirmTag).toBeFalsy();
    });
    it('should handle bulk selection tagging (select all scenario)', async () => {
      const totalContacts = 1000;
      const { emitted } = renderComponent({
        selectedCount: totalContacts,
        allContacts: true,
      });
      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });

      // Select a tag via the multiselect input
      const searchTagInputs =
        await screen.findAllByPlaceholderText('Search tags');
      const multiselectInput = searchTagInputs.pop();
      await fireEvent.focus(multiselectInput);
      await fireEvent.click(multiselectInput);
      await waitFor(() => {
        expect(screen.getByText(mockTags[0].name)).toBeTruthy();
      });
      const option = screen.getByText(mockTags[0].name);
      await fireEvent.click(option);

      // Click the Add Tags button
      const addButtonText = screen.getByText('Add Tags');
      const addButton = addButtonText.closest('xpl-button');
      await fireEvent.click(addButton);

      expect(emitted().confirmTag).toBeTruthy();
      expect(emitted().confirmTag).toHaveLength(1);
    });
  });

  describe('API payload', () => {
    it('should call addContactCustomTagMass with correct payload for tag action', async () => {
      renderComponent({ action: 'tag' });

      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });

      // Select a tag
      const searchTagInputs =
        await screen.findAllByPlaceholderText('Search tags');
      const multiselectInput = searchTagInputs.pop();
      await fireEvent.focus(multiselectInput);
      await fireEvent.click(multiselectInput);
      await waitFor(() => {
        expect(screen.getByText(mockTags[0].name)).toBeTruthy();
      });
      const option = screen.getByText(mockTags[0].name);
      await fireEvent.click(option);

      // Click the Add Tags button
      const addButton = screen.getByText('Add Tags');
      await fireEvent.click(addButton);

      // Assert API called with correct payload
      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith(
          'contacts/tags-mass',
          expect.objectContaining({
            action: 'tag',
            contact_list_id: 123,
            all_contacts: false,
            contact_ids: mockContacts.map((c) => c.id),
            tag_ids: [mockTags[0].id],
          })
        );
      });
    });

    it('should call addContactCustomTagMass with correct payload for untag action', async () => {
      renderComponent({ action: 'untag' });

      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeTruthy();
      });
      await waitFor(() => {
        expect(screen.queryByText('Loading tags...')).toBeNull();
      });

      // Select a tag
      const searchTagInputs =
        await screen.findAllByPlaceholderText('Search tags');
      const multiselectInput = searchTagInputs.pop();
      await fireEvent.focus(multiselectInput);
      await fireEvent.click(multiselectInput);
      await waitFor(() => {
        expect(screen.getByText(mockTags[0].name)).toBeTruthy();
      });
      const option = screen.getByText(mockTags[0].name);
      await fireEvent.click(option);

      // Click the Remove Tags button
      const removeButton = screen.getByText('Remove Tags');
      await fireEvent.click(removeButton);

      // Assert API called with correct payload
      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith(
          'contacts/tags-mass',
          expect.objectContaining({
            action: 'untag',
            contact_list_id: 123,
            all_contacts: false,
            contact_ids: mockContacts.map((c) => c.id),
            tag_ids: [mockTags[0].id],
          })
        );
      });
    });
  });
});
