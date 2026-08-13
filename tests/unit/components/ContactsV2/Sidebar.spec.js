import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import Sidebar from '@/components/ContactsV2/Sidebar.vue';
import { getListGroups } from '@/api';
import { mockToastService, createProviderWrapper } from 'tests/test-helpers';

const mockPush = jest.fn().mockResolvedValue(undefined);
const mockRoute = {
  path: '/contacts/lists',
  query: {},
};

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useRoute: () => mockRoute,
}));

jest.mock('@/api', () => ({
  getListGroups: jest.fn(),
}));

// Mock the child components to avoid Vue 2/3 compatibility issues
jest.mock('@/components/lib/ApolloAccordion.vue', () => ({
  name: 'ApolloAccordion',
  template: `
    <div data-testid="apollo-accordion">
      <slot name="content" />
    </div>
  `,
}));

jest.mock('@/components/ContactsV2/HQBadge.vue', () => ({
  name: 'HQBadge',
  template: `<span data-testid="hq-badge"></span>`,
}));

jest.mock('@/components/ContactsV2/HqSyncedSegmentGroupBadge.vue', () => ({
  name: 'HqSyncedSegmentGroupBadge',
  props: ['group', 'tooltipPosition'],
  template: `
    <span
      v-if="group.synced_child_accounts > 0"
      data-testid="hq-synced-segment-group-badge"
    >
      SYNCED
    </span>
  `,
}));

jest.mock('@/components/ContactsV2/CreateSegmentGroupModal.vue', () => ({
  name: 'CreateSegmentGroupModal',
  template: `<div></div>`,
}));

function renderComponent() {
  const TestWrapper = createProviderWrapper(
    Sidebar,
    { toastService: mockToastService },
    '<Sidebar v-bind="$attrs" v-on="$listeners" />'
  );
  return render(TestWrapper);
}

