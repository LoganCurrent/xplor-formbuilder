import { render, waitFor, screen } from '@testing-library/vue';
import ConditionBuilder from '@/components/ContactsV2/ConditionBuilder.vue';
import {
  getCategorizedConditions,
  updateSegmentConditions,
  validateRules,
} from '@/api/uia-segments.api';
import SegmentActions from '@/components/ContactsV2/SegmentActions.enum';

// stub the condition card component
jest.mock('@/components/ContactsV2/ConditionCard.vue', () => {
  const { h } = require('vue');
  return {
    __esModule: true,
    default: {
      name: 'ConditionCard',
      props: ['conditions', 'categories', 'value'],
      render() {
        return h('div', { 'data-testid': 'condition-card' }, [
          h(
            'button',
            {
              onClick: () => this.$emit('onDelete'),
            },
            'Delete'
          ),
        ]);
      },
    },
  };
});

// Mock the API
jest.mock('@/api/uia-segments.api', () => ({
  getCategorizedConditions: jest.fn(),
  updateSegmentConditions: jest.fn(),
  validateRules: jest.fn(),
}));

// Mock useToast composable
const mockAddToast = jest.fn();

// Mock Vue Router
const mockPush = jest.fn();
const mockRoute = {
  params: { uuid: 'test-uuid-123' },
  query: {},
  path: '/contacts/segments/test-uuid-123',
};

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useRoute: () => mockRoute,
}));

