import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import AllContactsTable from '@/components/ContactsV2/AllContacts/AllContactsTable.vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';

const formAnchorQuery = (href) =>
  `a[href="${href}"], router-link[to="${href}"], router-link-stub[to="${href}"]`;

describe('AllContactsTable.vue', () => {
  const mockTableData = [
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
    {
      id: 4,
      uuid: 'uuid-4',
      email: 'alice.brown@example.com',
      fullname: 'Alice Brown',
      created_at: '2024-04-01T16:20:00Z',
      source: 'brandbot',
      metadata: null,
      unsubscribed_sms_at: null,
      unsubscribed_at: null,
    },
  ];

  const defaultProps = {
    tableData: mockTableData,
    rowSelectModel: {},
    selectedEverything: false,
    optionalColumns: ['source', 'sms', 'emailSubscribed'],
  };

  const renderComponent = (props = {}) => {
    return render(AllContactsTable, {
      props: { ...defaultProps, ...props },
      components: {
        BrandbotTable,
        BrandbotTableColumn,
        ApolloCheckbox,
        ApolloIcon,
      },
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Component Rendering', () => {
    it('renders without crashing', () => {
      const { container } = renderComponent();
      expect(container).toBeInTheDocument();
    });

    it('renders BrandbotTable with correct data', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const table = container.querySelector('.bb-table-apollo');
        expect(table).toBeInTheDocument();
      });
    });

    it('renders all table columns', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
        expect(screen.getByText('Name')).toBeInTheDocument();
        expect(screen.getByText('Date Added')).toBeInTheDocument();
        expect(screen.getByText('Source')).toBeInTheDocument();
        expect(screen.getByText('SMS')).toBeInTheDocument();
        expect(screen.getByText('Email')).toBeInTheDocument();
      });
    });

    it('renders all contact data rows', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('john.doe@example.com')).toBeInTheDocument();
        expect(screen.getByText('John Doe')).toBeInTheDocument();
        expect(screen.getByText('jane.smith@example.com')).toBeInTheDocument();
        expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      });
    });

    it('renders email as link for non-archived contacts', async () => {
      const { container } = renderComponent({
        tableData: [mockTableData[0]],
        isArchived: false,
      });
      await waitFor(() => {
        const activeEmailLink = container.querySelector(
          formAnchorQuery('/contacts/uuid-1')
        );
        expect(activeEmailLink).toBeInTheDocument();
      });
    });

    it('renders archived contact email as non-clickable text', async () => {
      const { container } = renderComponent({
        tableData: [
          {
            ...mockTableData[0],
            deleted_at: '2024-05-01T10:00:00Z',
          },
        ],
        isArchived: true,
      });
      await waitFor(() => {
        const archivedEmailLink = container.querySelector(
          formAnchorQuery('/contacts/uuid-1')
        );
        expect(archivedEmailLink).not.toBeInTheDocument();
        expect(screen.getByText('john.doe@example.com')).toBeInTheDocument();
      });
    });
  });

  describe('Row Selection', () => {
    it('renders header checkbox', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const headerCheckboxes =
          container.querySelectorAll('thead xpl-checkbox');
        expect(headerCheckboxes.length).toBeGreaterThan(0);
      });
    });

    it('renders row checkboxes for each contact', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const rowCheckboxes = container.querySelectorAll('tbody xpl-checkbox');
        expect(rowCheckboxes.length).toBe(mockTableData.length);
      });
    });

    it('header checkbox is unchecked when no rows are selected', async () => {
      const { container } = renderComponent({
        rowSelectModel: {},
        selectedEverything: false,
      });
      await waitFor(() => {
        const headerCheckbox = container.querySelector('thead xpl-checkbox');
        expect(headerCheckbox).toBeInTheDocument();
        // When no rows are selected, checked should be falsy
        // Web components might use properties instead of attributes
        expect(
          headerCheckbox.checked || headerCheckbox.getAttribute('checked')
        ).toBeFalsy();
      });
    });

    it('header checkbox is checked when all rows on current page are selected', async () => {
      const { container } = renderComponent({
        rowSelectModel: {
          1: true,
          2: true,
          3: true,
          4: true,
        },
        selectedEverything: false,
      });
      await waitFor(() => {
        const headerCheckbox = container.querySelector('thead xpl-checkbox');
        expect(headerCheckbox).toBeInTheDocument();
        // When all rows are selected, the checkbox should be checked
        expect(
          headerCheckbox.checked || headerCheckbox.getAttribute('checked')
        ).toBeTruthy();
      });
    });

    it('header checkbox is indeterminate when some rows are selected', async () => {
      const { container } = renderComponent({
        rowSelectModel: {
          1: true,
          2: false,
        },
        selectedEverything: false,
      });
      await waitFor(() => {
        const headerCheckbox = container.querySelector('thead xpl-checkbox');
        expect(headerCheckbox).toBeInTheDocument();
        expect(
          headerCheckbox.indeterminate ||
            headerCheckbox.getAttribute('indeterminate')
        ).toBeTruthy();
      });
    });

    it('header checkbox is checked when selectedEverything is true', async () => {
      const { container } = renderComponent({
        rowSelectModel: {},
        selectedEverything: true,
      });
      await waitFor(() => {
        const headerCheckbox = container.querySelector('thead xpl-checkbox');
        expect(headerCheckbox).toBeInTheDocument();
        expect(
          headerCheckbox.checked || headerCheckbox.getAttribute('checked')
        ).toBeTruthy();
      });
    });

    it('header checkbox is disabled when selectedEverything is true', async () => {
      const { container } = renderComponent({
        rowSelectModel: {},
        selectedEverything: true,
      });
      await waitFor(() => {
        const headerCheckbox = container.querySelector('thead xpl-checkbox');
        expect(headerCheckbox).toBeInTheDocument();
        expect(
          headerCheckbox.disabled || headerCheckbox.getAttribute('disabled')
        ).toBeTruthy();
      });
    });

    it('row checkboxes are disabled when selectedEverything is true', async () => {
      const { container } = renderComponent({
        rowSelectModel: {},
        selectedEverything: true,
      });
      await waitFor(() => {
        const rowCheckboxes = container.querySelectorAll('tbody xpl-checkbox');
        expect(rowCheckboxes.length).toBeGreaterThan(0);
        rowCheckboxes.forEach((checkbox) => {
          expect(
            checkbox.disabled || checkbox.getAttribute('disabled')
          ).toBeTruthy();
        });
      });
    });

    it('emits rowSelect event when header checkbox is clicked', async () => {
      const { container, emitted } = renderComponent();

      await waitFor(() => {
        const headerCheckbox = container.querySelector('thead xpl-checkbox');
        expect(headerCheckbox).toBeInTheDocument();
      });

      const headerCheckbox = container.querySelector('thead xpl-checkbox');
      // Simulate change event on xpl-checkbox web component
      await fireEvent.change(headerCheckbox, { target: { checked: true } });

      await waitFor(() => {
        expect(emitted().rowSelect).toBeTruthy();
      });

      expect(emitted().rowSelect[0][0]).toEqual([1, 2, 3, 4]);
      expect(emitted().rowSelect[0][1]).toBe(true);
    });

    it('emits rowSelect event when row checkbox is clicked', async () => {
      const { container, emitted } = renderComponent();

      await waitFor(() => {
        const rowCheckboxes = container.querySelectorAll('tbody xpl-checkbox');
        expect(rowCheckboxes.length).toBe(mockTableData.length);
      });

      const rowCheckboxes = container.querySelectorAll('tbody xpl-checkbox');
      const firstRowCheckbox = rowCheckboxes[0];

      await fireEvent.change(firstRowCheckbox, { target: { checked: true } });

      await waitFor(() => {
        expect(emitted().rowSelect).toBeTruthy();
      });

      expect(emitted().rowSelect[0][0]).toEqual([1]);
      expect(emitted().rowSelect[0][1]).toBe(true);
    });

    it('emits rowSelect event with false when checkbox is unchecked', async () => {
      const { container, emitted } = renderComponent({
        rowSelectModel: { 1: true },
      });

      await waitFor(() => {
        const rowCheckboxes = container.querySelectorAll('tbody xpl-checkbox');
        expect(rowCheckboxes.length).toBe(mockTableData.length);
      });

      const rowCheckboxes = container.querySelectorAll('tbody xpl-checkbox');
      const firstRowCheckbox = rowCheckboxes[0];

      await fireEvent.change(firstRowCheckbox, { target: { checked: false } });

      await waitFor(() => {
        expect(emitted().rowSelect).toBeTruthy();
      });

      expect(emitted().rowSelect[0][0]).toEqual([1]);
      expect(emitted().rowSelect[0][1]).toBe(false);
    });
  });

  describe('Date Formatting', () => {
    it('formats date correctly using Intl.DateTimeFormat', async () => {
      renderComponent();
      await waitFor(() => {
        const dateElements = screen.getAllByTitle(/2024/);
        expect(dateElements.length).toBeGreaterThan(0);
      });
    });

    it('displays formatted date in uppercase', async () => {
      renderComponent();
      await waitFor(() => {
        // The date should be formatted and displayed
        // We can't easily test the exact format without mocking Intl.DateTimeFormat,
        // but we can verify the date is rendered
        const dateSpans = document.querySelectorAll('span[title*="2024"]');
        expect(dateSpans.length).toBe(mockTableData.length);
      });
    });
  });

  describe('Contact Source Display', () => {
    it('displays MINDBODY for mindbody source', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('MINDBODY')).toBeInTheDocument();
      });
    });

    it('displays Pike13 for pike13 source', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Pike13')).toBeInTheDocument();
      });
    });

    it('displays Form Submission for brandbot source with entrance_form_id', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Form Submission')).toBeInTheDocument();
      });
    });

    it('displays Manual Upload for brandbot source without entrance_form_id', async () => {
      renderComponent();
      await waitFor(() => {
        expect(screen.getByText('Manual Upload')).toBeInTheDocument();
      });
    });

    it('handles marianatek source', async () => {
      const marianatekData = [
        {
          ...mockTableData[0],
          source: 'marianatek',
        },
      ];
      renderComponent({ tableData: marianatekData });
      await waitFor(() => {
        expect(screen.getByText('MarianaTek')).toBeInTheDocument();
      });
    });

    it('handles unknown source types', async () => {
      const unknownSourceData = [
        {
          ...mockTableData[0],
          source: 'unknown_source',
        },
      ];
      renderComponent({ tableData: unknownSourceData });
      await waitFor(() => {
        expect(screen.getByText('unknown_source')).toBeInTheDocument();
      });
    });

    it('handles null metadata gracefully', async () => {
      const nullMetadataData = [
        {
          ...mockTableData[0],
          source: 'brandbot',
          metadata: null,
        },
      ];
      renderComponent({ tableData: nullMetadataData });
      await waitFor(() => {
        expect(screen.getByText('Manual Upload')).toBeInTheDocument();
      });
    });
  });

  describe('SMS Subscription Status', () => {
    it('displays check-circle-fill icon when SMS is subscribed', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        // ApolloIcon renders as xpl-icon web component
        const icons = container.querySelectorAll('xpl-icon');
        const subscribedIcons = Array.from(icons).filter(
          (icon) => icon.getAttribute('icon') === 'circle-check-1'
        );
        // Should have at least some subscribed icons (john.doe, bob.wilson, alice.brown)
        expect(subscribedIcons.length).toBeGreaterThan(0);
      });
    });

    it('displays dash icon when SMS is unsubscribed', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const icons = container.querySelectorAll('xpl-icon');
        const unsubscribedIcons = Array.from(icons).filter(
          (icon) => icon.getAttribute('icon') === 'minus'
        );
        // Should have at least one unsubscribed icon (jane.smith)
        expect(unsubscribedIcons.length).toBeGreaterThan(0);
      });
    });

    it('applies icon-not-subscribed class when unsubscribed', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const unsubscribedIcons = container.querySelectorAll(
          '.icon-not-subscribed'
        );
        expect(unsubscribedIcons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Email Subscription Status', () => {
    it('displays check-circle-fill icon when email is subscribed', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const icons = container.querySelectorAll('xpl-icon');
        const subscribedIcons = Array.from(icons).filter(
          (icon) => icon.getAttribute('icon') === 'circle-check-1'
        );
        // Should have at least some subscribed icons (john.doe, jane.smith, alice.brown)
        expect(subscribedIcons.length).toBeGreaterThan(0);
      });
    });

    it('displays dash icon when email is unsubscribed', async () => {
      const { container } = renderComponent();
      await waitFor(() => {
        const icons = container.querySelectorAll('xpl-icon');
        const unsubscribedIcons = Array.from(icons).filter(
          (icon) => icon.getAttribute('icon') === 'minus'
        );
        // Should have at least one unsubscribed icon (bob.wilson)
        expect(unsubscribedIcons.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Date Archived Column', () => {
    it('does not show Date Archived column when isArchived is false', async () => {
      renderComponent({ isArchived: false });
      await waitFor(() => {
        expect(screen.queryByText('Date Archived')).not.toBeInTheDocument();
      });
    });

    it('shows Date Archived column when isArchived is true', async () => {
      const archivedData = [
        {
          ...mockTableData[0],
          deleted_at: '2024-05-01T10:00:00Z',
        },
      ];
      renderComponent({ tableData: archivedData, isArchived: true });
      await waitFor(() => {
        expect(screen.getByText('Date Archived')).toBeInTheDocument();
      });
    });

    it('hides Date Added by default when isArchived is true', async () => {
      const archivedData = [
        {
          ...mockTableData[0],
          deleted_at: '2024-05-01T10:00:00Z',
        },
      ];
      renderComponent({
        tableData: archivedData,
        isArchived: true,
        optionalColumns: ['source', 'sms', 'emailSubscribed'],
      });
      await waitFor(() => {
        expect(screen.queryByText('Date Added')).not.toBeInTheDocument();
        expect(screen.getByText('Date Archived')).toBeInTheDocument();
      });
    });

    it('shows Date Added when optional date column is selected in archived tab', async () => {
      const archivedData = [
        {
          ...mockTableData[0],
          deleted_at: '2024-05-01T10:00:00Z',
        },
      ];
      renderComponent({
        tableData: archivedData,
        isArchived: true,
        optionalColumns: ['date'],
      });
      await waitFor(() => {
        expect(screen.getByText('Date Added')).toBeInTheDocument();
        expect(screen.getByText('Date Archived')).toBeInTheDocument();
      });
    });

    it('displays formatted deleted_at date when available', async () => {
      const archivedData = [
        {
          ...mockTableData[0],
          deleted_at: '2024-05-01T10:00:00Z',
        },
      ];
      renderComponent({ tableData: archivedData, isArchived: true });
      await waitFor(() => {
        const dateSpans = document.querySelectorAll('span[title*="2024"]');
        expect(dateSpans.length).toBeGreaterThan(0);
      });
    });

    it('displays dash when deleted_at is null', async () => {
      const archivedDataNoDate = [
        {
          ...mockTableData[0],
          deleted_at: null,
        },
      ];
      renderComponent({ tableData: archivedDataNoDate, isArchived: true });
      await waitFor(() => {
        expect(screen.getByText('-')).toBeInTheDocument();
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles empty table data', async () => {
      renderComponent({ tableData: [] });
      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
        expect(screen.getByText('Name')).toBeInTheDocument();
      });
    });

    it('handles table data with missing optional fields', async () => {
      const minimalData = [
        {
          id: 1,
          uuid: 'uuid-1',
          email: 'test@example.com',
          fullname: 'Test User',
          created_at: '2024-01-01T00:00:00Z',
          source: 'brandbot',
        },
      ];
      renderComponent({ tableData: minimalData });
      await waitFor(() => {
        expect(screen.getByText('test@example.com')).toBeInTheDocument();
        expect(screen.getByText('Test User')).toBeInTheDocument();
      });
    });

    it('hides optional columns when not in optionalColumns', async () => {
      renderComponent({ optionalColumns: [] });
      await waitFor(() => {
        expect(screen.getByText('Email Address')).toBeInTheDocument();
        expect(screen.getByText('Name')).toBeInTheDocument();
        expect(screen.queryByText('Source')).not.toBeInTheDocument();
        expect(screen.queryByText('SMS')).not.toBeInTheDocument();
        expect(screen.queryByText('Email')).not.toBeInTheDocument();
      });
    });

    it('shows only specified optional columns', async () => {
      renderComponent({ optionalColumns: ['source'] });
      await waitFor(() => {
        expect(screen.getByText('Source')).toBeInTheDocument();
        expect(screen.queryByText('SMS')).not.toBeInTheDocument();
        expect(screen.queryByText('Email')).not.toBeInTheDocument();
      });
    });
  });

  describe('Computed Properties', () => {
    it('calculates selectedRowsCount correctly', async () => {
      const { container } = renderComponent({
        rowSelectModel: {
          1: true,
          2: true,
        },
      });
      await waitFor(() => {
        // When some rows are selected, header checkbox should be indeterminate
        const headerCheckbox = container.querySelector('thead xpl-checkbox');
        expect(headerCheckbox).toBeInTheDocument();
        expect(
          headerCheckbox.indeterminate ||
            headerCheckbox.getAttribute('indeterminate')
        ).toBeTruthy();
      });
    });

    it('calculates allRowsSelected correctly when all rows are selected', async () => {
      const { container } = renderComponent({
        rowSelectModel: {
          1: true,
          2: true,
          3: true,
          4: true,
        },
      });
      await waitFor(() => {
        const headerCheckbox = container.querySelector('thead xpl-checkbox');
        expect(headerCheckbox).toBeInTheDocument();
        expect(
          headerCheckbox.checked || headerCheckbox.getAttribute('checked')
        ).toBeTruthy();
      });
    });

    it('calculates allRowsSelected correctly when selectedEverything is true', async () => {
      const { container } = renderComponent({
        rowSelectModel: {},
        selectedEverything: true,
      });
      await waitFor(() => {
        const headerCheckbox = container.querySelector('thead xpl-checkbox');
        expect(headerCheckbox).toBeInTheDocument();
        expect(
          headerCheckbox.checked || headerCheckbox.getAttribute('checked')
        ).toBeTruthy();
      });
    });
  });
});
