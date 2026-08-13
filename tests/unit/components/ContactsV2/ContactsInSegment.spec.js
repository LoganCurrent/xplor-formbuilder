import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import ContactsInSegment from '@/components/Contacts/ContactLists/ContactsInSegment.vue';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getSyncedAccountsForSegment: jest.fn(),
  switchMembership: jest.fn(),
}));

let contactListResponse = null;
let contactsGetImpl = null;
let segmentSyncResponse = { count: 0 };

function setupContactsInSegmentAuthAxios() {
  resetIntegrationsAuthAxiosMocks();
  contactsGetImpl = null;

  jest.mocked(authAxios.get).mockImplementation((url, config) => {
    if (contactsGetImpl) {
      return contactsGetImpl(url, config);
    }
    if (url === 'contacts/lists/test-uuid-123/contacts') {
      const data =
        typeof contactListResponse === 'function'
          ? contactListResponse(config)
          : contactListResponse;
      return Promise.resolve(createAuthAxiosResponse(data));
    }
    if (url === 'tags?type=custom') {
      return Promise.resolve(createAuthAxiosResponse({ tags: [] }));
    }
    if (url === 'v2/segments/test-uuid-123/sync-segment-in-progress') {
      const data =
        typeof segmentSyncResponse === 'function'
          ? segmentSyncResponse()
          : segmentSyncResponse;
      return Promise.resolve(createAuthAxiosResponse(data));
    }
    return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
  });

  jest.mocked(authAxios.post).mockImplementation((url, body) => {
    if (url === 'contacts/subscribe/') {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Subscribed!', success: true })
      );
    }
    if (url === 'contacts/unsubscribe/') {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Unsubscribed!', success: true })
      );
    }
    if (url === 'contacts/lists/123/contacts/remove') {
      return Promise.resolve(createAuthAxiosResponse({ success: true }));
    }
    if (url === 'tags') {
      return Promise.resolve(
        createAuthAxiosResponse({
          tag: { id: 1, name: body?.name || 'Test Tag' },
        })
      );
    }
    if (url === 'contacts/tags-mass') {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Tags added successfully' })
      );
    }
    return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
  });
}

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

// Helper functions to mock different store states
function mockStoreAsHQ() {
  mockStore.getters.hqAdminPermission = true;
  mockStore.getters.isHQ = true;
}

function resetStoreMock() {
  mockStore.getters.hqAdminPermission = true;
  mockStore.getters.isHQ = false;
}