describe('ConditionBuilder.vue', () => {
  let mockGetCategorizedConditions;

  const mockConditions = {
    'condition-1': {
      name: 'Email Equals',
      category_id: 'email',
      category: 'Communication',
    },
    'condition-2': {
      name: 'Age Greater Than',
      category_id: 'demographics',
      category: 'User',
    },
  };

  const mockCategories = {
    email: { category: 'Email', category_info: 'Email related conditions' },
    demographics: {
      category: 'Demographics',
      category_info: 'Demographic conditions',
    },
  };

  const defaultProps = {
    segment: {
      id: 1,
      uuid: 'test-uuid-123',
      name: 'Test Segment',
      rule: [],
    },
  };

  const renderComponent = (props = {}) => {
    // Create a wrapper component that provides the toast service
    const TestWrapper = {
      template:
        '<ConditionBuilder v-bind="$attrs" @refreshSegment="$emit(\'refreshSegment\')" @update:actions="$emit(\'update:actions\', $event)" />',
      components: { ConditionBuilder },
      provide() {
        return {
          toastService: { addToast: mockAddToast },
        };
      },
    };

    return render(TestWrapper, {
      props: { ...defaultProps, ...props },
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockPush.mockClear();
    mockAddToast.mockClear();
    mockGetCategorizedConditions = getCategorizedConditions;
    mockGetCategorizedConditions.mockResolvedValue({
      conditions: mockConditions,
      categories: mockCategories,
    });
    updateSegmentConditions.mockResolvedValue({ success: true });

    // Mock validateRules to return true for valid conditions, false for invalid ones
    validateRules.mockImplementation((rules) => {
      // Return true if there are rules with non-null conditions
      return rules && rules.some((rule) => rule.condition !== null);
    });

    // Reset route state
    mockRoute.params = { uuid: 'test-uuid-123' };
    mockRoute.query = {};
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Initial Rendering', () => {
    it('renders the condition builder container', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });

      const container = screen.getByTestId('condition-builder');
      expect(container).toHaveClass('condition-builder-container');

      await waitFor(() => {
        expect(mockGetCategorizedConditions).toHaveBeenCalledTimes(1);
      });
      expect(screen.getByTestId('condition-card')).toBeInTheDocument();
      // The add-condition-button should NOT be present when there's only a draft condition with condition: null
      expect(
        screen.queryByTestId('add-condition-button')
      ).not.toBeInTheDocument();
    });

    it('shows add-condition-button when last condition is not null', async () => {
      const segmentWithCompleteRule = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        rule: [
          {
            condition: {
              vendor_condition_template_uuid: 'condition-1',
              vendor_condition_template_version_uuid: 'version-1',
            },
          },
        ],
      };

      renderComponent({ segment: segmentWithCompleteRule });

      await waitFor(() => {
        expect(mockGetCategorizedConditions).toHaveBeenCalledTimes(1);
      });

      // When there's a complete condition (not null), the add-condition-button should be visible
      await waitFor(() => {
        expect(screen.getByTestId('condition-card')).toBeInTheDocument();
        expect(screen.getByTestId('add-condition-button')).toBeInTheDocument();
      });
    });

    it('renders with existing segment rules', async () => {
      const segmentWithRules = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        rule: [
          {
            condition: {
              vendor_condition_template_uuid: 'condition-1',
              vendor_condition_template_version_uuid: 'version-1',
            },
          },
          {
            condition: {
              vendor_condition_template_uuid: 'condition-2',
              vendor_condition_template_version_uuid: 'version-2',
            },
          },
        ],
      };

      renderComponent({ segment: segmentWithRules });

      await waitFor(() => {
        expect(mockGetCategorizedConditions).toHaveBeenCalledTimes(1);
      });

      // Wait for loading to complete and condition cards to render
      await waitFor(() => {
        const conditionCards = screen.getAllByTestId('condition-card');
        expect(conditionCards).toHaveLength(2);
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles segment without rule property', async () => {
      const segmentWithoutRules = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
      };

      renderComponent({ segment: segmentWithoutRules });

      await waitFor(() => {
        expect(mockGetCategorizedConditions).toHaveBeenCalledTimes(1);
      });

      // Component should render the container and create a default draft rule
      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
        expect(screen.getByTestId('condition-card')).toBeInTheDocument();
      });
    });
  });

  describe('Action State Updates', () => {
    it('emits update:actions event on mount with initial state', async () => {
      const { emitted } = renderComponent();

      await waitFor(() => {
        expect(mockGetCategorizedConditions).toHaveBeenCalledTimes(1);
      });

      await waitFor(() => {
        expect(emitted()).toHaveProperty('update:actions');
        const updateActionsEvents = emitted()['update:actions'];
        expect(updateActionsEvents).toHaveLength(1);
        expect(updateActionsEvents[0][0]).toMatchObject({
          type: SegmentActions.CONDITION_BUILDER,
          isDisabled: expect.any(Boolean),
          saveCallback: expect.any(Function),
        });
      });
    });

    it('emits update:actions with disabled state when no valid conditions', async () => {
      validateRules.mockReturnValue(false);

      const { emitted } = renderComponent();

      await waitFor(() => {
        expect(mockGetCategorizedConditions).toHaveBeenCalledTimes(1);
      });

      await waitFor(() => {
        const updateActionsEvents = emitted()['update:actions'];
        expect(updateActionsEvents[0][0].isDisabled).toBe(true);
      });
    });

    it('emits update:actions with enabled state when valid conditions exist', async () => {
      const segmentWithRules = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        rule: [
          {
            condition: {
              vendor_condition_template_uuid: 'condition-1',
              vendor_condition_template_version_uuid: 'version-1',
            },
          },
        ],
      };

      validateRules.mockReturnValue(true);

      const { emitted } = renderComponent({ segment: segmentWithRules });

      await waitFor(() => {
        expect(mockGetCategorizedConditions).toHaveBeenCalledTimes(1);
      });

      await waitFor(() => {
        const updateActionsEvents = emitted()['update:actions'];
        expect(updateActionsEvents[0][0].isDisabled).toBe(false);
      });
    });

    it('emits update:actions cleanup on unmount', async () => {
      const { emitted, unmount } = renderComponent();

      await waitFor(() => {
        expect(mockGetCategorizedConditions).toHaveBeenCalledTimes(1);
      });

      unmount();

      await waitFor(() => {
        const updateActionsEvents = emitted()['update:actions'];
        const lastEvent =
          updateActionsEvents[updateActionsEvents.length - 1][0];
        expect(lastEvent).toMatchObject({
          type: SegmentActions.CONDITION_BUILDER,
          isDisabled: true,
          isLoading: false,
          saveCallback: expect.any(Function),
        });
      });
    });
  });
});
