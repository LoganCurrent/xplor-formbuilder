import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import ApolloFilterableSelect from '@/components/lib/ApolloFilterableSelect.vue';
import ManageContactTagModal from '@/components/ContactsV2/AllContacts/ManageContactTagModal.vue';
import * as contactsApi from '@/api/contacts.api';

jest.mock('@/api/contacts.api', () => ({
  getCustomTags: jest.fn(),
  addCustomTag: jest.fn(),
  addContactCustomTagMass: jest.fn(),
}));

describe('ManageContactTagModal.vue', () => {
  const mockAddToast = jest.fn();

  const mockTags = [
    { id: 1, name: 'VIP' },
    { id: 2, name: 'Newsletter' },
  ];

  const defaultProps = {
    isOpen: true,
    action: 'tag',
    contactIds: ['contact-1', 'contact-2'],
    allContacts: false,
    totalContacts: 0,
    contactListId: null,
  };

  const renderComponent = (props = {}) => {
    const TestWrapper = {
      template:
        '<ManageContactTagModal v-bind="$attrs" @close="$emit(\'close\')" @success="$emit(\'success\', $event)" />',
      components: { ManageContactTagModal },
      provide() {
        return {
          toastService: { addToast: mockAddToast },
        };
      },
    };

    return render(TestWrapper, {
      props: { ...defaultProps, ...props },
      global: {
        components: {
          ApolloModal,
          ApolloButton,
          ApolloFilterableSelect,
          ApolloIcon,
        },
      },
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    contactsApi.getCustomTags.mockResolvedValue({ tags: mockTags });
  });

  describe('Component Rendering', () => {
    it('renders modal with title when isOpen is true', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Tag Management')).toBeInTheDocument();
      });
    });

    it('renders Cancel button', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Cancel')).toBeInTheDocument();
      });
    });

    it('renders Add Tags button for tag action', async () => {
      renderComponent({ action: 'tag' });

      await waitFor(() => {
        expect(screen.getByText('Add Tags')).toBeInTheDocument();
      });
    });

    it('renders Remove Tags button for untag action', async () => {
      renderComponent({ action: 'untag' });

      await waitFor(() => {
        expect(screen.getByText('Remove Tags')).toBeInTheDocument();
      });
    });
  });

  describe('Description Text', () => {
    it('displays remove text for untag action', async () => {
      renderComponent({ action: 'untag', contactIds: ['1'] });

      await waitFor(() => {
        expect(screen.getByText(/remove from/i)).toBeInTheDocument();
        expect(screen.getByText(/1 contact$/i)).toBeInTheDocument();
      });
    });

    it('handles singular contact text', async () => {
      renderComponent({ action: 'tag', contactIds: ['1'] });

      await waitFor(() => {
        expect(screen.getByText(/1 contact$/i)).toBeInTheDocument();
      });
    });
  });

  describe('API Calls', () => {
    it('fetches tags on mount', async () => {
      renderComponent();

      await waitFor(() => {
        expect(contactsApi.getCustomTags).toHaveBeenCalledTimes(1);
      });
    });

    it('shows error toast when fetching tags fails', async () => {
      const error = {
        response: {
          data: {
            message: 'Network error',
          },
        },
      };
      jest.spyOn(console, 'error').mockImplementation(() => {});
      contactsApi.getCustomTags.mockRejectedValue(error);

      renderComponent();

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Error Fetching Tags',
          caption: error,
          variant: 'warning',
        });
      });
    });
  });

  describe('Event Emissions', () => {
    it('emits close event when Cancel button is clicked', async () => {
      const { emitted } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Cancel')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Cancel'));

      expect(emitted()).toHaveProperty('close');
    });
  });

  describe('Props Handling', () => {
    it('displays correct contact count for multiple contacts', async () => {
      renderComponent({ contactIds: ['1', '2', '3', '4', '5'] });

      await waitFor(() => {
        expect(screen.getByText(/5 contacts/i)).toBeInTheDocument();
      });
    });

    it('handles empty contactIds array', async () => {
      renderComponent({ contactIds: [] });

      await waitFor(() => {
        expect(screen.getByText(/0 contacts/i)).toBeInTheDocument();
      });
    });

    it('shows total list count when allContacts is true (not only current-page IDs)', async () => {
      const pageIds = Array.from({ length: 25 }, (_, i) => `id-${i}`);
      const totalContacts = 225707;
      renderComponent({
        allContacts: true,
        totalContacts,
        contactIds: pageIds,
      });

      await waitFor(() => {
        expect(
          screen.getByText(
            new RegExp(`${totalContacts.toLocaleString()} contacts`, 'i')
          )
        ).toBeInTheDocument();
      });
    });
  });

  describe('Loading State', () => {
    it('shows loading indicator while fetching tags', async () => {
      contactsApi.getCustomTags.mockImplementation(
        () => new Promise(() => {}) // Never resolves to keep loading state
      );

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText(/Loading tags/i)).toBeInTheDocument();
      });
    });
  });

  describe('Create Tag - Duplicate Validation', () => {
    it('shows error toast when creating a duplicate tag (case-insensitive)', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(contactsApi.getCustomTags).toHaveBeenCalled();
      });
      await waitFor(() => {
        expect(screen.queryByText(/loading tags/i)).not.toBeInTheDocument();
      });

      // Open the dropdown by clicking on the select wrapper
      const selectWrapper = container.querySelector('.select-input-wrapper');
      expect(selectWrapper).toBeInTheDocument();
      await fireEvent.click(selectWrapper);

      // Wait for dropdown to open and find the input
      await waitFor(() => {
        const input = container.querySelector('input');
        expect(input).toBeInTheDocument();
      });

      const input = container.querySelector('input');

      // Type "VIP" to search for/create a tag that already exists
      await fireEvent.update(input, 'VIP');

      // Wait for the create option to appear
      await waitFor(() => {
        expect(screen.getByText(/Create tag.*VIP/i)).toBeInTheDocument();
      });

      // Click on the create option
      const createOption = container.querySelector('.create-option');
      expect(createOption).toBeInTheDocument();
      await fireEvent.click(createOption);

      // The addCustomTag should NOT be called because the tag already exists
      expect(contactsApi.addCustomTag).not.toHaveBeenCalled();

      // The toast should show the duplicate tag warning
      expect(mockAddToast).toHaveBeenCalledWith({
        title: 'Tag Already Exists',
        caption:
          'A tag named "VIP" already exists. Please choose a different name.',
        variant: 'warning',
      });
    });
  });
});
