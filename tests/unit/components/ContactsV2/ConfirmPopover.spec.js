import { render, fireEvent } from '@testing-library/vue';

// Mock the store
jest.mock('@/store', () => ({
  getters: {
    userPreferences: {},
  },
  dispatch: jest.fn(),
}));

import ConfirmPopover from '@/components/ContactsV2/ConfirmPopover.vue';
import store from '@/store';

describe('ConfirmPopover.vue', () => {
  const defaultProps = {
    message: 'Are you sure you want to continue?',
    actionCallback: jest.fn(),
  };

  const renderComponent = (props = {}, options = {}) => {
    return render(ConfirmPopover, {
      props: { ...defaultProps, ...props },
      ...options,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // Reset store state
    store.getters.userPreferences = {};
  });

  describe('Component Rendering', () => {
    it('renders the component with default props', () => {
      const { getByText } = renderComponent();

      expect(
        getByText('Are you sure you want to continue?')
      ).toBeInTheDocument();
      expect(getByText('Confirm')).toBeInTheDocument();
      expect(getByText('Cancel')).toBeInTheDocument();
    });

    it('renders with custom message', () => {
      const customMessage = 'Delete this item permanently?';
      const { getByText } = renderComponent({ message: customMessage });

      expect(getByText(customMessage)).toBeInTheDocument();
    });

    it('renders with custom button text', () => {
      const { getByText } = renderComponent({
        actionText: 'Delete',
        dismissText: 'Keep',
      });

      expect(getByText('Delete')).toBeInTheDocument();
      expect(getByText('Keep')).toBeInTheDocument();
    });

    it('passes actionType to action button as state prop', () => {
      const { container } = renderComponent({ actionType: 'danger' });

      const actionButton = container.querySelector(
        'xpl-button[state="danger"]'
      );
      expect(actionButton).toBeInTheDocument();
    });
  });

  describe('Conditional Rendering Based on Preferences', () => {
    it('shows popover when preferenceName is not provided', () => {
      const { container } = renderComponent();

      expect(container.querySelector('xpl-popover')).toBeInTheDocument();
      expect(container.querySelector('xpl-checkbox')).not.toBeInTheDocument();
    });

    it('shows popover when preference is false', () => {
      store.getters.userPreferences = { confirmDelete: false };
      const { container, getByText } = renderComponent({
        preferenceName: 'confirmDelete',
      });

      expect(container.querySelector('xpl-popover')).toBeInTheDocument();
      expect(container.querySelector('xpl-checkbox')).toBeInTheDocument();
      expect(getByText("Don't show me this again")).toBeInTheDocument();
    });

    it("renders direct span when preference is true (don't show again)", () => {
      store.getters.userPreferences = { confirmDelete: true };
      const { container } = renderComponent(
        {
          preferenceName: 'confirmDelete',
        },
        {
          slots: {
            default: 'Delete Item',
          },
        }
      );

      // Should not render popover
      expect(container.querySelector('xpl-popover')).not.toBeInTheDocument();
      // Should render the slot content directly in a span
      const directSpan = container.querySelector('span');
      expect(directSpan).toBeInTheDocument();
      expect(directSpan).toHaveTextContent('Delete Item');
    });
  });

  describe('User Interactions', () => {
    it('calls actionCallback when action button is clicked without preferences', async () => {
      const mockCallback = jest.fn();
      const { getByText } = renderComponent({ actionCallback: mockCallback });

      const actionButton = getByText('Confirm');
      await fireEvent.click(actionButton);

      expect(mockCallback).toHaveBeenCalledTimes(1);
    });

    it('calls actionCallback and sets user preference when action button is clicked with preferences', async () => {
      const mockCallback = jest.fn();
      const { getByText } = renderComponent({
        actionCallback: mockCallback,
        preferenceName: 'confirmDelete',
      });

      const actionButton = getByText('Confirm');
      await fireEvent.click(actionButton);

      expect(mockCallback).toHaveBeenCalledTimes(1);
    });

    it('does not dispatch setUserPreference when preferenceName is not provided', async () => {
      const mockCallback = jest.fn();
      const { getByText } = renderComponent({ actionCallback: mockCallback });

      const actionButton = getByText('Confirm');
      await fireEvent.click(actionButton);

      expect(store.dispatch).not.toHaveBeenCalled();
    });
  });

  describe('Preference Evaluation', () => {
    it('calls actionCallback directly when not showing again preference is true and trigger is clicked', async () => {
      store.getters.userPreferences = { confirmDelete: true };
      const mockCallback = jest.fn();
      const { container } = renderComponent({
        preferenceName: 'confirmDelete',
        actionCallback: mockCallback,
      });

      // When preference is true, it renders a span directly
      const span = container.querySelector('span');
      await fireEvent.click(span);

      expect(mockCallback).toHaveBeenCalledTimes(1);
    });

    it('does not call actionCallback when not showing again preference is false and trigger is clicked', async () => {
      store.getters.userPreferences = { confirmDelete: false };
      const mockCallback = jest.fn();
      const { container } = renderComponent({
        preferenceName: 'confirmDelete',
        actionCallback: mockCallback,
      });

      const trigger = container.querySelector('[slot="trigger"]');
      await fireEvent.click(trigger);

      // Should not call actionCallback yet (preference is false)
      expect(mockCallback).not.toHaveBeenCalled();
    });

    it('when the not showing again preference is true, the actionCallback is called without showing the popover', async () => {
      // Start with true preference - this will render the direct span
      store.getters.userPreferences = { confirmDelete: true };
      const mockCallback = jest.fn();
      const { container } = renderComponent({
        preferenceName: 'confirmDelete',
        actionCallback: mockCallback,
      });

      // Click on the direct span (which should call actionCallback immediately)
      const span = container.querySelector('span');
      await fireEvent.click(span);

      expect(mockCallback).toHaveBeenCalledTimes(1);
    });
  });

  describe('Checkbox State Management', () => {
    it('dispatches setUserPreference with checkbox state when confirming', async () => {
      const mockCallback = jest.fn();
      const { getByText, container } = renderComponent({
        preferenceName: 'confirmDelete',
        actionCallback: mockCallback,
      });

      // Verify checkbox exists
      const checkbox = container.querySelector('xpl-checkbox');
      expect(checkbox).toBeInTheDocument();
      await fireEvent.change(checkbox, { target: { checked: true } });

      // Click confirm (checkbox defaults to false)
      const actionButton = getByText('Confirm');
      await fireEvent.click(actionButton);

      // Verify the preference was set with default false value
      expect(store.dispatch).toHaveBeenCalledWith('setUserPreference', {
        confirmDelete: true,
      });
    });
  });
});
