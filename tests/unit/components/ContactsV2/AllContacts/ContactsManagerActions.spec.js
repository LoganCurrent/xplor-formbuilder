import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import ContactsManagerActions from '@/components/ContactsV2/AllContacts/ContactsManagerActions.vue';

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useRoute: () => ({ path: '', query: {} }),
}));

jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    getters: {},
  },
}));

if (!customElements.get('xpl-dropdown-option')) {
  customElements.define(
    'xpl-dropdown-option',
    class extends HTMLElement {
      connectedCallback() {
        const slot = document.createElement('slot');
        this.appendChild(slot);
        this.dropdown = { closeOnSelect: false };
      }
    }
  );
}

describe('ContactsManagerActions.vue', () => {
  const renderComponent = (props = {}) => {
    return render(ContactsManagerActions, {
      props: {
        contactsFilter: null,
        ...props,
      },
    });
  };

  it('renders filter controls and column visibility', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Added in Last 30 Days')).toBeInTheDocument();
      expect(screen.getByText('Subscription Status')).toBeInTheDocument();
      expect(screen.getByText('Column Visibility')).toBeInTheDocument();
    });
  });

  it('emits update:contactsFilter with last_30 when Added in Last 30 Days is clicked', async () => {
    const { emitted } = renderComponent();

    await fireEvent.click(screen.getByText('Added in Last 30 Days'));

    expect(emitted()['update:contactsFilter']).toEqual([['last_30']]);
  });

  it('emits update:contactsFilter when a subscription filter option is selected', async () => {
    const { container, emitted } = renderComponent();

    await fireEvent.click(screen.getByText('Subscription Status'));

    await waitFor(() => {
      const dropdownOptions = container.querySelectorAll(
        '.apollo-dropdown-option'
      );
      expect(dropdownOptions.length).toBeGreaterThan(0);
    });

    const subscribedOption = screen.getByText('Email Subscribed Only');
    await fireEvent.click(subscribedOption.closest('xpl-dropdown-option'));

    expect(emitted()['update:contactsFilter']).toEqual([['subscribed']]);
  });

  it('shows Clear Filter when a filter is active', async () => {
    renderComponent({ contactsFilter: 'subscribed' });

    await waitFor(() => {
      expect(screen.getByText('Clear Filter')).toBeInTheDocument();
    });
  });

  it('does not show Clear Filter for archived tab state', () => {
    renderComponent({ contactsFilter: 'archived' });

    expect(screen.getByText('Clear Filter')).not.toBeVisible();
  });

  describe('Column visibility popover', () => {
    it('shows default column labels', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        const defaultColumnLabels = ['Email', 'Name', 'Date Added'];

        defaultColumnLabels.forEach((label) => {
          const labelElement = screen.getByLabelText(label);
          expect(labelElement).toBeInTheDocument();
        });

        const defaultColumnList = container.querySelector(
          '.default-column-list'
        );
        expect(defaultColumnList).toBeInTheDocument();
        defaultColumnLabels.forEach((label) => {
          const labelElement = screen.getByLabelText(label);
          expect(defaultColumnList.contains(labelElement.closest('li'))).toBe(
            true
          );
        });
      });
    });

    it('shows optional column labels', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        const optionalColumnLabels = [
          'Source',
          'Email Subscribed',
          'SMS Subscribed',
        ];

        optionalColumnLabels.forEach((label) => {
          const labelElement = screen.getByLabelText(label);
          expect(labelElement).toBeInTheDocument();
        });

        const optionalColumnList = container.querySelector(
          '.optional-column-list'
        );
        expect(optionalColumnList).toBeInTheDocument();
        optionalColumnLabels.forEach((label) => {
          const labelElement = screen.getByLabelText(label);
          expect(optionalColumnList.contains(labelElement.closest('li'))).toBe(
            true
          );
        });
      });
    });

    it('shows Date Archived as default and Date Added as optional for archived tab', async () => {
      renderComponent({ contactsFilter: 'archived' });

      await waitFor(() => {
        expect(screen.getByLabelText('Date Archived')).toBeInTheDocument();
        expect(screen.getByLabelText('Date Added')).toBeInTheDocument();
        expect(
          screen.queryByLabelText('Date Archived', {
            selector: 'input:not([disabled])',
          })
        ).not.toBeInTheDocument();
      });
    });

    it('shows section dividers for column groups', async () => {
      const { container } = renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Default Columns')).toBeInTheDocument();
        expect(screen.getByText('Optional Columns')).toBeInTheDocument();

        const dividers = container.querySelectorAll('xpl-divider');
        expect(dividers.length).toBeGreaterThanOrEqual(2);
      });
    });
  });
});
