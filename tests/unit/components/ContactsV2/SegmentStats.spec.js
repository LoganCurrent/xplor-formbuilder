import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import { computed, defineComponent, h } from 'vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { refreshSmartRule } from '@/api/uia-segments.api';
import SegmentStats from '@/components/ContactsV2/SegmentStats.vue';
import store from '@/store';
import flushPromises from 'flush-promises';
import { provideSegmentOverviewLoading } from '@/utils/useSegmentOverviewLoading';
import authAxios from '@/api/AuthAxios';
import {
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  resetIntegrationsAuthAxiosMocks,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/uia-segments.api', () => ({
  refreshSmartRule: jest.fn(),
}));

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

// Mock useToast composable
const mockAddToast = jest.fn();

// Mock store
jest.mock('@/store', () => ({
  state: {
    user: {
      is_hq_admin: false,
    },
  },
  getters: {
    isBrandBotAdmin: false,
  },
  dispatch: jest.fn(),
}));

function renderComponent(props = {}, mocksOverrides = {}, { isLoading = false } = {}) {
  const mocksOpts = createDefaultMocks({}, mocksOverrides);
  const defaultProps = {
    segment: {
      id: 1,
      uuid: 'test-uuid-123',
      name: 'Test Segment',
      valid: 100,
      total: 150,
      updated_at: '2023-12-01T12:00:00Z',
      rule: [],
      number_of_synced_child_segments: 0,
      metadata: null,
    },
  };

  const LoadingProvider = defineComponent({
    props: {
      overviewLoading: { type: Boolean, default: false },
    },
    setup(providerProps, { slots }) {
      provideSegmentOverviewLoading([
        computed(() => providerProps.overviewLoading),
      ]);
      return () => h('div', slots.default?.());
    },
  });

  // Create a wrapper component that provides the toast service
  const TestWrapper = {
    template:
      '<LoadingProvider :overview-loading="overviewLoading"><SegmentStats v-bind="$attrs" @refreshSegment="$emit(\'refreshSegment\')" /></LoadingProvider>',
    components: { SegmentStats, LoadingProvider },
    props: ['overviewLoading'],
    provide() {
      return {
        toastService: { addToast: mockAddToast },
      };
    },
  };

  return render(TestWrapper, {
    props: { overviewLoading: isLoading, ...defaultProps, ...props },
    ...mocksOpts,
  });
}

