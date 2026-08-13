import { render, screen, fireEvent } from '@testing-library/vue';
import ContactsSidebar from '@/components/ContactsV2/ContactsSidebar.vue';

const mockRoute = {
  path: '/contacts/lists',
  query: {},
};

jest.mock('@/utils/vue3-upgrade', () => ({
  useRoute: () => mockRoute,
}));

jest.mock('@/components/lib/ApolloAccordion.vue', () => ({
  name: 'ApolloAccordion',
  props: ['header', 'initialExpanded', 'borderType', 'size'],
  template: `
    <div data-testid="apollo-accordion">
      <div data-testid="accordion-header">{{ header }}</div>
      <div data-testid="accordion-content">
        <slot name="content" />
      </div>
    </div>
  `,
}));

jest.mock('@/components/ContactsV2/HQBadge.vue', () => ({
  name: 'HQBadge',
  props: ['data'],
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

function renderComponent(props = {}) {
  const defaultProps = {
    listGroups: [
      { id: 1, name: 'Group 1', metadata: {}, synced_child_accounts: 3 },
      { id: 2, name: 'Group 2', metadata: {}, synced_child_accounts: 0 },
      { id: 3, name: 'Group 3', metadata: {} },
    ],
    showDeleteButtons: true,
    showAddButton: true,
    ...props,
  };

  return render(ContactsSidebar, {
    props: defaultProps,
  });
}

describe('ContactsSidebar.vue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset route mock
    mockRoute.path = '/contacts/lists';
    mockRoute.query = {};
  });

  describe('Navigation', () => {
    it('emits select-all-contacts event when "All Contacts" link is clicked', async () => {
      const { emitted } = renderComponent();
      const allContactsLink = screen.getByText('All Contacts');
      expect(allContactsLink).toBeInTheDocument();

      await fireEvent.click(allContactsLink);
      expect(emitted()['select-all-contacts']).toBeTruthy();
    });

    it('renders "All Segments" link that emits select-group event', async () => {
      const { emitted } = renderComponent();
      const allSegmentsLink = screen.getByText('All Segments');
      expect(allSegmentsLink).toBeInTheDocument();

      await fireEvent.click(allSegmentsLink);
      expect(emitted()['select-group']).toBeTruthy();
      expect(emitted()['select-group'][0]).toEqual([null]);
    });

    it('highlights "All Contacts" when on contacts page', async () => {
      mockRoute.path = '/contacts/';
      renderComponent();

      const allContactsLink = screen.getByText('All Contacts');
      expect(allContactsLink.closest('.group')).toHaveClass('active');
    });

    it('highlights "All Segments" when on lists page without group filter', async () => {
      mockRoute.path = '/contacts/lists';
      mockRoute.query = {};
      renderComponent();

      const allSegmentsLink = screen.getByText('All Segments');
      expect(allSegmentsLink.closest('.group')).toHaveClass('active');
    });
  });

  describe('Add Segment Group Button', () => {
    it('shows add button when showAddButton is true', () => {
      renderComponent({ showAddButton: true });

      expect(screen.getByTestId('add-segment-button')).toBeInTheDocument();
      expect(screen.getByText('Add Segment Group')).toBeInTheDocument();
    });

    it('hides add button when showAddButton is false', () => {
      renderComponent({ showAddButton: false });

      expect(
        screen.queryByTestId('add-segment-button')
      ).not.toBeInTheDocument();
      expect(screen.queryByText('Add Segment Group')).not.toBeInTheDocument();
    });

    it('emits add-segment-group event when add button is clicked', async () => {
      const { emitted } = renderComponent({ showAddButton: true });
      const addButton = screen.getByTestId('add-segment-button');

      await fireEvent.click(addButton);

      expect(emitted()['add-segment-group']).toBeTruthy();
    });
  });

  describe('Synced segment group badge', () => {
    it('renders SYNCED badge only for synced segment groups', () => {
      renderComponent();

      const syncedBadges = screen.getAllByTestId(
        'hq-synced-segment-group-badge'
      );
      expect(syncedBadges).toHaveLength(1);
      expect(syncedBadges[0]).toHaveTextContent('SYNCED');
    });
  });
});
