import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/vue';
import * as api from '@/api';
import {
  fetchUiaSegment,
  getCategorizedConditions,
  updateSegmentConditions,
  validateRules,
  refreshSmartRule,
} from '@/api/uia-segments.api';
import Segment from '@/components/ContactsV2/Segment.vue';
import SegmentOverview from '@/components/ContactsV2/SegmentOverview.vue';
import ConditionBuilder from '@/components/ContactsV2/ConditionBuilder.vue';
import SegmentHqSyncManager from '@/components/ContactsV2/SegmentHqSyncManager.vue';
import SegmentActions from '@/components/ContactsV2/SegmentActions.enum';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

// Mock ConditionBuilderXhb component
jest.mock('@/components/ContactsV2/ConditionBuilderXhb.vue', () => {
  const { h, onMounted, watch } = require('vue');
  return {
    name: 'ConditionBuilderXhb',
    props: ['segment'],
    emits: ['update:actions', 'refreshSegment'],
    setup(props, { emit }) {
      const emitActions = () => {
        const hasRules =
          Array.isArray(props.segment?.rule) &&
          props.segment.rule.some((rule) => rule?.condition);

        emit('update:actions', {
          type: 'CONDITION_BUILDER',
          isDisabled: !hasRules,
          isLoading: false,
          saveCallback: () => {
            emit('refreshSegment', { waitForBackfill: true });
          },
        });
      };

      onMounted(emitActions);
      watch(() => props.segment, emitActions, { deep: true });
      return {};
    },
    render() {
      return h('div', { 'data-testid': 'condition-builder-xhb' }, [
        h('div', { 'data-testid': 'add-condition-button' }, 'Add Condition'),
      ]);
    },
  };
});

// Mock API
jest.mock('@/api', () => ({
  deleteContactList: jest.fn(),
}));

jest.mock('@/api/uia-segments.api', () => {
  const actual = jest.requireActual('@/api/uia-segments.api');
  return {
    ...actual,
    fetchUiaSegment: jest.fn(),
    getCategorizedConditions: jest.fn(),
    updateSegmentConditions: jest.fn(),
    validateRules: jest.fn(),
    refreshSmartRule: jest.fn(),
    getConditionTemplate: jest.fn().mockResolvedValue({
      condition_template: {
        uuid: 'condition-1',
      },
      condition_template_version: {
        uuid: 'version-1',
        steps: [],
      },
    }),
  };
});

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

// Mock useToast composable
const mockAddToast = jest.fn();
const mockToasts = { value: [] };

jest.mock('@/utils/useToast', () => ({
  useToast: () => ({
    toasts: mockToasts,
    addToast: mockAddToast,
  }),
}));

// Mock ConditionBuilderLegacy component to stub legacy builder
// Real component uses v-model → modelValue (Vue 3); legacy `value` is fallback only
jest.mock('@/components/ContactsV2/ConditionBuilderLegacy.vue', () => {
  const { h } = require('vue');
  return {
    name: 'ConditionBuilderLegacy',
    props: ['segment', 'value', 'modelValue'],
    render() {
      const open = this.modelValue ?? this.value;
      return open
        ? h('div', { 'data-testid': 'legacy-conditions-sidebar' })
        : null;
    },
  };
});

// Mock RuleEnglishHybrid to avoid store access issues in tests
jest.mock(
  '@/components/Contacts/ContactLists/Conditions/RuleEnglishHybrid.vue',
  () => {
    const { h } = require('vue');
    return {
      name: 'RuleEnglishHybrid',
      props: ['rule'],
      render() {
        return h('div', { 'data-testid': 'rule-english' }, 'Rules');
      },
    };
  }
);

// Mock Vue Router
const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockRoute = {
  params: { uuid: 'test-uuid-123' },
  query: {},
  path: '/contacts/segments/test-uuid-123',
};

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
  useRoute: () => mockRoute,
}));

// Mock module loading for better control in tests
jest.mock('vue-router', () => ({
  ...jest.requireActual('vue-router'),
}));