describe('Sidebar.vue', () => {
  const mockListGroups = [
    { id: 1, name: 'Group 1', metadata: { count: 10 }, synced_child_accounts: 2 },
    { id: 2, name: 'Group 2', metadata: { count: 20 }, synced_child_accounts: 0 },
    { id: 3, name: 'Group 3', metadata: { count: 5 } },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockRoute.path = '/contacts/lists';
    mockRoute.query = {};

    getListGroups.mockResolvedValue({
      list_groups: mockListGroups,
    });
  });

  describe('Component Rendering', () => {
    it('renders basic navigation elements', () => {
      renderComponent();

      expect(screen.getByText('All Contacts')).toBeInTheDocument();
      expect(screen.getByText('All Segments')).toBeInTheDocument();
      expect(screen.getByTestId('add-segment-button')).toBeInTheDocument();
      expect(screen.getByText('Add Segment Group')).toBeInTheDocument();
    });

    it('renders navigation links as clickable elements', () => {
      renderComponent();

      const allContactsLink = screen.getByText('All Contacts');
      const allSegmentsLink = screen.getByText('All Segments');

      expect(allContactsLink.closest('a')).toBeInTheDocument();
      expect(allSegmentsLink.closest('a')).toBeInTheDocument();
    });

    it('renders add segment group button with icon', () => {
      renderComponent();

      const addBtn = screen.getByTestId('add-segment-button');
      expect(addBtn).toBeInTheDocument();
      expect(addBtn.querySelector('xpl-icon')).toBeInTheDocument();
    });
  });

  describe('Navigation Functionality', () => {
    it('navigates to all contacts when "All Contacts" is clicked', async () => {
      renderComponent();

      const allContactsLink = screen.getByText('All Contacts');
      await fireEvent.click(allContactsLink);

      expect(mockPush).toHaveBeenCalledWith('/contacts/');
    });

    it('navigates to all segments when "All Segments" is clicked', async () => {
      renderComponent();

      const allSegmentsLink = screen.getByText('All Segments');
      await fireEvent.click(allSegmentsLink);

      expect(mockPush).toHaveBeenCalledWith('/contacts/lists');
    });

    it('handles navigation errors gracefully', async () => {
      mockPush.mockRejectedValue(new Error('Navigation error'));
      renderComponent();

      const allContactsLink = screen.getByText('All Contacts');
      await fireEvent.click(allContactsLink);

      expect(mockPush).toHaveBeenCalledWith('/contacts/');
    });
  });

  describe('Active State Logic', () => {
    it('highlights "All Contacts" when on /contacts/ path', () => {
      mockRoute.path = '/contacts/';
      renderComponent();

      const allContactsLink = screen.getByText('All Contacts');
      expect(allContactsLink.closest('a')).toHaveClass('active');
    });

    it('highlights "All Contacts" when on /contacts path', () => {
      mockRoute.path = '/contacts';
      renderComponent();

      const allContactsLink = screen.getByText('All Contacts');
      expect(allContactsLink.closest('a')).toHaveClass('active');
    });

    it('highlights "All Segments" when on /contacts/lists without group query', () => {
      mockRoute.path = '/contacts/lists';
      mockRoute.query = {};
      renderComponent();

      const allSegmentsLink = screen.getByText('All Segments');
      expect(allSegmentsLink.closest('a')).toHaveClass('active');
    });

    it('does not highlight "All Segments" when group query is present', () => {
      mockRoute.path = '/contacts/lists';
      mockRoute.query = { group: '1' };
      renderComponent();

      const allSegmentsLink = screen.getByText('All Segments');
      expect(allSegmentsLink.closest('a')).not.toHaveClass('active');
    });

    it('does not highlight "All Contacts" when on other paths', () => {
      mockRoute.path = '/contacts/lists';
      renderComponent();

      const allContactsLink = screen.getByText('All Contacts');
      expect(allContactsLink.closest('a')).not.toHaveClass('active');
    });
  });

  describe('API Integration', () => {
    it('calls getListGroups API on component mount', () => {
      renderComponent();

      expect(getListGroups).toHaveBeenCalledTimes(1);
    });

    it('handles API errors gracefully', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      getListGroups.mockRejectedValue(new Error('API Error'));

      renderComponent();

      // Component should still render even if API fails
      expect(screen.getByText('All Contacts')).toBeInTheDocument();
      expect(screen.getByText('All Segments')).toBeInTheDocument();

      consoleErrorSpy.mockRestore();
    });

    it('shows an error toast with correct variant and caption when API fails', async () => {
      const error = {
        response: {
          data: {
            message: 'Network failure',
          },
        },
      };
      getListGroups.mockRejectedValue(error);

      renderComponent();

      await waitFor(() => {
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          variant: 'error',
          title: error,
          caption: 'Failed to load segment groups',
        });
      });
    });

    it('shows fallback caption in error toast when error has no message', async () => {
      const error = {
        response: {
          data: {
            message: null,
          },
        },
      };
      getListGroups.mockRejectedValue(error);

      renderComponent();

      await waitFor(() => {
        expect(mockToastService.addToast).toHaveBeenCalledWith({
          variant: 'error',
          title: error,
          caption: 'Failed to load segment groups',
        });
      });
    });
  });

  describe('Component Structure', () => {
    it('has proper loading container structure', () => {
      const { container } = renderComponent();

      // Check that the component renders with loading directive applied
      const loadingContainer = container.querySelector('div');
      expect(loadingContainer).toBeInTheDocument();
    });

    it('renders with correct CSS classes', () => {
      renderComponent();

      const allContactsLink = screen.getByText('All Contacts');
      const allSegmentsLink = screen.getByText('All Segments');

      expect(allContactsLink.closest('a')).toHaveClass('group');
      expect(allSegmentsLink.closest('a')).toHaveClass('group');
    });

    it('renders add segment button with correct attributes', () => {
      renderComponent();

      const addButton = screen.getByTestId('add-segment-button');

      expect(addButton).toHaveAttribute('role', 'button');
      expect(addButton).toHaveClass('add-segment-link');
    });
  });

  describe('User Interactions', () => {
    it('prevents default action on navigation clicks', async () => {
      renderComponent();

      const allContactsLink = screen.getByText('All Contacts');
      const event = new Event('click', { bubbles: true });
      const preventDefaultSpy = jest.spyOn(event, 'preventDefault');

      allContactsLink.dispatchEvent(event);

      expect(preventDefaultSpy).toHaveBeenCalled();
    });

    it('add segment button is clickable', async () => {
      renderComponent();

      const addButton = screen.getByTestId('add-segment-button');

      // Should not throw an error when clicked
      await fireEvent.click(addButton);
      expect(addButton).toBeInTheDocument();
    });
  });

  describe('Component Props and Data', () => {
    it('initializes with empty state before API call', () => {
      // Don't mock the API response to test initial state
      getListGroups.mockImplementation(() => new Promise(() => {})); // Never resolves

      renderComponent();

      expect(screen.getByText('All Contacts')).toBeInTheDocument();
      expect(screen.getByText('All Segments')).toBeInTheDocument();
    });
  });

  describe('Synced segment group badge', () => {
    it('renders SYNCED badge only for synced segment groups after list groups load', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Group 1')).toBeInTheDocument();
      });

      const syncedBadges = screen.getAllByTestId(
        'hq-synced-segment-group-badge'
      );
      expect(syncedBadges).toHaveLength(1);
      expect(syncedBadges[0]).toHaveTextContent('SYNCED');
    });
  });
});
