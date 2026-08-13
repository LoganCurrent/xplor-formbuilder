import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import SelectAllContacts from '@/components/ContactsV2/AllContacts/SelectAllContacts.vue';

describe('SelectAllContacts.vue', () => {
  const defaultProps = {
    selectedOnPage: 5,
    totalContacts: 100,
    selectedEverything: false,
  };

  const renderComponent = (props = {}) => {
    return render(SelectAllContacts, {
      props: { ...defaultProps, ...props },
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

    it('renders "all on page selected" message when selectedEverything is false', () => {
      renderComponent();
      expect(
        screen.getByText(/All.*contacts on this page are selected/)
      ).toBeInTheDocument();
      expect(screen.getByText(/Select all/)).toBeInTheDocument();
    });

    it('renders "all selected" message when selectedEverything is true', () => {
      renderComponent({ selectedEverything: true });
      expect(
        screen.getByText(/All.*contacts are selected/)
      ).toBeInTheDocument();
    });

    it('displays correct selectedOnPage number when selectedEverything is false', () => {
      renderComponent({ selectedOnPage: 10 });
      // The number appears in the "All X contacts on this page are selected" message
      const text = screen.getByText(/All.*contacts on this page are selected/);
      expect(text.textContent).toContain('10');
    });

    it('displays correct totalContacts number', () => {
      renderComponent({ totalContacts: 250 });
      expect(screen.getByText('250')).toBeInTheDocument();
    });

    it('displays correct totalContacts number when selectedEverything is true', () => {
      renderComponent({ selectedEverything: true, totalContacts: 500 });
      expect(screen.getByText('500')).toBeInTheDocument();
    });
  });

  describe('Select All State (selectedEverything = false)', () => {
    it('shows "Select all" link when selectedEverything is false', () => {
      renderComponent();
      expect(screen.getByText(/Select all/)).toBeInTheDocument();
    });

    it('does not show icon when selectedEverything is false', () => {
      const { container } = renderComponent();
      const iconWrapper = container.querySelector('.icon-wrapper');
      expect(iconWrapper).not.toBeInTheDocument();
    });
  });

  describe('All Selected State (selectedEverything = true)', () => {
    it('shows icon when selectedEverything is true', () => {
      const { container } = renderComponent({ selectedEverything: true });
      const iconWrapper = container.querySelector('.icon-wrapper');
      expect(iconWrapper).toBeInTheDocument();
    });

    it('shows "Unselect all" link when selectedEverything is true', () => {
      renderComponent({ selectedEverything: true });
      expect(screen.getByText(/Unselect all/)).toBeInTheDocument();
    });

    it('does not show "Select all" link when selectedEverything is true', () => {
      renderComponent({ selectedEverything: true });
      expect(screen.queryByText(/Select all/)).not.toBeInTheDocument();
    });
  });

  describe('Event Emissions', () => {
    it('emits update:selectedEverything with true when "Select all" is clicked', async () => {
      const { emitted } = renderComponent();
      const selectAllLink = screen.getByText(/Select all/);

      await fireEvent.click(selectAllLink);

      await waitFor(() => {
        expect(emitted()['update:selectedEverything']).toBeTruthy();
      });

      expect(emitted()['update:selectedEverything'][0]).toEqual([true]);
    });

    it('emits update:selectedEverything with false when "Unselect all" is clicked', async () => {
      const { emitted } = renderComponent({ selectedEverything: true });
      const unselectAllLink = screen.getByText(/Unselect all/);

      await fireEvent.click(unselectAllLink);

      await waitFor(() => {
        expect(emitted()['update:selectedEverything']).toBeTruthy();
      });

      expect(emitted()['update:selectedEverything'][0]).toEqual([false]);
    });
  });
});