describe('SegmentStats.vue', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Reset store state
    store.state.user.is_hq_admin = false;
    store.getters.isBrandBotAdmin = false;

    // Setup authAxios routes
    setupIntegrationsAuthAxiosGet({
      'v2/segments/hq-uuid-123/aggregate-metrics': {
        email_subscribed_count: 75,
        sms_optin_count: 50,
        contacts_count: 125,
      },
    });

    setupIntegrationsAuthAxiosPost({
      'users/switch-membership': {
        message: 'Successfully switched account',
        redirect_url: '/calendar',
      },
    });

    jest.mocked(refreshSmartRule).mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component Rendering', () => {
    it('renders the Refresh button for a segment with conditions', () => {
      renderComponent({
        segment: {
          id: 1,
          uuid: 'test-uuid-123',
          name: 'Test Segment',
          valid: 100,
          total: 150,
          updated_at: '2023-12-01T12:00:00Z',
          rule: [{ condition: 'active', value: true }],
          number_of_synced_child_segments: 0,
          metadata: null,
        },
      });

      expect(screen.getByText('Email Subscribed')).toBeInTheDocument();
      expect(screen.getByText('All Contacts')).toBeInTheDocument();
      expect(screen.getByText('Last Updated:')).toBeInTheDocument();
      expect(screen.getByText('Refresh')).toBeInTheDocument();
    });

    it('does not render the Refresh button for a segment without conditions', () => {
      renderComponent();

      expect(screen.getByText('Email Subscribed')).toBeInTheDocument();
      expect(screen.getByText('All Contacts')).toBeInTheDocument();
      expect(screen.getByText('Last Updated:')).toBeInTheDocument();
      expect(screen.queryByText('Refresh')).not.toBeInTheDocument();
    });

    it('displays segment stats for regular segments', () => {
      renderComponent();

      expect(screen.getByText('100')).toBeInTheDocument(); // valid count
      expect(screen.getByText('150')).toBeInTheDocument(); // total count
      expect(screen.getByText('Email Subscribed')).toBeInTheDocument();
      expect(screen.getByText('All Contacts')).toBeInTheDocument();
    });

    it('displays last updated date', () => {
      renderComponent();

      expect(screen.getByText('Last Updated:')).toBeInTheDocument();
      expect(
        screen.getByText('Formatted: 2023-12-01T12:00:00Z')
      ).toBeInTheDocument();
    });

    it('displays formatted date and time for updated_at', () => {
      const humanDateTimeMock = jest.fn().mockReturnValue('12/1/23, 12:00 PM');

      const segmentWithDate = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
      };

      renderComponent(
        { segment: segmentWithDate },
        {
          $filters: {
            ...createDefaultMocks().mocks.$filters,
            humanDateTime: humanDateTimeMock,
          },
        }
      );

      expect(screen.getByText('Last Updated:')).toBeInTheDocument();
      expect(screen.getByText('12/1/23, 12:00 PM')).toBeInTheDocument();
      expect(humanDateTimeMock).toHaveBeenCalledWith('2023-12-01T12:00:00Z');
    });
  });

  describe('HQ Segment Behavior', () => {
    it('displays HQ segment stats when segment has synced child segments', async () => {
      const hqSegment = {
        id: 1,
        uuid: 'hq-uuid-123',
        name: 'HQ Segment',
        number_of_synced_child_segments: 3,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
      };

      renderComponent({ segment: hqSegment });

      await waitFor(() => {
        expect(screen.getByText('Email Subscribed')).toBeInTheDocument();
        expect(screen.getByText('SMS Subscribed')).toBeInTheDocument();
        expect(screen.getByText('All Contacts')).toBeInTheDocument();
      });
      await flushPromises();
      // Should display aggregated metrics
      expect(screen.getByText('75')).toBeInTheDocument(); // email_subscribed_count
      expect(screen.getByText('50')).toBeInTheDocument(); // sms_optin_count
      expect(screen.getByText('125')).toBeInTheDocument(); // contacts_count
    });

    it('calls getAggregatedMetricsForSegment for HQ segments', async () => {
      const hqSegment = {
        id: 1,
        uuid: 'hq-uuid-123',
        name: 'HQ Segment',
        number_of_synced_child_segments: 3,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
      };

      renderComponent({ segment: hqSegment });

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith(
          'v2/segments/hq-uuid-123/aggregate-metrics'
        );
      });
    });

    it('handles aggregated metrics API error', async () => {
      const hqSegment = {
        id: 1,
        uuid: 'hq-uuid-123',
        name: 'HQ Segment',
        number_of_synced_child_segments: 3,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
      };

      const error = {
        response: {
          data: {
            message: 'API Error',
          },
        },
      };
      jest.mocked(authAxios.get).mockRejectedValueOnce(error);

      renderComponent({ segment: hqSegment });

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Error while fetching aggregated metrics',
          caption: error,
          variant: 'warning',
        });
      });
    });
  });

  describe('HQ Synced Segment Behavior', () => {
    it('displays switch account button for HQ synced segments when user is HQ admin', () => {
      store.state.user.is_hq_admin = true;

      const hqSyncedSegment = {
        id: 1,
        uuid: 'synced-uuid-123',
        name: 'Synced Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
        metadata: {
          parent_account_id: 'parent-123',
          parent_segment_uuid: 'parent-uuid-123',
        },
      };

      renderComponent({ segment: hqSyncedSegment });

      expect(screen.getByText('Go back to HQ Segment')).toBeInTheDocument();
    });

    it('displays switch account button for HQ synced segments when user is BrandBot admin', () => {
      store.getters.isBrandBotAdmin = true;

      const hqSyncedSegment = {
        id: 1,
        uuid: 'synced-uuid-123',
        name: 'Synced Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
        metadata: {
          parent_account_id: 'parent-123',
          parent_segment_uuid: 'parent-uuid-123',
        },
      };

      renderComponent({ segment: hqSyncedSegment });

      expect(screen.getByText('Go back to HQ Segment')).toBeInTheDocument();
    });

    it('does not display switch account button for regular segments', () => {
      renderComponent();

      expect(
        screen.queryByText('Go back to HQ Segment')
      ).not.toBeInTheDocument();
    });
  });

  describe('User Interactions', () => {
    it('calls refreshSmartRule when refresh button is clicked', async () => {
      renderComponent({
        segment: {
          id: 1,
          uuid: 'test-uuid-123',
          name: 'Test Segment',
          valid: 100,
          total: 150,
          updated_at: '2023-12-01T12:00:00Z',
          rule: [{ condition: 'active', value: true }],
          number_of_synced_child_segments: 0,
        },
      });

      const refreshButton = screen.getByText('Refresh');
      await fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(refreshSmartRule).toHaveBeenCalledWith(
          expect.objectContaining({
            id: 1,
            rule: [{ condition: 'active', value: true }],
          })
        );
      });
    });

    it('emits refreshSegment event after successful smart rule refresh', async () => {
      const { emitted } = renderComponent({
        segment: {
          id: 1,
          uuid: 'test-uuid-123',
          name: 'Test Segment',
          valid: 100,
          total: 150,
          updated_at: '2023-12-01T12:00:00Z',
          rule: [{ condition: 'active', value: true }],
          number_of_synced_child_segments: 0,
        },
      });

      const refreshButton = screen.getByText('Refresh');
      await fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(emitted().refreshSegment).toBeTruthy();
      });
    });

    it('shows refreshing state when refresh is in progress', async () => {
      let resolveRefresh;
      jest.mocked(refreshSmartRule).mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveRefresh = resolve;
          })
      );

      renderComponent({
        segment: {
          id: 1,
          uuid: 'test-uuid-123',
          name: 'Test Segment',
          valid: 100,
          total: 150,
          updated_at: '2023-12-01T12:00:00Z',
          rule: [{ condition: 'active', value: true }],
          number_of_synced_child_segments: 0,
        },
      });

      const refreshButton = screen.getByText('Refresh');
      await fireEvent.click(refreshButton);

      // Button should show refreshing state
      expect(screen.getByText('Refreshing...')).toBeInTheDocument();
      expect(refreshButton.querySelector('button')).toBeDisabled();

      resolveRefresh();
      await waitFor(() => {
        expect(screen.getByText('Refresh')).toBeInTheDocument();
      });
    });

    it('keeps loading state until refreshSegment handler completes', async () => {
      let resolveRefreshSegment;
      const refreshSegmentHandler = jest.fn(
        () =>
          new Promise((resolve) => {
            resolveRefreshSegment = resolve;
          })
      );

      jest.mocked(refreshSmartRule).mockResolvedValue(undefined);

      const segmentWithRule = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [{ condition: 'active', value: true }],
        number_of_synced_child_segments: 0,
      };

      const AsyncRefreshWrapper = defineComponent({
        components: { SegmentStats },
        props: {
          segment: { type: Object, required: true },
        },
        setup(props) {
          provideSegmentOverviewLoading([]);

          return {
            segment: props.segment,
            onRefreshSegment: refreshSegmentHandler,
          };
        },
        template:
          '<SegmentStats :segment="segment" @refreshSegment="onRefreshSegment" />',
      });

      const TestHost = defineComponent({
        components: { AsyncRefreshWrapper },
        setup() {
          return { segment: segmentWithRule };
        },
        template: '<AsyncRefreshWrapper :segment="segment" />',
        provide() {
          return {
            toastService: { addToast: mockAddToast },
          };
        },
      });

      render(TestHost, createDefaultMocks());

      const refreshButton = screen.getByText('Refresh');
      await fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(refreshSmartRule).toHaveBeenCalledTimes(1);
        expect(refreshSegmentHandler).toHaveBeenCalledTimes(1);
      });

      expect(screen.getByText('Refreshing...')).toBeInTheDocument();
      expect(refreshButton.querySelector('button')).toBeDisabled();

      resolveRefreshSegment();
      await waitFor(() => {
        expect(screen.getByText('Refresh')).toBeInTheDocument();
      });
    });

    it('handles refresh smart rule error', async () => {
      const error = {
        response: {
          data: {
            message: 'Refresh failed',
          },
        },
      };
      jest.mocked(refreshSmartRule).mockRejectedValue(error);

      renderComponent({
        segment: {
          id: 1,
          uuid: 'test-uuid-123',
          name: 'Test Segment',
          valid: 100,
          total: 150,
          updated_at: '2023-12-01T12:00:00Z',
          rule: [{ condition: 'active', value: true }],
          number_of_synced_child_segments: 0,
        },
      });

      const refreshButton = screen.getByText('Refresh');
      await fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Unable to refresh smart rule',
          caption: error,
          variant: 'warning',
        });
      });
    });

    it('calls switchMembership when switch account button is clicked', async () => {
      store.state.user.is_hq_admin = true;

      const hqSyncedSegment = {
        id: 1,
        uuid: 'synced-uuid-123',
        name: 'Synced Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
        metadata: {
          parent_account_id: 'parent-123',
          parent_segment_uuid: 'parent-uuid-123',
        },
      };

      renderComponent({ segment: hqSyncedSegment });

      const switchButton = screen.getByText('Go back to HQ Segment');
      await fireEvent.click(switchButton);

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith('users/switch-membership', {
          account_id: 'parent-123',
          redirect_url: '/contacts/lists/parent-uuid-123',
        });
      });
    });

    it('handles successful account switch', async () => {
      store.state.user.is_hq_admin = true;

      const hqSyncedSegment = {
        id: 1,
        uuid: 'synced-uuid-123',
        name: 'Synced Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
        metadata: {
          parent_account_id: 'parent-123',
          parent_segment_uuid: 'parent-uuid-123',
        },
      };

      // Mock window.location.href
      delete window.location;
      window.location = { href: '' };

      renderComponent({ segment: hqSyncedSegment });

      const switchButton = screen.getByText('Go back to HQ Segment');
      await fireEvent.click(switchButton);

      await waitFor(() => {
        expect(store.dispatch).toHaveBeenCalledWith('refreshUser');
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Success',
          caption: 'Successfully switched account',
          variant: 'success',
        });
        expect(window.location.href).toBe('/calendar');
      });
    });

    it('handles account switch with custom redirect URL', async () => {
      store.state.user.is_hq_admin = true;

      const hqSyncedSegment = {
        id: 1,
        uuid: 'synced-uuid-123',
        name: 'Synced Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
        metadata: {
          parent_account_id: 'parent-123',
          parent_segment_uuid: 'parent-uuid-123',
        },
      };

      setupIntegrationsAuthAxiosPost({
        'users/switch-membership': {
          message: 'Successfully switched account',
          redirect_url: '/custom-redirect',
        },
      });

      // Mock window.location.href
      delete window.location;
      window.location = { href: '' };

      renderComponent({ segment: hqSyncedSegment });

      const switchButton = screen.getByText('Go back to HQ Segment');
      await fireEvent.click(switchButton);

      await waitFor(() => {
        expect(window.location.href).toBe('/custom-redirect');
      });
    });

    it('handles account switch error', async () => {
      store.state.user.is_hq_admin = true;

      const hqSyncedSegment = {
        id: 1,
        uuid: 'synced-uuid-123',
        name: 'Synced Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
        metadata: {
          parent_account_id: 'parent-123',
          parent_segment_uuid: 'parent-uuid-123',
        },
      };

      const error = {
        response: {
          data: {
            message: 'Switch failed',
          },
        },
      };
      jest.mocked(authAxios.post).mockRejectedValueOnce(error);

      renderComponent({ segment: hqSyncedSegment });

      const switchButton = screen.getByText('Go back to HQ Segment');
      await fireEvent.click(switchButton);

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Error while switching accounts',
          caption: error,
          variant: 'warning',
        });
      });
    });
  });

  describe('Component Props', () => {
    it('handles segment prop changes', async () => {
      const wrapper = renderComponent();

      const newSegment = {
        id: 2,
        uuid: 'new-uuid-456',
        name: 'New Segment',
        valid: 200,
        total: 300,
        updated_at: '2023-12-02T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
      };

      await wrapper.rerender({ segment: newSegment });
      expect(screen.getByText('200')).toBeInTheDocument();
      expect(screen.getByText('300')).toBeInTheDocument();
    });

    it('shows skeleton loaders when overview loading is active', async () => {
      const { container } = renderComponent({}, {}, { isLoading: true });

      expect(container.querySelector('xpl-skeleton')).toBeTruthy();
    });

    it('disables refresh button while overview loading is active', () => {
      const { container } = renderComponent(
        {
          segment: {
            id: 1,
            uuid: 'test-uuid-123',
            name: 'Test Segment',
            valid: 100,
            total: 150,
            updated_at: '2023-12-01T12:00:00Z',
            rule: [{ condition: 'active', value: true }],
            number_of_synced_child_segments: 0,
          },
        },
        {},
        { isLoading: true }
      );

      expect(screen.getByText('Refreshing...')).toBeInTheDocument();
      expect(container.querySelector('xpl-button[disabled]')).toBeTruthy();
    });
  });

  describe('Computed Properties', () => {
    it('correctly identifies HQ segments', () => {
      const hqSegment = {
        id: 1,
        uuid: 'hq-uuid-123',
        name: 'HQ Segment',
        number_of_synced_child_segments: 3,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
      };

      renderComponent({ segment: hqSegment });

      expect(screen.getByText('Email Subscribed')).toBeInTheDocument();
      expect(screen.getByText('SMS Subscribed')).toBeInTheDocument();
    });

    it('correctly identifies HQ synced segments', () => {
      store.state.user.is_hq_admin = true;

      const hqSyncedSegment = {
        id: 1,
        uuid: 'synced-uuid-123',
        name: 'Synced Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
        metadata: {
          parent_account_id: 'parent-123',
          parent_segment_uuid: 'parent-uuid-123',
        },
      };

      renderComponent({ segment: hqSyncedSegment });

      expect(screen.getByText('Go back to HQ Segment')).toBeInTheDocument();
    });

    it('does not show switch button for HQ synced segments when user lacks permissions', () => {
      store.state.user.is_hq_admin = false;
      store.getters.isBrandBotAdmin = false;

      const hqSyncedSegment = {
        id: 1,
        uuid: 'synced-uuid-123',
        name: 'Synced Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
        metadata: {
          parent_account_id: 'parent-123',
          parent_segment_uuid: 'parent-uuid-123',
        },
      };

      renderComponent({ segment: hqSyncedSegment });

      expect(
        screen.queryByText('Go back to HQ Segment')
      ).not.toBeInTheDocument();
    });
  });

  describe('Edge Cases', () => {
    it('handles segment with null metadata', () => {
      const segmentWithNullMetadata = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
        number_of_synced_child_segments: 0,
        metadata: null,
      };

      renderComponent({ segment: segmentWithNullMetadata });

      expect(
        screen.queryByText('Go back to HQ Segment')
      ).not.toBeInTheDocument();
    });

    it('hides refresh button for segment with empty rule', async () => {
      renderComponent();

      expect(screen.queryByText('Refresh')).not.toBeInTheDocument();
    });

    it('hides refresh button for segment with null rule', async () => {
      renderComponent({
        segment: {
          id: 1,
          uuid: 'test-uuid-123',
          name: 'Test Segment',
          valid: 100,
          total: 150,
          updated_at: '2023-12-01T12:00:00Z',
          rule: null,
          number_of_synced_child_segments: 0,
        },
      });

      expect(screen.queryByText('Refresh')).not.toBeInTheDocument();
    });

    it('shows refresh button and handles click for segment with conditions', async () => {
      const segmentWithRule = {
        id: 1,
        uuid: 'test-uuid-123',
        name: 'Test Segment',
        valid: 100,
        total: 150,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [{ condition: 'email_subscribed', value: true }],
        number_of_synced_child_segments: 0,
      };

      renderComponent({ segment: segmentWithRule });

      const refreshButton = screen.getByText('Refresh');
      await fireEvent.click(refreshButton);

      await waitFor(() => {
        expect(refreshSmartRule).toHaveBeenCalledWith(
          expect.objectContaining({
            id: 1,
            rule: [{ condition: 'email_subscribed', value: true }],
          })
        );
      });
    });
  });

  describe('Accessibility', () => {
    it('has proper aria-labels for stat items', () => {
      renderComponent();

      expect(
        screen.getByLabelText(
          'The number of contacts that you have permission to email'
        )
      ).toBeInTheDocument();
      expect(
        screen.getByLabelText(
          'The number of contacts regardless of their email permissions'
        )
      ).toBeInTheDocument();
    });

    it('has proper aria-labels for HQ segment stat items', async () => {
      const hqSegment = {
        id: 1,
        uuid: 'hq-uuid-123',
        name: 'HQ Segment',
        number_of_synced_child_segments: 3,
        updated_at: '2023-12-01T12:00:00Z',
        rule: [],
      };

      renderComponent({ segment: hqSegment });

      await waitFor(() => {
        expect(
          screen.getByLabelText(
            'The number of contacts that you have permission to email'
          )
        ).toBeInTheDocument();
        expect(
          screen.getByLabelText(
            'The number of contacts that you have permission to SMS'
          )
        ).toBeInTheDocument();
        expect(
          screen.getByLabelText(
            'The number of contacts regardless of their email permissions'
          )
        ).toBeInTheDocument();
      });
    });
  });
});