describe('Segment.vue', () => {
  let mocksOpts;
  const mockSegmentData = {
    id: 1,
    uuid: 'test-uuid-123',
    name: 'Test Segment',
    description: 'Test segment description',
    subscribed: 100,
    all: 150,
  };

  function renderComponent() {
    return render(Segment, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        components: {
          // Register the components globally to ensure they're available
          // this is needed for the <component :is="..."> dynamic component
          'segment-overview': SegmentOverview,
          'condition-builder': ConditionBuilder,
          'segment-hq-sync-manager': SegmentHqSyncManager,
          'router-link': {
            name: 'RouterLink',
            props: ['to'],
            template: '<a><slot /></a>',
          },
        },
        provide: {
          toastService: {
            addToast: mockAddToast,
          },
        },
      },
    });
  }
  /** ConditionCard requires non-empty objects (prop validators); mirrors API shape from getCategorizedConditions */
  const mockCategorizedConditionsResponse = {
    conditions: {
      'template-uuid-1': {
        name: 'Test Condition',
        category_id: 'cat-1',
        category: 'Test Category',
        template_uuid: 'template-uuid-1',
        version_uuid: 'version-uuid-1',
      },
    },
    categories: {
      'cat-1': {
        category: 'Test Category',
        category_info: 'Test category description',
      },
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockPush.mockClear();
    mockReplace.mockClear();
    mockAddToast.mockClear();
    mocksOpts = createDefaultMocks({
      featureFlags: {
        enableHorizontalConditionBuilder: true,
        useXhbSegmentBuilder: false,
      },
      // SegmentHeader groupName uses store.state.segmentGroups.find — must be an array
      state: {
        segmentGroups: [],
      },
      getters: {
        isUIAVendor: false,
        userPreferences: {
          isExperienceIndicatorDismissed: false,
        },
      },
    });
    mockStore = mocksOpts.mocks.$store;
    fetchUiaSegment.mockResolvedValue(mockSegmentData);
    api.deleteContactList.mockResolvedValue({ success: true });
    getCategorizedConditions.mockResolvedValue(
      mockCategorizedConditionsResponse
    );
    updateSegmentConditions.mockResolvedValue({ success: true });
    validateRules.mockReturnValue(false); // Initially invalid rules to test disabled state
    refreshSmartRule.mockResolvedValue({ success: true });

    // Reset toast state
    mockToasts.value = [];

    // Reset route state
    mockRoute.params = { uuid: 'test-uuid-123' };
    mockRoute.query = {};
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    jest.clearAllTimers();
  });

  describe('Component Rendering', () => {
    it('renders the component structure correctly', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
        expect(screen.getByTestId('segment-name')).toHaveTextContent(
          'Test Segment'
        );
      });

      // Wait for the dynamic component to load
      await waitFor(
        () => {
          expect(screen.getByTestId('segment-overview')).toBeInTheDocument();
        },
        { timeout: 3000 }
      );
    });

    it('renders segment header with segment data when segment is loaded', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
        expect(screen.getByTestId('segment-name')).toHaveTextContent(
          'Test Segment'
        );
        expect(
          screen.getByText('Test segment description')
        ).toBeInTheDocument();
      });
    });

    it('does not render components when segment is null', async () => {
      fetchUiaSegment.mockResolvedValue({ segment: null });
      renderComponent();

      await waitFor(() => {
        expect(screen.queryByTestId('segment-name')).not.toBeInTheDocument();
        expect(
          screen.queryByTestId('segment-overview')
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('API Calls', () => {
    it('calls fetchUiaSegment on mount when not UIA vendor', async () => {
      renderComponent();

      // Wait for the component to finish loading and then check API call
      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      expect(fetchUiaSegment).toHaveBeenCalledWith('test-uuid-123');
    });

    it('handles API error gracefully', async () => {
      const error = {
        response: {
          data: {
            message: 'API Error',
          },
        },
      };
      fetchUiaSegment.mockRejectedValue(error);

      renderComponent();

      // Wait for the component to mount and the API call to complete
      await waitFor(
        () => {
          expect(mockAddToast).toHaveBeenCalledWith({
            title: 'Error fetching segment',
            caption: error,
            variant: 'warning',
          });
        },
        { timeout: 3000 }
      );
    });

    it('sets loading state during API call', async () => {
      let resolveAPI;
      fetchUiaSegment.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveAPI = resolve;
          })
      );

      renderComponent();

      // Initially, the component should not show segment data
      expect(screen.queryByTestId('segment-name')).not.toBeInTheDocument();

      // Resolve the API call
      resolveAPI(mockSegmentData);

      // Now the component should render with data
      await waitFor(() => {
        expect(screen.getByTestId('segment-overview')).toBeInTheDocument();
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });
    });
  });

  describe('Router Functionality', () => {
    it('handles action query parameter correctly', async () => {
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });
    });

    it('defaults to OVERVIEW action and adds query parameter when no action query is provided', async () => {
      // Use a segment with rules to avoid automatic redirection to CONDITION_BUILDER
      const segmentWithRules = {
        ...mockSegmentData,
        rule: [
          {
            condition: 'email',
            operator: 'contains',
            value: '@test.com',
          },
        ],
      };
      fetchUiaSegment.mockResolvedValue(segmentWithRules);

      mockRoute.query = {};
      renderComponent();

      await flushPromises();

      // Should call router.replace to add the action query parameter
      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalled();
      });

      expect(mockReplace).toHaveBeenCalledWith({
        query: { action: SegmentActions.OVERVIEW },
      });

      await waitFor(() => {
        expect(screen.getByTestId('segment-overview')).toBeInTheDocument();
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });
    });

    it('redirects to OVERVIEW when invalid action is provided', async () => {
      mockRoute.query.action = 'INVALID_ACTION';
      renderComponent();

      await flushPromises();

      // The component should replace the route when invalid action is detected
      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalled();
      });

      // Check that it was called with OVERVIEW action specifically
      expect(mockReplace).toHaveBeenCalledWith({
        query: { action: SegmentActions.OVERVIEW },
      });

      // The component should eventually render the default view
      await waitFor(
        () => {
          // Since the route replacement logic returns to OVERVIEW as default
          expect(screen.getByTestId('segment-overview')).toBeInTheDocument();
        },
        { timeout: 3000 }
      );
    });

    it('renders legacy condition builder when feature flag `enableHorizontalConditionBuilder` is off', async () => {
      mockStore.getters.featureFlags.enableHorizontalConditionBuilder = false;

      // Use a segment with rules to avoid automatic redirection
      const segmentWithRules = {
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [
          {
            condition: 'email',
            operator: 'contains',
            value: '@test.com',
          },
        ],
      };
      fetchUiaSegment.mockResolvedValue(segmentWithRules);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      const editButton = screen.getByText('Edit');
      await fireEvent.click(editButton);

      await waitFor(() => {
        expect(
          screen.getByTestId('legacy-conditions-sidebar')
        ).toBeInTheDocument();
      });
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('renders legacy condition builder when builder_version is not horizontal', async () => {
      // Use a segment with rules to avoid automatic redirection
      const segmentWithLegacyBuilder = {
        ...mockSegmentData,
        builder_version: 'legacy',
        rule: [
          {
            condition: 'email',
            operator: 'contains',
            value: '@test.com',
          },
        ],
      };
      fetchUiaSegment.mockResolvedValue(segmentWithLegacyBuilder);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      const editButton = screen.getByText('Edit');
      await fireEvent.click(editButton);

      await waitFor(() => {
        expect(
          screen.getByTestId('legacy-conditions-sidebar')
        ).toBeInTheDocument();
      });
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('renders legacy condition builder when builder_version is undefined', async () => {
      // Use a segment with rules to avoid automatic redirection
      const segmentWithoutBuilderVersion = {
        ...mockSegmentData,
        // builder_version is undefined
        rule: [
          {
            condition: 'email',
            operator: 'contains',
            value: '@test.com',
          },
        ],
      };
      fetchUiaSegment.mockResolvedValue(segmentWithoutBuilderVersion);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      const editButton = screen.getByText('Edit');
      await fireEvent.click(editButton);

      await waitFor(() => {
        expect(
          screen.getByTestId('legacy-conditions-sidebar')
        ).toBeInTheDocument();
      });
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('navigates to CONDITION_BUILDER when Edit button is clicked with horizontal builder_version', async () => {
      const segmentWithHorizontalBuilder = {
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [
          {
            condition: 'email',
            operator: 'contains',
            value: '@test.com',
          },
        ],
      };
      fetchUiaSegment.mockResolvedValue(segmentWithHorizontalBuilder);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      const editButton = screen.getByText('Edit');
      await fireEvent.click(editButton);

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith({
          query: {
            ...mockRoute.query,
            action: SegmentActions.CONDITION_BUILDER,
          },
        });
      });
    });

    it('opens legacy sidebar for empty classic segments even when useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        rule: [],
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Edit'));

      await waitFor(() => {
        expect(
          screen.getByTestId('legacy-conditions-sidebar')
        ).toBeInTheDocument();
      });
      expect(mockPush).not.toHaveBeenCalledWith({
        query: {
          ...mockRoute.query,
          action: SegmentActions.CONDITION_BUILDER,
        },
      });
    });

    it('navigates to CONDITION_BUILDER for empty horizontal segments when useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [],
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Edit'));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith({
          query: {
            ...mockRoute.query,
            action: SegmentActions.CONDITION_BUILDER,
          },
        });
      });
      expect(
        screen.queryByTestId('legacy-conditions-sidebar')
      ).not.toBeInTheDocument();
    });

    it('opens legacy sidebar for horizontal segments when enableHorizontalConditionBuilder is off even if useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.enableHorizontalConditionBuilder = false;
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [
          {
            condition: 'email',
            operator: 'contains',
            value: '@test.com',
          },
        ],
      });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Edit'));

      await waitFor(() => {
        expect(
          screen.getByTestId('legacy-conditions-sidebar')
        ).toBeInTheDocument();
      });
      expect(mockPush).not.toHaveBeenCalledWith({
        query: {
          ...mockRoute.query,
          action: SegmentActions.CONDITION_BUILDER,
        },
      });
    });

    it('does not render XHB when enableHorizontalConditionBuilder is off even if useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.enableHorizontalConditionBuilder = false;
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [],
      });
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });
      expect(
        screen.queryByTestId('condition-builder-xhb')
      ).not.toBeInTheDocument();
    });

    it('renders XHB for empty horizontal segments when useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [],
      });
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder-xhb')).toBeInTheDocument();
      });
      expect(screen.queryByTestId('condition-builder')).not.toBeInTheDocument();
    });

    it('does not render XHB for empty classic segments when useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        rule: [],
      });
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });
      expect(
        screen.queryByTestId('condition-builder-xhb')
      ).not.toBeInTheDocument();
    });

    it('renders Vue ConditionBuilder for empty horizontal segments when useXhbSegmentBuilder is off', async () => {
      mockStore.getters.featureFlags.useXhbSegmentBuilder = false;
      mockStore.getters.featureFlags.enableHorizontalConditionBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [],
      });
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });
      expect(
        screen.queryByTestId('condition-builder-xhb')
      ).not.toBeInTheDocument();
    });

    it('renders Vue ConditionBuilder for horizontal segments when useXhbSegmentBuilder is off', async () => {
      mockStore.getters.featureFlags.useXhbSegmentBuilder = false;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [
          {
            condition: {
              uuid: 'UIA',
              vendor_condition_template_uuid: 'template-1',
              vendor_condition_template_version_uuid: 'version-1',
              steps: [],
            },
          },
        ],
      });
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });
      expect(
        screen.queryByTestId('condition-builder-xhb')
      ).not.toBeInTheDocument();
    });

    it('falls back to ConditionBuilder for segments with rules but no horizontal builder_version even when useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        rule: [
          {
            condition: {
              uuid: 'UIA',
              vendor_condition_template_uuid: 'template-1',
              vendor_condition_template_version_uuid: 'version-1',
              steps: [],
            },
          },
        ],
      });
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });
      expect(
        screen.queryByTestId('condition-builder-xhb')
      ).not.toBeInTheDocument();
    });

    it('uses XHB for segments with rules when builder_version is horizontal and useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [
          {
            condition: {
              uuid: 'UIA',
              vendor_condition_template_uuid: 'template-1',
              vendor_condition_template_version_uuid: 'version-1',
              steps: [],
            },
          },
        ],
      });
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder-xhb')).toBeInTheDocument();
      });
    });

    it('navigates to overview when cancel button is clicked in CONDITION_BUILDER mode', async () => {
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });

      // Wait for ConditionBuilder to initialize and emit update:actions
      await waitFor(() => {
        expect(getCategorizedConditions).toHaveBeenCalled();
      });

      // Get the Cancel button - use getAllByText and find the one in CONDITION_BUILDER mode
      const cancelButtons = screen.getAllByText('Cancel');
      // The Cancel button in CONDITION_BUILDER mode should be clickable and in the header actions
      const cancelButton = cancelButtons.find((btn) => {
        const parent = btn.closest('.segment-header-actions');
        return parent !== null;
      });
      expect(cancelButton).toBeTruthy();

      await fireEvent.click(cancelButton);

      // Should navigate back to overview
      expect(mockPush).toHaveBeenCalledWith({
        query: { ...mockRoute.query, action: SegmentActions.OVERVIEW },
      });
    });

    it('save button is disabled initially in CONDITION_BUILDER mode', async () => {
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });

      // Wait for ConditionBuilder to initialize and emit update:actions
      await waitFor(() => {
        expect(getCategorizedConditions).toHaveBeenCalled();
      });

      // The save button should be disabled initially (when no conditions are set)
      // This tests that the ConditionBuilderActions.isDisabled state is properly reflected
      await waitFor(() => {
        const button = screen.getByText('Save');
        expect(button).toBeDisabled();
      });
    });
  });

  describe('Action-based Component Rendering', () => {
    it('renders SegmentOverview component when action is OVERVIEW', async () => {
      mockRoute.query.action = SegmentActions.OVERVIEW;
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-overview')).toBeInTheDocument();
        expect(
          screen.queryByTestId('condition-builder')
        ).not.toBeInTheDocument();
      });
    });

    it('renders ConditionBuilder component when action is EDIT', async () => {
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
        expect(
          screen.queryByTestId('segment-overview')
        ).not.toBeInTheDocument();
      });
    });

    it('renders SegmentHqSyncManager component when action is HQ_SYNC_MANAGER', async () => {
      mockRoute.query.action = SegmentActions.HQ_SYNC_MANAGER;
      renderComponent();

      await waitFor(() => {
        expect(
          screen.getByTestId('segment-hq-sync-manager')
        ).toBeInTheDocument();
        expect(
          screen.queryByTestId('segment-overview')
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('Button Interactions', () => {
    it('displays correct buttons in OVERVIEW mode', async () => {
      mockRoute.query.action = SegmentActions.OVERVIEW;
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Options')).toBeInTheDocument();
        expect(screen.getByText('Add Contacts')).toBeInTheDocument();
        expect(screen.getByText('Edit')).toBeInTheDocument();
      });
    });

    it('displays correct buttons in CONDITION_BUILDER mode', async () => {
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });

      // Wait for ConditionBuilder to initialize
      await waitFor(() => {
        expect(getCategorizedConditions).toHaveBeenCalled();
      });

      // Check for buttons - there might be multiple Cancel buttons, so check they exist
      await waitFor(() => {
        const cancelButtons = screen.getAllByText('Cancel');
        expect(cancelButtons.length).toBeGreaterThan(0);
        expect(screen.getByText('Save')).toBeInTheDocument();
        expect(screen.queryByText('Edit')).not.toBeInTheDocument();
      });
    });

    it('disables Add Contacts button', async () => {
      mockRoute.params.uuid = undefined;
      renderComponent();

      await waitFor(() => {
        const addContactsButton = screen.getByText('Add Contacts');
        expect(addContactsButton).toBeDisabled();
      });
    });

    it('displays popover menu options', async () => {
      renderComponent();

      await waitFor(() => {
        const duplicateSegmentElements =
          screen.getAllByText('Duplicate Segment');
        expect(duplicateSegmentElements[0]).toBeInTheDocument();
        expect(screen.getByText('Move to Segment Group')).toBeInTheDocument();
        expect(screen.getByText('Export Segment')).toBeInTheDocument();
        const deleteSegmentElements = screen.getAllByText('Delete Segment');
        expect(deleteSegmentElements[0]).toBeInTheDocument();
      });
    });
  });

  describe('Component Communication', () => {
    it('passes segment data to child components', async () => {
      renderComponent();

      await waitFor(() => {
        // Verify the segment data is passed through by checking rendered content
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
        expect(screen.getByTestId('segment-name')).toHaveTextContent(
          'Test Segment'
        );
        expect(
          screen.getByText('Test segment description')
        ).toBeInTheDocument();
      });
    });

    it('passes refreshSegment callback to child components', async () => {
      renderComponent();

      await waitFor(() => {
        const overview = screen.getByTestId('segment-overview');
        expect(overview).toBeInTheDocument();
      });

      // Test that the component can handle segmentUpdate event
      // Since we're using real components, we can verify they render correctly
      expect(screen.getByTestId('segment-overview')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('handles empty response from API', async () => {
      fetchUiaSegment.mockResolvedValue({});

      renderComponent();

      await waitFor(() => {
        expect(screen.queryByTestId('segment-name')).not.toBeInTheDocument();
      });
    });

    it('handles null API response', async () => {
      fetchUiaSegment.mockResolvedValue(null);

      renderComponent();

      await waitFor(() => {
        expect(screen.queryByTestId('segment-name')).not.toBeInTheDocument();
      });
    });
  });

  describe('UUID Parameter Handling', () => {
    it('uses UUID from route params in API call', async () => {
      mockRoute.params.uuid = 'different-uuid-456';
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      expect(fetchUiaSegment).toHaveBeenCalledWith('different-uuid-456');
    });

    it('handles missing UUID parameter', async () => {
      mockRoute.params.uuid = undefined;
      renderComponent();

      expect(fetchUiaSegment).toHaveBeenCalledWith(undefined);
    });
  });

  describe('Component Lifecycle', () => {
    it('fetches contact list data on mount', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-overview')).toBeInTheDocument();
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      expect(fetchUiaSegment).toHaveBeenCalledTimes(1);
      expect(fetchUiaSegment).toHaveBeenCalledWith('test-uuid-123');
    });

    describe('refreshSegment callback', () => {
      it('calls fetchContactList when refreshSegment is called without waitForBackfill', async () => {
        const segmentWithRule = {
          ...mockSegmentData,
          rule: [{ condition: 'active', value: true }],
        };
        fetchUiaSegment.mockResolvedValue(segmentWithRule);

        renderComponent();

        await waitFor(() => {
          expect(screen.getByTestId('segment-overview')).toBeInTheDocument();
        });

        // Reset the mock call count after initial mount
        fetchUiaSegment.mockClear();
        refreshSmartRule.mockClear();

        // Trigger refreshSegment from SegmentStats (which doesn't pass waitForBackfill)
        // SegmentStats will call refreshSmartRuleApi first, then emit refreshSegment
        const refreshButton = screen.getByText('Refresh');
        await fireEvent.click(refreshButton);

        // Wait for SegmentStats to call refreshSmartRuleApi (which is mocked as refreshSmartRule)
        await waitFor(() => {
          expect(refreshSmartRule).toHaveBeenCalledTimes(1);
          expect(refreshSmartRule).toHaveBeenCalledWith(segmentWithRule);
        });

        // After SegmentStats emits refreshSegment, Segment component should call fetchContactList
        // but NOT call refreshSmartRule again (since waitForBackfill is false)
        await waitFor(() => {
          expect(fetchUiaSegment).toHaveBeenCalledTimes(1);
          expect(fetchUiaSegment).toHaveBeenCalledWith('test-uuid-123');
        });

        // Verify refreshSmartRule was only called once (by SegmentStats), not again by Segment callback
        expect(refreshSmartRule).toHaveBeenCalledTimes(1);
      });

      it('calls fetchContactList, waits, then calls refreshSmartRule and fetchContactList again when waitForBackfill is true', async () => {
        mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
        mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

        // Use a segment with a valid simplified format rule so save button is enabled
        const segmentWithRule = {
          ...mockSegmentData,
          builder_version: 'horizontal',
          rule: [
            {
              condition: {
                field: 'email',
                operator: 'equals',
                value: 'test@example.com',
              },
            },
          ],
        };
        fetchUiaSegment.mockResolvedValue(segmentWithRule);
        validateRules.mockReturnValue(true);

        renderComponent();

        await waitFor(() => {
          expect(
            screen.getByTestId('condition-builder-xhb')
          ).toBeInTheDocument();
        });

        // Wait for XHB mock to emit update:actions with Save enabled
        await waitFor(() => {
          expect(
            screen.getByTestId('add-condition-button')
          ).toBeInTheDocument();
          const headerContainer = screen
            .getByTestId('segment-name')
            .closest('.segment-header-container');
          expect(within(headerContainer).getByText('Save')).not.toBeDisabled();
        });

        // Flush promises to ensure all async operations complete (real timers so waitFor/async updates run)
        await flushPromises();
        await flushPromises();

        // Reset the mock call count after initial mount
        fetchUiaSegment.mockClear();
        refreshSmartRule.mockClear();

        const headerContainer = screen
          .getByTestId('segment-name')
          .closest('.segment-header-container');
        const saveButton = within(headerContainer).getByText('Save');

        jest.useFakeTimers();
        try {
          await fireEvent.click(saveButton);
          await flushPromises();

          // Should immediately call fetchContactList
          await waitFor(() => {
            expect(fetchUiaSegment).toHaveBeenCalledTimes(1);
          });

          // Fast-forward 5 seconds (refreshSegment waitForBackfill delay)
          jest.advanceTimersByTime(5000);
          await flushPromises();

          // Should call refreshSmartRule after waiting
          await waitFor(() => {
            expect(refreshSmartRule).toHaveBeenCalledTimes(1);
            expect(refreshSmartRule).toHaveBeenCalledWith(segmentWithRule);
          });

          // Should call fetchContactList again after refreshSmartRule
          await waitFor(() => {
            expect(fetchUiaSegment).toHaveBeenCalledTimes(2);
          });
        } finally {
          jest.useRealTimers();
        }
      });

      it('handles errors when waitForBackfill is true and refreshSmartRule fails', async () => {
        const apiError = new Error('Refresh failed');
        refreshSmartRule.mockRejectedValue(apiError);

        mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
        mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

        // Use a segment with rules so XHB mock enables Save
        const segmentWithRule = {
          ...mockSegmentData,
          builder_version: 'horizontal',
          rule: [
            {
              condition: {
                field: 'email',
                operator: 'equals',
                value: 'test@example.com',
              },
            },
          ],
        };
        fetchUiaSegment.mockResolvedValue(segmentWithRule);
        validateRules.mockReturnValue(true);

        renderComponent();

        await waitFor(() => {
          expect(
            screen.getByTestId('condition-builder-xhb')
          ).toBeInTheDocument();
        });

        await waitFor(() => {
          expect(
            screen.getByTestId('add-condition-button')
          ).toBeInTheDocument();
          const headerContainer = screen
            .getByTestId('segment-name')
            .closest('.segment-header-container');
          expect(within(headerContainer).getByText('Save')).not.toBeDisabled();
        });

        await flushPromises();
        await flushPromises();

        // Reset the mock call count after initial mount
        fetchUiaSegment.mockClear();
        mockAddToast.mockClear();

        const headerContainer = screen
          .getByTestId('segment-name')
          .closest('.segment-header-container');
        const saveButton = within(headerContainer).getByText('Save');

        jest.useFakeTimers();
        try {
          await fireEvent.click(saveButton);
          await flushPromises();

          jest.advanceTimersByTime(5000);
          await flushPromises();

          // Should show error toast
          await waitFor(() => {
            expect(mockAddToast).toHaveBeenLastCalledWith({
              title: 'Error while refreshing smart rule',
              caption: apiError,
              variant: 'warning',
            });
          });
        } finally {
          jest.useRealTimers();
        }
        // Reset mock for other tests
        refreshSmartRule.mockResolvedValue({ success: true });
      });
    });
  });

  describe('Automatic Redirection to Condition Builder', () => {
    it('redirects to CONDITION_BUILDER when segment has no rules, empty rules, and builder_version is horizontal', async () => {
      const segmentWithEmptyRule = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        description: 'Test segment description',
        subscribed: 100,
        all: 150,
        builder_version: 'horizontal',
        rule: [], // empty array
      };
      fetchUiaSegment.mockResolvedValue(segmentWithEmptyRule);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      // Should redirect to condition builder
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith({
          query: { action: SegmentActions.CONDITION_BUILDER },
        });
      });
    });

    it('does not redirect when builder_version is not horizontal', async () => {
      const segmentWithLegacyBuilder = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        description: 'Test segment description',
        subscribed: 100,
        all: 150,
        builder_version: 'legacy',
        rule: [], // empty array
      };
      fetchUiaSegment.mockResolvedValue(segmentWithLegacyBuilder);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      await flushPromises();

      // Should NOT redirect to condition builder
      const pushCalls = mockPush.mock.calls.filter((call) => {
        return call[0]?.query?.action === SegmentActions.CONDITION_BUILDER;
      });
      expect(pushCalls.length).toBe(0);
    });

    it('does not redirect when builder_version is undefined', async () => {
      const segmentWithoutBuilderVersion = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        description: 'Test segment description',
        subscribed: 100,
        all: 150,
        // builder_version is undefined
        rule: [], // empty array
      };
      fetchUiaSegment.mockResolvedValue(segmentWithoutBuilderVersion);

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-name')).toBeInTheDocument();
      });

      await flushPromises();

      // Should NOT redirect to condition builder
      const pushCalls = mockPush.mock.calls.filter((call) => {
        return call[0]?.query?.action === SegmentActions.CONDITION_BUILDER;
      });
      expect(pushCalls.length).toBe(0);
    });

    it('does not redirect empty classic segments when useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        rule: [],
      });

      renderComponent();

      await waitFor(() => {
        expect(fetchUiaSegment).toHaveBeenCalledWith('test-uuid-123');
      });

      await flushPromises();

      const pushCalls = mockPush.mock.calls.filter((call) => {
        return call[0]?.query?.action === SegmentActions.CONDITION_BUILDER;
      });
      expect(pushCalls.length).toBe(0);
    });

    it('does not redirect empty horizontal segments when enableHorizontalConditionBuilder is off even if useXhbSegmentBuilder is on', async () => {
      mockStore.getters.featureFlags.enableHorizontalConditionBuilder = false;
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [],
      });

      renderComponent();

      await waitFor(() => {
        expect(fetchUiaSegment).toHaveBeenCalledWith('test-uuid-123');
      });

      await flushPromises();

      const pushCalls = mockPush.mock.calls.filter((call) => {
        return call[0]?.query?.action === SegmentActions.CONDITION_BUILDER;
      });
      expect(pushCalls.length).toBe(0);
    });

    it('redirects to CONDITION_BUILDER for empty horizontal segments when enableHorizontalConditionBuilder is on', async () => {
      mockStore.getters.featureFlags.enableHorizontalConditionBuilder = true;
      mockStore.getters.featureFlags.useXhbSegmentBuilder = true;
      fetchUiaSegment.mockResolvedValue({
        ...mockSegmentData,
        builder_version: 'horizontal',
        rule: [],
      });

      renderComponent();

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith({
          query: { action: SegmentActions.CONDITION_BUILDER },
        });
      });
    });

    it('does not redirect when segment has valid rules', async () => {
      const segmentWithRules = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        description: 'Test segment description',
        subscribed: 100,
        all: 150,
        builder_version: 'horizontal',
        rule: [
          {
            condition: 'email',
            operator: 'contains',
            value: '@example.com',
          },
        ],
      };
      fetchUiaSegment.mockResolvedValue(segmentWithRules);

      renderComponent();

      // Wait for fetchUiaSegment to be called
      await waitFor(() => {
        expect(fetchUiaSegment).toHaveBeenCalledWith('test-uuid-123');
      });

      await flushPromises();

      // Should NOT redirect to condition builder
      const pushCalls = mockPush.mock.calls.filter((call) => {
        return call[0]?.query?.action === SegmentActions.CONDITION_BUILDER;
      });
      expect(pushCalls.length).toBe(0);
    });
  });

  describe('New Experience Indicator Visibility', () => {
    it('shows the experience indicator on CONDITION BUILDER page', async () => {
      // Action is CONDITION_BUILDER
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      await waitFor(() => {
        expect(
          screen.getByTestId('new-experience-indicator')
        ).toBeInTheDocument();
      });

      // Verify the indicator content is visible
      expect(
        screen.getByText('Welcome to our redesigned segmentation experience.')
      ).toBeInTheDocument();
    });

    it('does not show the experience indicator when on OVERVIEW page', async () => {
      const segmentWithHorizontalBuilder = {
        ...mockSegmentData,
        builder_version: 'horizontal',
      };
      fetchUiaSegment.mockResolvedValue(segmentWithHorizontalBuilder);
      mockRoute.query.action = SegmentActions.OVERVIEW;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('segment-overview')).toBeInTheDocument();
      });

      expect(
        screen.queryByTestId('new-experience-indicator')
      ).not.toBeInTheDocument();
    });

    it('does not show the experience indicator when already dismissed in store', async () => {
      mockStore.getters.userPreferences.isExperienceIndicatorDismissed = true;
      const segmentWithHorizontalBuilder = {
        ...mockSegmentData,
        builder_version: 'horizontal',
      };
      fetchUiaSegment.mockResolvedValue(segmentWithHorizontalBuilder);
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      await waitFor(() => {
        expect(screen.getByTestId('condition-builder')).toBeInTheDocument();
      });

      expect(
        screen.queryByTestId('new-experience-indicator')
      ).not.toBeInTheDocument();
    });

    it('does not show the experience indicator after it has been dismissed', async () => {
      const segmentWithHorizontalBuilder = {
        ...mockSegmentData,
        builder_version: 'horizontal',
      };
      fetchUiaSegment.mockResolvedValue(segmentWithHorizontalBuilder);
      mockRoute.query.action = SegmentActions.CONDITION_BUILDER;

      renderComponent();

      // Wait for indicator to appear
      await waitFor(() => {
        expect(
          screen.getByTestId('new-experience-indicator')
        ).toBeInTheDocument();
      });

      // Dismiss the indicator
      const closeButton = screen
        .getByTestId('new-experience-indicator')
        .querySelector('.close-button');
      await fireEvent.click(closeButton);

      // Verify that setUserPreference was dispatched with the correct payload
      await waitFor(() => {
        expect(mockStore.dispatch).toHaveBeenCalledWith('setUserPreference', {
          isExperienceIndicatorDismissed: true,
        });
      });
    });
  });
});
