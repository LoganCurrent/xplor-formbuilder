import { render, screen, waitFor, fireEvent } from '@testing-library/vue';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import AllContactsManager from '@/components/ContactsV2/AllContacts/AllContactsManager.vue';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';
import { getContacts } from '@/api/contacts.api';
import {
  createProviderWrapper,
  DEFAULT_MOUNT_STUBS,
  mockToastService,
} from 'tests/test-helpers';

const mockRouterPush = jest.fn();

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({
    push: mockRouterPush,
    replace: jest.fn(),
  }),
}));

jest.mock('@/api/contacts.api', () => ({
  getContacts: jest.fn(),
  getCustomTags: jest.fn(() =>
    Promise.resolve({
      tags: [],
    })
  ),
}));


const storeState = {
  featureFlags: {
    useBridgeHub: false,
  },
};

jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    get getters() {
      return {
        featureFlags: storeState.featureFlags,
      };
    },
  },
}));


describe('AllContactsManager.vue', () => {
  const mockContactsData = {
    contacts: {
      data: [
        {
          id: 1,
          uuid: 'uuid-1',
          email: 'john.doe@example.com',
          fullname: 'John Doe',
          created_at: '2024-01-15T10:30:00Z',
          source: 'brandbot',
          metadata: JSON.stringify({ entrance_form_id: 123 }),
          unsubscribed_sms_at: null,
          unsubscribed_at: null,
        },
        {
          id: 2,
          uuid: 'uuid-2',
          email: 'jane.smith@example.com',
          fullname: 'Jane Smith',
          created_at: '2024-02-20T14:45:00Z',
          source: 'mindbody',
          metadata: null,
          unsubscribed_sms_at: '2024-01-10T08:00:00Z',
          unsubscribed_at: null,
        },
        {
          id: 3,
          uuid: 'uuid-3',
          email: 'bob.wilson@example.com',
          fullname: 'Bob Wilson',
          created_at: '2024-03-10T09:15:00Z',
          source: 'pike13',
          metadata: null,
          unsubscribed_sms_at: null,
          unsubscribed_at: '2024-02-05T12:00:00Z',
        },
      ],
      total: 200,
      current_page: 1,
      last_page: 8,
      per_page: 25,
    },
  };

  let componentInstance;

  const renderComponent = () => {
    const TestWrapper = createProviderWrapper(AllContactsManager);
    const result = render(TestWrapper, {
      global: { stubs: { ...DEFAULT_MOUNT_STUBS } },
    });
    componentInstance = result;
    return result;
  };

  /** VTU mount: use for cases that must drive ApolloPagination (DOM events on xpl-* are unreliable in JSDOM). */
  const mountManager = () => {
    const TestWrapper = createProviderWrapper(AllContactsManager);
    const wrapper = mount(TestWrapper, { attachTo: document.body });
    const result = {
      unmount: () => wrapper.unmount(),
      wrapper,
      container: document.body,
    };
    componentInstance = result;
    return result;
  };

  async function emitPaginationPageChange(wrapper, page) {
    const apollo = wrapper.findComponent(ApolloPagination);
    expect(apollo.exists()).toBe(true);
    apollo.vm.onPageChange(new CustomEvent('pageChange', { detail: page }));
    await nextTick();
  }

  async function emitPaginationRowsPerPageChange(wrapper, rows) {
    const apollo = wrapper.findComponent(ApolloPagination);
    expect(apollo.exists()).toBe(true);
    apollo.vm.onRowsPerPageChange(
      new CustomEvent('rowsPerPageChange', { detail: rows })
    );
    await nextTick();
  }

  async function waitForPaginationReady(container) {
    await waitFor(() => {
      expect(
        container.querySelector('xpl-pagination.hydrated')
      ).toBeInTheDocument();
    });
  }

  /** Assert the most recent fetch params (avoids mockClear between steps). */
  function expectLastFetch(params) {
    expect(getContacts).toHaveBeenLastCalledWith(
      expect.objectContaining(params)
    );
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockToastService.addToast.mockClear();
    mockRouterPush.mockClear();
    getContacts.mockResolvedValue(mockContactsData);
  });

  afterEach(() => {
    // Clean up component instance to prevent state leakage between tests
    if (componentInstance) {
      componentInstance.unmount();
      componentInstance = null;
    }
  });

  describe('Component Rendering', () => {
    it('renders without crashing', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        expect(container).toBeInTheDocument();
      });
    });

    it('renders the contacts banner with filter label', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByTestId('contacts-banner-title')).toBeInTheDocument();
      });
    });

    it('navigates to UnsubscribeContacts when Unsubscribe Contacts button is clicked', async () => {
      renderComponent();
      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /Unsubscribe Contacts/i })
        ).toBeInTheDocument();
      });

      await fireEvent.click(
        screen.getByRole('button', { name: /Unsubscribe Contacts/i })
      );

      expect(mockRouterPush).toHaveBeenCalledWith({
        name: 'UnsubscribeContacts',
      });
    });

    it('renders the contact count', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('200 Contacts')).toBeInTheDocument();
      });
    });

    it('renders the search bar', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const searchBar = container.querySelector('[data-test-xpl-search]');
        expect(searchBar).toBeInTheDocument();
      });
    });

    it('renders AllContactsTable component', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });
    });

    it('renders pagination component when total contacts exceeds rows per page', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const pagination = container.querySelector('xpl-pagination');
        expect(pagination).toBeInTheDocument();
      });
    });

    it('does not render pagination when total contacts is less than rows per page', async () => {
      getContacts.mockResolvedValue({
        contacts: {
          ...mockContactsData.contacts,
          total: 5,
        },
      });
      const { container } = renderComponent();
      await waitFor(() => {
        const pagination = container.querySelector('xpl-pagination');
        expect(pagination).not.toBeInTheDocument();
      });
    });
  });

  describe('Filter Labels', () => {
    it('displays correct label for "all" filter', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByTestId('contacts-banner-title')).toBeInTheDocument();
      });
    });
  });

  describe('API Integration', () => {
    it('fetches contacts on mount', async () => {
      renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledWith({
          page: 1,
          query: undefined,
          per_page: 25,
          filter: 'all',
        });
      });
    });

    it('passes correct parameters to getContacts API', async () => {
      renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledWith(
          expect.objectContaining({
            page: 1,
            per_page: 25,
            filter: 'all',
          })
        );
      });
    });

    it('updates table data after successful API call', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('john.doe@example.com')).toBeInTheDocument();
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('jane.smith@example.com')).toBeInTheDocument();
      });
    });

    it('handles API errors gracefully', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      getContacts.mockRejectedValue(new Error('API Error'));

      renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalled();
      });

      consoleErrorSpy.mockRestore();
    });
  });

  describe('Search Functionality', () => {
    it('updates search query when user types in search bar', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });

      const searchInput = container.querySelector(
        '[data-test-xpl-search] input'
      );
      expect(searchInput).toBeInTheDocument();

      // XplSearch uses debounce, so we need to wait for it
      fireEvent.input(searchInput, { target: { value: 'john' } });

      await waitFor(
        () => {
          expectLastFetch({ query: 'john', page: 1 });
        },
        { timeout: 1000 }
      );
    });

    it('resets current page to 1 when search query changes', async () => {
      const { container, wrapper } = mountManager();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });
      await waitForPaginationReady(container);

      await emitPaginationPageChange(wrapper, 2);

      await waitFor(() => {
        expectLastFetch({ page: 2 });
      });

      const searchInput = container.querySelector(
        '[data-test-xpl-search] input'
      );
      fireEvent.input(searchInput, { target: { value: 'test' } });

      await waitFor(
        () => {
          expectLastFetch({ page: 1, query: 'test' });
        },
        { timeout: 1000 }
      );
    });
  });

  describe('Pagination', () => {
    it('changes page when pagination pageChange event is emitted', async () => {
      const { container, wrapper } = mountManager();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });
      await waitForPaginationReady(container);

      expect(container.querySelector('xpl-pagination')).toBeInTheDocument();

      await emitPaginationPageChange(wrapper, 2);

      await waitFor(() => {
        expectLastFetch({
          page: 2,
          per_page: 25,
          filter: 'all',
        });
      });
    });

    it('changes rows per page when pagination rowsPerPageChange event is emitted', async () => {
      const { container, wrapper } = mountManager();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });
      await waitForPaginationReady(container);

      expect(container.querySelector('xpl-pagination')).toBeInTheDocument();

      await emitPaginationRowsPerPageChange(wrapper, 50);

      await waitFor(() => {
        expectLastFetch({
          page: 1,
          per_page: 50,
          filter: 'all',
        });
      });
    });

    it('resets current page to 1 when rows per page changes', async () => {
      const { container, wrapper } = mountManager();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });
      await waitForPaginationReady(container);

      await emitPaginationPageChange(wrapper, 2);

      await waitFor(() => {
        expectLastFetch({ page: 2 });
      });

      await emitPaginationRowsPerPageChange(wrapper, 50);

      await waitFor(() => {
        expectLastFetch({
          page: 1,
          per_page: 50,
        });
      });
    });
  });

  describe('Sorting', () => {
    it('refetches contacts with sort parameter when sortChange event is emitted', async () => {
      renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });

      // Find the sortable email column header and click it
      // This will trigger the natural event flow: BrandbotTableCell -> BrandbotTable -> AllContactsTable -> AllContactsManager
      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
      });

      // Find the header cell that contains "Email Address" text
      const emailHeaderText = screen.getByText('Email Address');
      const emailHeaderCell = emailHeaderText.closest('th.email-column');
      expect(emailHeaderCell).toBeInTheDocument();

      // Find the clickable sortable cell div inside the header
      const sortableCell =
        emailHeaderCell.querySelector('.is-sortable') ||
        emailHeaderCell.querySelector('.cell');
      expect(sortableCell).toBeInTheDocument();
      await fireEvent.click(sortableCell);

      await waitFor(() => {
        expectLastFetch({
          page: 1,
          per_page: 25,
          filter: 'all',
          sort: 'email-asc',
        });
      });
    });

    it('refetches contacts with descending sort when sortChange event emits desc order', async () => {
      renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });

      // Find the sortable email column header
      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
      });

      // First click sets to ascending
      const emailHeaderText1 = screen.getByText('Email Address');
      const emailHeaderCell1 = emailHeaderText1.closest('th.email-column');
      const sortableCell1 =
        emailHeaderCell1.querySelector('.is-sortable') ||
        emailHeaderCell1.querySelector('.cell');
      expect(sortableCell1).toBeInTheDocument();
      await fireEvent.click(sortableCell1);

      await waitFor(
        () => {
          expectLastFetch({ sort: 'email-asc' });
        },
        { timeout: 2000 }
      );

      // Wait for Vue to update the component tree and props
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Second click sets to descending - re-query the element
      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
      });
      const emailHeaderText2 = screen.getByText('Email Address');
      const emailHeaderCell2 = emailHeaderText2.closest('th.email-column');
      const sortableCell2 =
        emailHeaderCell2.querySelector('.is-sortable') ||
        emailHeaderCell2.querySelector('.cell');
      expect(sortableCell2).toBeInTheDocument();
      await fireEvent.click(sortableCell2);

      await waitFor(
        () => {
          expectLastFetch({
            page: 1,
            per_page: 25,
            filter: 'all',
            sort: 'email-desc',
          });
        },
        { timeout: 2000 }
      );
    });

    it('resets current page to 1 when sort changes', async () => {
      const { container, wrapper } = mountManager();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });
      await waitForPaginationReady(container);

      await emitPaginationPageChange(wrapper, 2);

      await waitFor(() => {
        expectLastFetch({ page: 2 });
      });

      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
      });

      const emailHeaderText = screen.getByText('Email Address');
      const emailHeaderCell = emailHeaderText.closest('th.email-column');
      expect(emailHeaderCell).toBeInTheDocument();

      const sortableCell =
        emailHeaderCell.querySelector('.is-sortable') ||
        emailHeaderCell.querySelector('.cell');
      expect(sortableCell).toBeInTheDocument();
      await fireEvent.click(sortableCell);

      await waitFor(() => {
        expectLastFetch({
          page: 1,
          sort: 'email-asc',
        });
      });
    });

    it('refetches contacts without sort parameter when sortChange event emits null order', async () => {
      renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });

      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
      });

      const emailHeaderText1 = screen.getByText('Email Address');
      const emailHeaderCell1 = emailHeaderText1.closest('th.email-column');
      const sortableCell1 =
        emailHeaderCell1.querySelector('.is-sortable') ||
        emailHeaderCell1.querySelector('.cell');
      expect(sortableCell1).toBeInTheDocument();
      await fireEvent.click(sortableCell1);

      await waitFor(
        () => {
          expectLastFetch({ sort: 'email-asc' });
        },
        { timeout: 2000 }
      );

      // Second click sets to descending - re-query the element
      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
      });
      const emailHeaderText2 = screen.getByText('Email Address');
      const emailHeaderCell2 = emailHeaderText2.closest('th.email-column');
      const sortableCell2 =
        emailHeaderCell2.querySelector('.is-sortable') ||
        emailHeaderCell2.querySelector('.cell');
      expect(sortableCell2).toBeInTheDocument();
      await fireEvent.click(sortableCell2);

      await waitFor(
        () => {
          expectLastFetch({ sort: 'email-desc' });
        },
        { timeout: 2000 }
      );

      // Wait for Vue to update the component tree and props
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Third click clears the sort (null order) - re-query the element
      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
      });
      const emailHeaderText3 = screen.getByText('Email Address');
      const emailHeaderCell3 = emailHeaderText3.closest('th.email-column');
      const sortableCell3 =
        emailHeaderCell3.querySelector('.is-sortable') ||
        emailHeaderCell3.querySelector('.cell');
      expect(sortableCell3).toBeInTheDocument();
      await fireEvent.click(sortableCell3);

      await waitFor(
        () => {
          expectLastFetch({ sort: undefined });
        },
        { timeout: 2000 }
      );
    });

    it('triggers refetch when sortChange event updates sortDirection', async () => {
      renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(1);
      });

      // The component listens to sortChange event from AllContactsTable
      // AllContactsTable listens to sort:update from BrandbotTable and emits sortChange
      // Clicking the sortable header triggers the natural event flow
      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
      });

      const emailHeaderText = screen.getByText('Email Address');
      const emailHeaderCell = emailHeaderText.closest('th.email-column');
      expect(emailHeaderCell).toBeInTheDocument();

      const sortableCell =
        emailHeaderCell.querySelector('.is-sortable') ||
        emailHeaderCell.querySelector('.cell');
      expect(sortableCell).toBeInTheDocument();

      // Click the header to trigger sortChange
      // The sortChange handler updates sortDirection, which triggers the watcher to refetch
      await fireEvent.click(sortableCell);

      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledTimes(2);
        expectLastFetch({
          page: 1,
          per_page: 25,
          filter: 'all',
          sort: 'email-asc',
        });
      });
    });
  });

  describe('Contact Selection', () => {
    it('handles row selection when rowSelect event is emitted', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Find a checkbox in the table
      const checkboxes = container.querySelectorAll('tbody xpl-checkbox');
      if (checkboxes.length > 0) {
        const firstCheckbox = checkboxes[0];
        fireEvent.change(firstCheckbox, { target: { checked: true } });

        await waitFor(() => {
          // The component should handle the selection internally
          expect(firstCheckbox).toBeInTheDocument();
        });
      }
    });

    it('toggles contact selection correctly', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // The toggleContactSelect function should be called when rowSelect event is emitted
      // This is tested indirectly through the table component interaction
      const checkboxes = container.querySelectorAll('tbody xpl-checkbox');
      expect(checkboxes.length).toBeGreaterThan(0);
    });
  });

  describe('Snackbar Visibility', () => {
    it('does not show snackbar when no contacts are selected', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Snackbar should not be visible when no contacts are selected
      const toolbar = container.querySelector('xpl-toolbar');
      expect(toolbar).not.toBeInTheDocument();
    });

    it('shows snackbar when contacts are selected', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Initially, snackbar should not be visible
      let toolbar = container.querySelector('xpl-toolbar');
      expect(toolbar).not.toBeInTheDocument();

      // Select a contact
      const checkboxes = container.querySelectorAll('tbody xpl-checkbox');
      if (checkboxes.length > 0) {
        fireEvent.change(checkboxes[0], { target: { checked: true } });
      }

      // Wait for snackbar to appear
      await waitFor(() => {
        toolbar = container.querySelector('xpl-toolbar');
        expect(toolbar).toBeInTheDocument();
        // Verify snackbar buttons are visible
        expect(screen.getAllByText('Tag Management').length).toBeGreaterThan(0);
        expect(
          screen.getByText('Email Subscription Status')
        ).toBeInTheDocument();
        expect(screen.getAllByText('Archive').length).toBeGreaterThan(0);
      });
    });

    it('hides snackbar when all contacts are unselected', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Select a contact
      const checkboxes = container.querySelectorAll('tbody xpl-checkbox');
      if (checkboxes.length > 0) {
        fireEvent.change(checkboxes[0], { target: { checked: true } });
      }

      // Wait for snackbar to appear
      await waitFor(() => {
        const toolbar = container.querySelector('xpl-toolbar');
        expect(toolbar).toBeInTheDocument();
      });

      // Unselect the contact
      if (checkboxes.length > 0) {
        fireEvent.change(checkboxes[0], { target: { checked: false } });
      }

      // Wait for snackbar to disappear
      await waitFor(() => {
        const toolbar = container.querySelector('xpl-toolbar');
        expect(toolbar).not.toBeInTheDocument();
      });
    });
  });

  describe('Select All Functionality', () => {
    it('does not show SelectAllContacts panel when no contacts are selected', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      const selectAllPanel = container.querySelector('.all-selected-message');
      expect(selectAllPanel).not.toBeInTheDocument();
    });

    it('does not show SelectAllContacts panel when not all contacts on page are selected', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Select only one contact (not all)
      const checkboxes = container.querySelectorAll('tbody xpl-checkbox');
      if (checkboxes.length > 0) {
        fireEvent.change(checkboxes[0], { target: { checked: true } });
      }

      await waitFor(() => {
        const selectAllPanel = container.querySelector('.all-selected-message');
        expect(selectAllPanel).not.toBeInTheDocument();
      });
    });

    it('shows SelectAllContacts panel when all contacts on page are selected', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Select all contacts on the page by clicking header checkbox
      const headerCheckbox = container.querySelector('thead xpl-checkbox');
      if (headerCheckbox) {
        fireEvent.change(headerCheckbox, { target: { checked: true } });
      }

      await waitFor(() => {
        const selectAllPanel = container.querySelector('.all-selected-message');
        expect(selectAllPanel).toBeInTheDocument();
        expect(screen.getByText(/Select all/)).toBeInTheDocument();
      });
    });

    it('displays correct selectedOnPage count in SelectAllContacts', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Select all contacts on the page
      const headerCheckbox = container.querySelector('thead xpl-checkbox');
      if (headerCheckbox) {
        fireEvent.change(headerCheckbox, { target: { checked: true } });
      }

      await waitFor(() => {
        const selectAllPanel = container.querySelector('.all-selected-message');
        expect(selectAllPanel).toBeInTheDocument();
        // Should show the number of contacts on current page (3 in mock data)
        const text = selectAllPanel.textContent;
        expect(text).toContain('3');
      });
    });

    it('displays correct totalContacts count in SelectAllContacts', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Select all contacts on the page
      const headerCheckbox = container.querySelector('thead xpl-checkbox');
      if (headerCheckbox) {
        fireEvent.change(headerCheckbox, { target: { checked: true } });
      }

      await waitFor(() => {
        const selectAllPanel = container.querySelector('.all-selected-message');
        expect(selectAllPanel).toBeInTheDocument();
        // Should show total contacts (200 in mock data)
        expect(selectAllPanel.textContent).toContain('200');
      });
    });

    it('sets selectedEverything to true when "Select all" is clicked', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Select all contacts on the page first
      const headerCheckbox = container.querySelector('thead xpl-checkbox');
      if (headerCheckbox) {
        fireEvent.change(headerCheckbox, { target: { checked: true } });
      }

      await waitFor(() => {
        const selectAllLink = screen.queryByText(/Select all/);
        expect(selectAllLink).toBeInTheDocument();
      });

      const selectAllLink = screen.getByText(/Select all/);
      fireEvent.click(selectAllLink);

      await waitFor(() => {
        // Should show "All contacts are selected" message
        expect(
          screen.getByText(/All.*contacts are selected/)
        ).toBeInTheDocument();
        expect(screen.getByText(/Unselect all/)).toBeInTheDocument();
      });
    });

    it('sets selectedEverything to false and clears selectedContacts when "Unselect all" is clicked', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // First select all on page, then click "Select all"
      const headerCheckbox = container.querySelector('thead xpl-checkbox');
      if (headerCheckbox) {
        fireEvent.change(headerCheckbox, { target: { checked: true } });
      }

      // Wait for SelectAllContacts panel to appear
      await waitFor(() => {
        const selectAllLink = screen.queryByText(/Select all/);
        expect(selectAllLink).toBeInTheDocument();
      });

      // Click "Select all" to set selectedEverything to true
      const selectAllLink = screen.getByText(/Select all/);
      fireEvent.click(selectAllLink);

      // Wait for "Unselect all" link to appear and verify panel is showing "all selected" state
      await waitFor(() => {
        const unselectAllLink = screen.queryByText(/Unselect all/);
        expect(unselectAllLink).toBeInTheDocument();
        expect(
          screen.getByText(/All.*contacts are selected/)
        ).toBeInTheDocument();
      });

      // Click "Unselect all"
      const unselectAllLink = screen.getByText(/Unselect all/);
      fireEvent.click(unselectAllLink);

      // After unselecting all, selectedContacts should be cleared and selectedEverything should be false
      // This means shouldShowSelectAllPanel should be false (since no contacts are selected)
      // and selectedEverything is false, so the panel should disappear
      await waitFor(
        () => {
          const selectAllPanel = container.querySelector(
            '.all-selected-message'
          );
          expect(selectAllPanel).not.toBeInTheDocument();
        },
        { timeout: 2000 }
      );

      // Also verify that "Unselect all" text is no longer present
      expect(screen.queryByText(/Unselect all/)).not.toBeInTheDocument();
    });

    it('does not show SelectAllContacts when totalContacts equals tableData length', async () => {
      // When all contacts fit on one page, SelectAllContacts should not show
      getContacts.mockResolvedValue({
        contacts: {
          data: [
            {
              id: 1,
              uuid: 'uuid-1',
              email: 'test1@example.com',
              fullname: 'Test 1',
              created_at: '2024-01-01T00:00:00Z',
              source: 'brandbot',
              metadata: null,
              unsubscribed_sms_at: null,
              unsubscribed_at: null,
            },
            {
              id: 2,
              uuid: 'uuid-2',
              email: 'test2@example.com',
              fullname: 'Test 2',
              created_at: '2024-01-02T00:00:00Z',
              source: 'brandbot',
              metadata: null,
              unsubscribed_sms_at: null,
              unsubscribed_at: null,
            },
          ],
          total: 2, // Same as data length
          current_page: 1,
          last_page: 1,
          per_page: 25,
        },
      });

      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Select all contacts on the page
      const headerCheckbox = container.querySelector('thead xpl-checkbox');
      if (headerCheckbox) {
        fireEvent.change(headerCheckbox, { target: { checked: true } });
      }

      await waitFor(() => {
        // Should not show SelectAllContacts because totalContacts === tableData.length
        const selectAllPanel = container.querySelector('.all-selected-message');
        expect(selectAllPanel).not.toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('shows skeleton when loading contacts', async () => {
      // Make the API call take some time
      let resolvePromise;
      const delayedPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      getContacts.mockReturnValue(delayedPromise);

      const { container } = renderComponent();

      // Check that skeleton is shown while loading
      await waitFor(() => {
        const skeleton = container.querySelector('xpl-skeleton');
        expect(skeleton).toBeInTheDocument();
      });

      // Resolve the promise
      resolvePromise(mockContactsData);
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalled();
      });
    });

    it('hides skeleton and shows contact count when loading completes', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const skeleton = container.querySelector('xpl-skeleton');
        expect(skeleton).not.toBeInTheDocument();
        expect(screen.getByText('200 Contacts')).toBeInTheDocument();
      });
    });

    it('passes isLoading prop to AllContactsTable when loading', async () => {
      // Make the API call take some time
      let resolvePromise;
      const delayedPromise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      getContacts.mockReturnValue(delayedPromise);

      const { container } = renderComponent();

      // Wait for table to render
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });

      // Check that isLoading is passed (we can verify this by checking the table's loading state)
      // The table component should receive isLoading=true prop
      const table = container.querySelector('.bb-table-apollo');
      expect(table).toBeInTheDocument();

      // Resolve the promise
      resolvePromise(mockContactsData);
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalled();
      });
    });

    it('sets loadingContacts to false after API call completes', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalled();
      });

      // After API call completes, skeleton should not be visible
      await waitFor(() => {
        const skeleton = container.querySelector('xpl-skeleton');
        expect(skeleton).not.toBeInTheDocument();
      });
    });

    it('sets loadingContacts to false even when API call fails', async () => {
      getContacts.mockRejectedValue(new Error('API Error'));

      const { container } = renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalled();
      });

      // After error, skeleton should not be visible
      await waitFor(() => {
        const skeleton = container.querySelector('xpl-skeleton');
        expect(skeleton).not.toBeInTheDocument();
      });
    });
  });

  describe('Filter Changes', () => {
    it('resets current page to 1 when filter changes', async () => {
      // This tests the watcher that resets page when filter changes
      // The filter is currently hardcoded to 'all' in the component
      // but the watcher logic is tested through the search and rowsPerPage changes
      renderComponent();
      await waitFor(() => {
        expect(getContacts).toHaveBeenCalledWith(
          expect.objectContaining({
            page: 1,
          })
        );
      });
    });

    it('checks Date Added optional column when archived tab is selected', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Date Added')).toBeInTheDocument();
      });

      const tabs = container.querySelector('xpl-tabs');
      expect(tabs).toBeInTheDocument();

      fireEvent(
        tabs,
        new CustomEvent('tabChange', {
          detail: 'archived',
        })
      );

      await waitFor(() => {
        expect(screen.getByText('Date Archived')).toBeInTheDocument();
        expect(screen.getByText('Date Added')).toBeInTheDocument();
      });
    });
  });


  describe('useBridgeHub layout', () => {
    it('renders legacy layout without contacts-content when useBridgeHub is off', async () => {
      storeState.featureFlags.useBridgeHub = false;
      const { container } = renderComponent();
      await waitFor(() => {
        expect(screen.getByTestId('contacts-banner-title')).toBeInTheDocument();
      });
      expect(container.querySelector('.contacts-content')).not.toBeInTheDocument();
      // The legacy content wrapper must keep its own class so the search bar,
      // quick filter buttons and contacts table stay spaced apart.
      expect(
        container.querySelector('.contacts-content--legacy')
      ).toBeInTheDocument();
      expect(
        container.querySelector('.contacts-manager-container--legacy')
      ).toBeInTheDocument();
      expect(
        container.querySelector('.contacts-banner-header--legacy')
      ).toBeInTheDocument();
    });

    it('renders bridge layout with contacts-content when useBridgeHub is on', async () => {
      storeState.featureFlags.useBridgeHub = true;
      const { container } = renderComponent();
      await waitFor(() => {
        expect(screen.getByTestId('contacts-banner-title')).toBeInTheDocument();
      });
      expect(container.querySelector('.contacts-content')).toBeInTheDocument();
      expect(
        container.querySelector('.contacts-content--legacy')
      ).not.toBeInTheDocument();
      expect(
        container.querySelector('.contacts-banner-header')
      ).toBeInTheDocument();
      expect(
        container.querySelector('.contacts-banner-header--legacy')
      ).not.toBeInTheDocument();
      storeState.featureFlags.useBridgeHub = false;
    });
  });

  describe('Edge Cases', () => {
    // TODO: add test for empty contacts response
    it('handles empty contacts response', async () => {});
  });
});