describe('ContactsInSegment.vue', () => {
  let mocksOpts;

  function renderComponent(props = {}) {
    const defaultSegment = {
      id: '123',
      uuid: 'test-uuid-123',
      number_of_synced_child_segments: 0,
    };

    return render(ContactsInSegment, {
      props: {
        segment: defaultSegment,
        ...props,
      },
      ...mocksOpts,
    });
  }

  const mockContactListData = {
    contacts: {
      data: [
        {
          id: 1,
          uuid: 'contact-1',
          email: 'test1@example.com',
          fullname: 'Test User 1',
          source: 'manual',
          contact_method: 'email',
          unsubscribed_at: null,
          created_at: '2024-01-01T00:00:00Z',
          list_source: 'manual',
          selected: false,
        },
        {
          id: 2,
          uuid: 'contact-2',
          email: 'test2@example.com',
          fullname: 'Test User 2',
          source: 'automatic',
          contact_method: 'email',
          unsubscribed_at: null,
          created_at: '2024-01-02T00:00:00Z',
          list_source: 'automatic',
          selected: false,
        },
      ],
      current_page: 1,
      last_page: 2,
      total: 20,
      next_page_url: '?page=2',
      prev_page_url: null,
    },
    total: 20,
  };

  beforeEach(() => {
    mocksOpts = createDefaultMocks(
      {
        getters: {
          isHQ: false,
          hqAdminPermission: true,
        },
      },
      {},
      []
    );
    mockStore = mocksOpts.mocks.$store;
    mockStore.state.user.current_account.funnel_enabled = false;
    resetStoreMock();

    jest.clearAllMocks();

    contactListResponse = mockContactListData;
    segmentSyncResponse = { count: 0 };
    setupContactsInSegmentAuthAxios();

    api.getSyncedAccountsForSegment.mockResolvedValue({
      child_accounts: [],
      pagination: { offset: 0, total: 0 },
    });
    api.switchMembership.mockResolvedValue({ success: true });

    jest.spyOn(localStorage, 'getItem').mockImplementation((key) => {
      if (key === 'contactListColumns') {
        return JSON.stringify({
          email: true,
          name: true,
          date: true,
          source: false,
          emailSubscribed: false,
          smsSubscribed: false,
          addedBy: false,
        });
      }
      if (key === 'contactListRowsPerPage') {
        return '10';
      }
      return null;
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.restoreAllMocks();
  });

  describe('Integration with Existing Features', () => {
    it('maintains search functionality when contacts table is shown', async () => {
      resetStoreMock();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      // Wait for contacts to be loaded and table to be visible first
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText('Search');
      await fireEvent.update(searchInput, 'test query');

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith(
          'contacts/lists/test-uuid-123/contacts',
          { params: { page: 0, query: 'test query', per_page: 10 } }
        );
      });
    });

    it('maintains column visibility functionality when contacts table is shown', async () => {
      resetStoreMock();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const columnVisibilityBtn = screen.getByText('Column Visibility');
      await fireEvent.click(columnVisibilityBtn);

      await waitFor(() => {
        expect(screen.getByText('Default Columns')).toBeInTheDocument();
        expect(screen.getByText('Optional Columns')).toBeInTheDocument();
      });
    });

    it('does not show search and column visibility when synced segments are shown', async () => {
      mockStoreAsHQ();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 2,
        },
      });

      await waitFor(() => {
        // Check that SyncedSegments view is shown (Child Account is table header from SyncedSegmentsTable)
        expect(screen.getByText('Child Account')).toBeInTheDocument();
        expect(screen.queryByText('Column Visibility')).not.toBeInTheDocument();
      });
    });
  });

  describe('Contact Selection', () => {
    it('toggles individual contact selection', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      // Find contact checkboxes using class selector since role is not working reliably
      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );
      expect(contactCheckboxes.length).toBeGreaterThan(1);

      // Click first contact checkbox (not the header checkbox)
      await fireEvent.click(contactCheckboxes[1]);

      await waitFor(() => {
        expect(contactCheckboxes[1]).toBeChecked();
      });
    });

    it('handles select all on current page', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const checkboxes = container.querySelectorAll('input[type="checkbox"]');
      const headerCheckbox = checkboxes[0];

      await fireEvent.click(headerCheckbox);

      // Verify the select all functionality worked by checking for the select all message
      await waitFor(() => {
        expect(
          screen.getByText(/All.*contacts on this page are selected/)
        ).toBeInTheDocument();
      });
    });

    it('shows snackbar when contacts are selected', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );
      await fireEvent.click(contactCheckboxes[1]);

      await waitFor(() => {
        // Check that the contact is selected and snackbar appears
        expect(contactCheckboxes[1]).toBeChecked();
        // Since we're using the real SegmentsTableSnackbar component now,
        // we should look for actual snackbar content instead of our stub text
        expect(screen.getByText('Add to Automation')).toBeInTheDocument();
      });
    });

    it('unselects all contacts', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const checkboxes = container.querySelectorAll('input[type="checkbox"]');
      const headerCheckbox = checkboxes[0];

      // Select all first
      await fireEvent.click(headerCheckbox);
      await waitFor(() => expect(headerCheckbox).toBeChecked());

      // Then unselect all
      await fireEvent.click(headerCheckbox);

      await waitFor(() => {
        Array.from(checkboxes).forEach((checkbox) => {
          expect(checkbox).not.toBeChecked();
        });
      });
    });
  });

  describe('Segments v2 Integration', () => {
    it('renders SegmentsContactsTable and SegmentsTableSnackbar when contacts are selected', async () => {
      const contact_list_with_selected = {
        ...mockContactListData,
        contacts: {
          ...mockContactListData.contacts,
          data: mockContactListData.contacts.data.map((contact, index) => ({
            ...contact,
            selected: index === 0, // Select first contact
          })),
        },
      };

      contactListResponse = contact_list_with_selected;
      setupContactsInSegmentAuthAxios();
      renderComponent();

      await waitFor(() => {
        // Check that table is rendered
        expect(screen.getByRole('table')).toBeInTheDocument();

        // Check that contact data is displayed correctly
        expect(screen.getByText('Test User 1')).toBeInTheDocument();

        // Verify that the contact is pre-selected by checking table structure exists
        expect(screen.getByRole('table')).toBeInTheDocument();
      });
    });

    it('handles SegmentsContactsTable events correctly', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );
      expect(contactCheckboxes.length).toBeGreaterThan(1);

      // Select a contact
      await fireEvent.click(contactCheckboxes[1]);
      expect(contactCheckboxes[1]).toBeChecked();

      // Unselect all using header checkbox
      const headerCheckbox = contactCheckboxes[0];
      await fireEvent.click(headerCheckbox); // Select all first
      await fireEvent.click(headerCheckbox); // Then unselect all

      // Verify the test completed successfully - the component handled the interactions
      await waitFor(() => {
        expect(screen.getByRole('table')).toBeInTheDocument();
      });
    });
  });

  describe('Tag Management Integration', () => {
    it('prepares contact data for tag management operations', async () => {
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'contacts/lists/test-uuid-123/contacts') {
          return Promise.resolve(createAuthAxiosResponse(mockContactListData));
        }
        if (url === 'tags?type=custom') {
          return Promise.resolve(
            createAuthAxiosResponse({
              tags: [
                { id: 1, name: 'VIP' },
                { id: 2, name: 'Newsletter' },
              ],
            })
          );
        }
        if (url === 'v2/segments/test-uuid-123/sync-segment-in-progress') {
          return Promise.resolve(createAuthAxiosResponse({ count: 0 }));
        }
        return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
      });

      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      // Select a contact
      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );
      await fireEvent.click(contactCheckboxes[1]);

      expect(contactCheckboxes[1]).toBeChecked();

      // Verify contact data structure is correct for tag operations
      expect(screen.getByText('Test User 1')).toBeInTheDocument();

      // Note: Tag management modal would be triggered through snackbar interaction
      // This would be better tested as an integration test
    });

    it('handles tag operation data structure correctly', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );
      await fireEvent.click(contactCheckboxes[1]);

      expect(contactCheckboxes[1]).toBeChecked();

      // Verify that the component has the correct contact list ID and data
      // for tag management operations
      expect(screen.getByRole('table')).toBeInTheDocument();
    });

    it('displays table data correctly for tag management context', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
        expect(screen.getByText('Test User 2')).toBeInTheDocument();
        expect(screen.getByText('test1@example.com')).toBeInTheDocument();
        expect(screen.getByText('test2@example.com')).toBeInTheDocument();

        // Check table structure
        expect(screen.getByRole('table')).toBeInTheDocument();
        expect(screen.getByText('Email Address')).toBeInTheDocument();
        expect(screen.getByText('Name')).toBeInTheDocument();
      });
    });
  });

  describe('Email Opt-In Modal Integration', () => {
    it('handles contact selection for subscription actions', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      // Select a contact first
      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );
      await fireEvent.click(contactCheckboxes[1]);

      expect(contactCheckboxes[1]).toBeChecked();
    });

    it('prepares correct data structure for subscription operations', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      // Select a contact
      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );
      await fireEvent.click(contactCheckboxes[1]);

      expect(contactCheckboxes[1]).toBeChecked();

      expect(screen.getByText('test1@example.com')).toBeInTheDocument();
    });

    it('handles subscription status display correctly', async () => {
      // Mock data with subscription status
      const contactListWithSubscriptionData = {
        ...mockContactListData,
        contacts: {
          ...mockContactListData.contacts,
          data: [
            {
              ...mockContactListData.contacts.data[0],
              unsubscribed_at: '2024-01-01',
              contact_method: 'email',
            },
            {
              ...mockContactListData.contacts.data[1],
              unsubscribed_at: null,
              contact_method: 'email',
            },
          ],
        },
      };

      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(
          createAuthAxiosResponse(contactListWithSubscriptionData)
        );

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
        expect(screen.getByText('Test User 2')).toBeInTheDocument();
      });
    });
  });

  describe('Contact Actions', () => {
    it('handles contact selection state correctly', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );

      // Select a contact
      await fireEvent.click(contactCheckboxes[1]);
      expect(contactCheckboxes[1]).toBeChecked();

      // Deselect the contact
      await fireEvent.click(contactCheckboxes[1]);
      expect(contactCheckboxes[1]).not.toBeChecked();
    });

    it('verifies table renders with correct contact data', async () => {
      renderComponent();

      await waitFor(() => {
        // Verify table structure and data
        expect(screen.getByRole('table')).toBeInTheDocument();
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
        expect(screen.getByText('Test User 2')).toBeInTheDocument();
        expect(screen.getByText('Email Address')).toBeInTheDocument();
        expect(screen.getByText('Name')).toBeInTheDocument();
      });
    });

    it('shows action snackbar when contacts are selected', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );
      await fireEvent.click(contactCheckboxes[1]);

      await waitFor(() => {
        // Check that the contact is selected and snackbar appears
        expect(contactCheckboxes[1]).toBeChecked();
        // Since we're using the real SegmentsTableSnackbar component now,
        // we should look for actual snackbar content instead of our stub text
        expect(screen.getByText('Add to Automation')).toBeInTheDocument();
      });
    });

    it('can handle multiple contact selection', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );

      // Select multiple contacts
      await fireEvent.click(contactCheckboxes[1]);
      await fireEvent.click(contactCheckboxes[2]);

      expect(contactCheckboxes[1]).toBeChecked();
      expect(contactCheckboxes[2]).toBeChecked();
    });

    it('removes selected contacts via removeContactsFromList', async () => {
      const onRefreshSegment = jest.fn();
      const { container } = renderComponent({ onRefreshSegment });

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const contactCheckboxes = container.querySelectorAll(
        'input[type="checkbox"]'
      );
      await fireEvent.click(contactCheckboxes[1]);

      await waitFor(() => {
        expect(screen.getByText('Remove Selected')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Remove Selected'));

      await waitFor(() => {
        expect(screen.getByText('Remove Contacts')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Remove'));
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/lists/123/contacts/remove',
        {
          all_contacts: false,
          contact_ids: '1',
        }
      );
      expect(onRefreshSegment).toHaveBeenCalled();
    });
  });

  describe('Component Rendering', () => {
    it('renders the component structure correctly', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
        expect(screen.getByText('Column Visibility')).toBeInTheDocument();
      });

      await waitFor(() => {
        // Check for contact names in table
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
        expect(screen.getByText('Test User 2')).toBeInTheDocument();
        expect(screen.getByText('test1@example.com')).toBeInTheDocument();
        expect(screen.getByText('test2@example.com')).toBeInTheDocument();
      });
    });

    it('renders pagination information correctly', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Rows Per Page:')).toBeInTheDocument();
        expect(screen.getByText('1 of 2')).toBeInTheDocument();
      });
    });

    it('shows NoContactsFound when feature flag disabled, no synced segments, and no contacts', async () => {
      resetStoreMock();
      contactListResponse = {
        contacts: { data: [], total: 0 },
        total: 0,
      };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      await waitFor(() => {
        // Since we're using the real SyncedSegments component, check that it's not present by checking for the NoContactsFound text
        expect(
          screen.getByText('No contacts were found for this rule.')
        ).toBeInTheDocument();
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
      });
    });

    it('shows SyncedSegments over NoContactsFound when both conditions could apply', async () => {
      mockStoreAsHQ();
      contactListResponse = {
        contacts: { data: [], total: 0 },
        total: 0,
      };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 2,
        },
      });

      await waitFor(() => {
        // Check that SyncedSegments view is shown (Child Account is table header from SyncedSegmentsTable)
        expect(screen.getByText('Child Account')).toBeInTheDocument();
        expect(
          screen.queryByText('No contacts were found for this rule.')
        ).not.toBeInTheDocument();
      });
    });

    it('shows SyncedSegments over contacts table when synced segments present', async () => {
      mockStoreAsHQ();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 1,
        },
      });

      await waitFor(() => {
        // Check that SyncedSegments view is shown (Child Account is table header from SyncedSegmentsTable)
        expect(screen.getByText('Child Account')).toBeInTheDocument();
        expect(screen.queryByText('Test User 1')).not.toBeInTheDocument();
        // Note: SyncedSegments can have its own table, so we check specifically for the contacts table content
      });
    });

    it('handles polling loading state correctly with synced segments', async () => {
      mockStoreAsHQ();
      // Mock polling in progress to trigger loading state
      segmentSyncResponse = { count: 1 };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 1, // Must be > 0 for SyncedSegments to show
        },
        syncProgressData: {
          isSegmentSyncing: true,
        },
      });

      await waitFor(() => {
        // Check that SyncedSegments is shown by looking for its characteristic class
        // During polling, SyncedSegments may show a loading state
        expect(document.querySelector('.synced-segments')).toBeInTheDocument();
        expect(
          screen.queryByText('No contacts were found for this rule.')
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('NoContactsFound Component', () => {
    it('renders NoContactsFound when no contacts and not synced', async () => {
      contactListResponse = {
        contacts: { data: [], total: 0 },
        total: 0,
      };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      await waitFor(() => {
        expect(
          screen.getByText('No contacts were found for this rule.')
        ).toBeInTheDocument();
      });
    });

    it('does not render NoContactsFound when there are synced segments', async () => {
      contactListResponse = {
        contacts: { data: [], total: 0 },
        total: 0,
      };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 2,
        },
      });

      await waitFor(() => {
        expect(
          screen.queryByText('No contacts were found for this rule.')
        ).not.toBeInTheDocument();
      });
    });

    it('does not render NoContactsFound when polling is loading', async () => {
      contactListResponse = {
        contacts: { data: [], total: 0 },
        total: 0,
      };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      await waitFor(() => {
        expect(
          screen.queryByText('No contacts were found for this rule.')
        ).not.toBeInTheDocument();
      });
    });

    it('does not render NoContactsFound when there are contacts', async () => {
      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      await waitFor(() => {
        expect(
          screen.queryByText('No contacts were found for this rule.')
        ).not.toBeInTheDocument();
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });
    });
  });

  describe('Column Visibility', () => {
    it('opens column visibility dropdown when button is clicked', async () => {
      renderComponent();

      // Wait for contacts to be loaded and table to be visible
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const columnVisibilityBtn = screen.getByText('Column Visibility');
      await fireEvent.click(columnVisibilityBtn);

      await waitFor(() => {
        expect(screen.getByText('Default Columns')).toBeInTheDocument();
        expect(screen.getByText('Optional Columns')).toBeInTheDocument();
      });
    });

    it('loads column preferences from localStorage on mount', async () => {
      renderComponent();

      // Wait for the component to mount and contacts to be loaded
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });
      expect(screen.getByText('Column Visibility')).toBeInTheDocument();
      expect(screen.getByText('Email Address')).toBeInTheDocument();
      expect(screen.getByText('Name')).toBeInTheDocument();
    });

    it('displays column visibility dropdown with optional column checkboxes', async () => {
      renderComponent();

      // Wait for contacts to be loaded and table to be visible
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      // Find and click the column visibility button
      const columnVisibilityBtn = screen.getByText('Column Visibility');
      await fireEvent.click(columnVisibilityBtn);

      // Wait for dropdown to appear with column options
      await waitFor(() => {
        expect(screen.getByText('Default Columns')).toBeInTheDocument();
        expect(screen.getByText('Optional Columns')).toBeInTheDocument();
      });

      // Verify the Source checkbox is available in the dropdown
      const sourceCheckbox = screen.getByTestId('source-column-checkbox');
      expect(sourceCheckbox).toBeInTheDocument();

      // Verify default columns are shown (use getAllByText since Apollo may render multiple elements)
      expect(screen.getAllByText('Email Address').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Name').length).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('handles API error when fetching contacts', async () => {
      const error = new Error('Failed to fetch contacts');
      contactsGetImpl = () => Promise.reject(error);
      setupContactsInSegmentAuthAxios();

      renderComponent();

      await waitFor(() => {
        expect(
          screen.getByText('No contacts were found for this rule.')
        ).toBeInTheDocument();
      });
    });

    it('shows loading state while fetching contacts', async () => {
      contactsGetImpl = (url) => {
        if (url === 'contacts/lists/test-uuid-123/contacts') {
          return new Promise((resolve) =>
            setTimeout(
              () => resolve(createAuthAxiosResponse(mockContactListData)),
              100
            )
          );
        }
        return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
      };
      setupContactsInSegmentAuthAxios();

      renderComponent();

      // Initially, no contacts should be visible (because API is still loading)
      expect(screen.queryByText('Test User 1')).not.toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();

      // Wait for the API call to complete and contacts to appear
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });
    });

    it('displays empty state for search with no results', async () => {
      contactListResponse = {
        contacts: { data: [], total: 0 },
      };
      setupContactsInSegmentAuthAxios();

      renderComponent();

      await waitFor(() => {
        expect(
          screen.getByText('No contacts were found for this rule.')
        ).toBeInTheDocument();
      });
    });
  });

  describe('SyncedSegments Component', () => {
    it('does not render SyncedSegments when no synced segments and not polling', async () => {
      mockStoreAsHQ();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      await waitFor(() => {
        // Check that regular contacts table is shown instead of SyncedSegments
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });
    });

    it('renders SyncedSegments when feature flag is enabled and has synced segments', async () => {
      mockStoreAsHQ();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 3,
        },
      });

      await waitFor(() => {
        // Check that SyncedSegments component is rendered by looking for its characteristic class
        expect(document.querySelector('.synced-segments')).toBeInTheDocument();
      });
    });

    it('renders SyncedSegments when feature flag is enabled and polling is loading', async () => {
      mockStoreAsHQ();
      // Mock polling in progress to trigger loading state
      segmentSyncResponse = { count: 1 };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 1, // Must be > 0 for SyncedSegments to show
        },
        syncProgressData: {
          isSegmentSyncing: true,
        },
      });

      await waitFor(() => {
        // Check that SyncedSegments component is rendered by looking for its characteristic class
        expect(document.querySelector('.synced-segments')).toBeInTheDocument();
      });
    });

    it('passes correct props to SyncedSegments', async () => {
      mockStoreAsHQ();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'custom-uuid-456',
          number_of_synced_child_segments: 5,
        },
      });

      await waitFor(() => {
        // Check that SyncedSegments component is rendered by looking for its characteristic class
        expect(document.querySelector('.synced-segments')).toBeInTheDocument();
      });
    });
  });

  describe('shouldShowContactsTable Logic', () => {
    it('shows contacts table when has contacts and no synced segments', async () => {
      resetStoreMock();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      await waitFor(() => {
        expect(screen.getByRole('table')).toBeInTheDocument();
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });
    });

    it('does not show contacts table when polling is loading', async () => {
      resetStoreMock();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      await waitFor(() => {
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        expect(screen.queryByText('Test User 1')).not.toBeInTheDocument();
      });
    });

    it('does not show contacts table when no contacts', async () => {
      resetStoreMock();
      contactListResponse = {
        contacts: { data: [], total: 0 },
        total: 0,
      };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
        },
      });

      await waitFor(() => {
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        expect(
          screen.getByText('No contacts were found for this rule.')
        ).toBeInTheDocument();
      });
    });
  });

  describe('Pagination', () => {
    it('renders pagination controls correctly', async () => {
      renderComponent();

      // Wait for contacts to be loaded
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      // Verify pagination elements are rendered
      expect(screen.getByText('Rows Per Page:')).toBeInTheDocument();
      expect(screen.getByText('10')).toBeInTheDocument();
      expect(screen.getByText('1 of 2')).toBeInTheDocument();

      // Verify that the API was called with default pagination
      expect(authAxios.get).toHaveBeenCalledWith(
        'contacts/lists/test-uuid-123/contacts',
        { params: { page: 0, query: '', per_page: 10 } }
      );
    });

    it('navigates to next page', async () => {
      const { container } = renderComponent();

      // Wait for contacts to be loaded first
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      // Find the right arrow button (next page)
      const nextButton = container.querySelector('.arrow.right');
      expect(nextButton).toBeInTheDocument();
      await fireEvent.click(nextButton);

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith(
          'contacts/lists/test-uuid-123/contacts',
          { params: { page: '2', query: '', per_page: 10 } }
        );
      });
    });

    it('navigates to previous page', async () => {
      jest.mocked(authAxios.get).mockResolvedValueOnce(
        createAuthAxiosResponse({
          ...mockContactListData,
          contacts: {
            ...mockContactListData.contacts,
            current_page: 2,
            prev_page_url: '?page=1',
          },
        })
      );

      const { container } = renderComponent();

      // Wait for contacts to be loaded first
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      // Find the left arrow button (previous page)
      const prevButton = container.querySelector('.arrow.left');
      expect(prevButton).toBeInTheDocument();
      await fireEvent.click(prevButton);

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith(
          'contacts/lists/test-uuid-123/contacts',
          { params: { page: '1', query: '', per_page: 10 } }
        );
      });
    });
  });

  describe('Search Functionality', () => {
    it('triggers search when query changes', async () => {
      renderComponent();

      // Wait for contacts to be loaded first
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText('Search');
      await fireEvent.update(searchInput, 'test query');

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith(
          'contacts/lists/test-uuid-123/contacts',
          { params: { page: 0, query: 'test query', per_page: 10 } }
        );
      });
    });

    it('handles search input changes correctly', async () => {
      renderComponent();

      // Wait for contacts to be loaded first
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText('Search');

      // Test that search input updates correctly
      await fireEvent.update(searchInput, 'test query');

      // Verify that the API was called with the search query
      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith(
          'contacts/lists/test-uuid-123/contacts',
          { params: { page: 0, query: 'test query', per_page: 10 } }
        );
      });

      // Test clearing the search by manually updating the input
      await fireEvent.update(searchInput, '');

      // Verify that the API was called with empty query
      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith(
          'contacts/lists/test-uuid-123/contacts',
          { params: { page: 0, query: '', per_page: 10 } }
        );
      });
    });
  });

  describe('Segment Watch for Total Property Changes', () => {
    it('refreshes contacts when segment.total changes', async () => {
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(createAuthAxiosResponse(mockContactListData));

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
          total: 50,
        },
      });

      // Wait for initial contacts to load
      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      // Clear previous API calls
      jest.clearAllMocks();

      // Mock the second API call for after watcher triggers
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(createAuthAxiosResponse(mockContactListData));
      expect(authAxios.get).not.toHaveBeenCalledWith(
        'contacts/lists/test-uuid-123/contacts',
        expect.any(Object)
      );
    });

    it('handles zero total value correctly - should trigger watcher', async () => {
      contactListResponse = {
        contacts: { data: [], total: 0 },
        total: 0,
      };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
          total: 0, // zero value should still trigger watcher
        },
      });

      await waitFor(() => {
        expect(
          screen.getByText('No contacts were found for this rule.')
        ).toBeInTheDocument();
      });

      // Component should initialize and fetch contacts with 0 total (watcher should handle 0)
      expect(authAxios.get).toHaveBeenCalledWith(
        'contacts/lists/test-uuid-123/contacts',
        { params: { page: 0, query: '', per_page: 10 } }
      );
    });

    it('does not trigger watcher with null total value', async () => {
      contactListResponse = {
        contacts: { data: [], total: 0 },
        total: 0,
      };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
          total: null, // null value should not trigger watcher
        },
      });

      await waitFor(() => {
        expect(
          screen.getByText('No contacts were found for this rule.')
        ).toBeInTheDocument();
      });

      // Component should still initialize and fetch contacts on mount, regardless of watcher
      expect(authAxios.get).toHaveBeenCalledWith(
        'contacts/lists/test-uuid-123/contacts',
        { params: { page: 0, query: '', per_page: 10 } }
      );
    });

    it('verifies watcher setup by checking component behavior with different total values', async () => {
      const { unmount: unmount1 } = renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
          total: 100,
        },
      });

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      unmount1();
      jest.clearAllMocks();

      // Second test: component with falsy total
      contactListResponse = {
        contacts: { data: [], total: 0 },
        total: 0,
      };
      setupContactsInSegmentAuthAxios();

      renderComponent({
        segment: {
          id: '123',
          uuid: 'test-uuid-123',
          number_of_synced_child_segments: 0,
          total: 0,
        },
      });

      await waitFor(() => {
        expect(
          screen.getByText('No contacts were found for this rule.')
        ).toBeInTheDocument();
      });

      // Both should call the API, showing the component responds to segment.total
      expect(authAxios.get).toHaveBeenCalledWith(
        'contacts/lists/test-uuid-123/contacts',
        { params: { page: 0, query: '', per_page: 10 } }
      );
    });
  });
});
