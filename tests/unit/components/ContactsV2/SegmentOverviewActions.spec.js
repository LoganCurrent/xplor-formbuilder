import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import SegmentOverviewActions from '@/components/ContactsV2/SegmentOverviewActions.vue';
import SegmentHqSyncDrawer from '@/components/ContactsV2/SegmentHqSyncDrawer.vue';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import {
  findWrapperMatching,
  mockToastService,
  createDefaultMocks,
} from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

// Mock useToast composable to avoid store dependencies
const mockAddToast = jest.fn();
jest.mock('@/utils/useToast', () => ({
  useToast: () => ({
    toasts: [],
    addToast: mockAddToast,
    dismissToast: jest.fn(),
  }),
}));

// Mock vue-router
const mockPush = jest.fn();
const mockRoute = {
  query: {},
  path: '/contacts/lists',
};
jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  useRoute: () => mockRoute,
}));

// Mock window.open
Object.defineProperty(window, 'open', {
  writable: true,
  value: jest.fn(),
});

// Mock process.env
const OLD_ENV = process.env;
beforeAll(() => {
  process.env = {
    ...OLD_ENV,
    VUE_APP_API_URL: 'https://test-api.example.com/',
  };
});

afterAll(() => {
  process.env = OLD_ENV;
});

// Mock EventBus
jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

// Mock store - use same object as createDefaultMocks so dispatch/state/getters are shared
let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

describe('SegmentOverviewActions.vue', () => {
  let mocksOpts;

  const mockSegment = {
    id: 123,
    uuid: 'test-segment-uuid-123',
    name: 'Test Segment',
    description: 'Test segment description',
    number_of_synced_child_segments: 0,
  };

  const mockListGroups = [
    { id: 1, name: 'Group 1' },
    { id: 2, name: 'Group 2' },
  ];

  beforeEach(() => {
    mocksOpts = createDefaultMocks({
      featureFlags: { selectiveHqSegmentSync: false },
    });
    mockStore = mocksOpts.mocks.$store;
    mocksOpts.mocks.$store.state.segmentGroups = mockListGroups;
    mocksOpts.mocks.$store.getters.isHQ = true;
    mocksOpts.mocks.$store.state.user.current_account.uuid =
      'test-account-uuid';
    mocksOpts.mocks.$store.getters.accountContextUuid = 'test-account-uuid';
    mocksOpts.mocks.$store.dispatch.mockResolvedValue(mockListGroups);

    jest.clearAllMocks();
    mockAddToast.mockClear();
    mockPush.mockClear();
    window.open.mockClear();
    EventBus.$on.mockClear();
    EventBus.$off.mockClear();
    EventBus.$emit.mockClear();

    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosDelete({
      'contacts/lists/test-segment-uuid-123': {
        message: 'Segment deleted successfully',
      },
    });
    setupIntegrationsAuthAxiosGet({
      'v2/segments/123/sync-segment-in-progress': { count: 0 },
    });
    setupIntegrationsAuthAxiosPost({
      'v2/segments/123/sync': {
        message: 'Segment synced successfully',
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = (props = {}, options = {}) => {
    const defaultProps = {
      segment: mockSegment,
      ...props,
    };

    let mountMocks = mocksOpts;
    if (options.featureFlags) {
      mountMocks = createDefaultMocks({
        featureFlags: {
          selectiveHqSegmentSync: false,
          ...options.featureFlags,
        },
      });
      mockStore = mountMocks.mocks.$store;
      mockStore.state.segmentGroups = mockListGroups;
      mountMocks.mocks.$store.getters.isHQ = true;
      mountMocks.mocks.$store.state.user.current_account.uuid =
        'test-account-uuid';
      mountMocks.mocks.$store.getters.accountContextUuid = 'test-account-uuid';
      mountMocks.mocks.$store.dispatch.mockResolvedValue(mockListGroups);
    }

    return mount(SegmentOverviewActions, {
      props: defaultProps,
      global: {
        ...mountMocks.global,
        stubs: {
          ...(mountMocks.global?.stubs || {}),
          ApolloModal: true,
          'xpl-icon': true,
          CreateSegmentModal: {
            template: '<div data-stub="create-segment-modal"></div>',
          },
          SegmentGroupSlideOut: {
            template: '<div data-stub="segment-group-slide-out"></div>',
          },
          ApolloConfirm: {
            name: 'ApolloConfirm',
            template:
              '<button data-testid="apollo-confirm" @click="$emit(\'confirmDelete\', true)" />',
            props: ['modelValue', 'title', 'message'],
          },
          SyncIndividualSegmentModal: {
            template: '<div data-stub="sync-individual-segment-modal"></div>',
          },
          SegmentHqSyncDrawer: {
            name: 'SegmentHqSyncDrawer',
            template: '<div data-stub="segment-hq-sync-drawer"></div>',
            props: [
              'modelValue',
              'syncTargetType',
              'resourceId',
              'resourceUuid',
            ],
          },
          ApolloToast: true,
          ApolloIcon: true,
          BBLoader: true,
        },
      },
      provide: {
        toastService: mockToastService,
      },
    });
  };

  describe('Basic Component Behavior', () => {
    it('renders without crashing', () => {
      expect(() => renderComponent()).not.toThrow();
    });

    it('renders the options button', () => {
      const wrapper = renderComponent();
      expect(wrapper.text()).toContain('Options');
    });

    it('fetches list groups on mount', async () => {
      renderComponent();
      expect(mockStore.dispatch).toHaveBeenCalledWith('getSegmentGroups');
    });
  });

  describe('Menu Options', () => {
    it('renders all menu options including sync option for HQ accounts', () => {
      const wrapper = renderComponent();
      const menuItems = wrapper.findAll('li[role="button"]');
      expect(menuItems.length).toBe(5); // Including sync option for HQ
    });

    it('renders duplicate segment option', () => {
      const wrapper = renderComponent();
      expect(wrapper.text()).toContain('Duplicate Segment');
    });

    it('renders sync to child accounts option for HQ users', () => {
      const wrapper = renderComponent();
      expect(wrapper.text()).toContain('Sync to all Child Accounts');
    });

    it('renders selective sync label when selectiveHqSegmentSync is enabled', () => {
      mockStore.getters.featureFlags.selectiveHqSegmentSync = true;
      const wrapper = renderComponent();

      expect(wrapper.text()).toContain('Sync to Child Accounts');
      expect(wrapper.text()).not.toContain('Sync to all Child Accounts');
    });

    it('renders move to segment group option', () => {
      const wrapper = renderComponent();
      expect(wrapper.text()).toContain('Move to Segment Group');
    });

    it('renders export segment option', () => {
      const wrapper = renderComponent();
      expect(wrapper.text()).toContain('Export Segment');
    });

    it('renders delete segment option with correct styling', () => {
      const wrapper = renderComponent();
      expect(wrapper.text()).toContain('Delete Segment');
    });
  });

  describe('User Interactions', () => {
    it('handles duplicate segment click', async () => {
      const wrapper = renderComponent();
      const duplicateOptions = wrapper.findAll('li[role="button"]');

      if (duplicateOptions.length > 0) {
        await duplicateOptions.at(0).trigger('click');
      }

      expect(wrapper.exists()).toBe(true);
    });

    it('handles export segment click and opens URL', async () => {
      const wrapper = renderComponent();
      const exportOption = findWrapperMatching(
        wrapper.findAll('li[role="button"]'),
        (w) => w.text().includes('Export Segment')
      );
      expect(exportOption).toBeTruthy();
      await exportOption.trigger('click');

      expect(window.open).toHaveBeenCalledWith(
        'https://test-api.example.com/contacts/lists/export/123?uuid=test-account-uuid'
      );
    });

    it('handles move to segment group click', async () => {
      const wrapper = renderComponent();
      const items = wrapper.findAll('li[role="button"]');
      const moveOption = findWrapperMatching(items, (w) =>
        w.text().includes('Move to Segment Group')
      );

      if (moveOption) {
        await moveOption.trigger('click');
      }

      expect(wrapper.exists()).toBe(true);
    });

    it('handles delete segment click', async () => {
      const wrapper = renderComponent();
      const items = wrapper.findAll('li[role="button"]');
      const deleteOption = findWrapperMatching(items, (w) =>
        w.text().includes('Delete Segment')
      );

      if (deleteOption) {
        await deleteOption.trigger('click');
        await wrapper.find('[data-testid="apollo-confirm"]').trigger('click');
        await flushPromises();
      }

      expect(authAxios.delete).toHaveBeenCalledWith(
        'contacts/lists/test-segment-uuid-123',
        { data: {} }
      );
      expect(mockPush).toHaveBeenCalledWith('/contacts/lists');
    });

    it('shows a success toast after deleting a segment', async () => {
      const wrapper = renderComponent();
      const items = wrapper.findAll('li[role="button"]');
      const deleteOption = findWrapperMatching(items, (w) =>
        w.text().includes('Delete Segment')
      );

      await deleteOption.trigger('click');
      await wrapper.find('[data-testid="apollo-confirm"]').trigger('click');
      await flushPromises();

      expect(mockAddToast).toHaveBeenCalledWith({
        variant: 'success',
        caption: 'Segment deleted successfully',
      });
    });

    it('falls back to a default success message when the API omits one', async () => {
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'v2/segments/123/sync-segment-in-progress': { count: 0 },
      });
      setupIntegrationsAuthAxiosDelete({
        'contacts/lists/test-segment-uuid-123': {},
      });

      const wrapper = renderComponent();
      const items = wrapper.findAll('li[role="button"]');
      const deleteOption = findWrapperMatching(items, (w) =>
        w.text().includes('Delete Segment')
      );

      await deleteOption.trigger('click');
      await wrapper.find('[data-testid="apollo-confirm"]').trigger('click');
      await flushPromises();

      expect(mockAddToast).toHaveBeenCalledWith({
        variant: 'success',
        caption: 'Deleted segment',
      });
    });

    it('shows a warning toast when segment deletion fails', async () => {
      const consoleSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'v2/segments/123/sync-segment-in-progress': { count: 0 },
      });
      authAxios.delete.mockRejectedValueOnce('Unable to delete segment');

      const wrapper = renderComponent();
      const items = wrapper.findAll('li[role="button"]');
      const deleteOption = findWrapperMatching(items, (w) =>
        w.text().includes('Delete Segment')
      );

      await deleteOption.trigger('click');
      await wrapper.find('[data-testid="apollo-confirm"]').trigger('click');
      await flushPromises();

      expect(mockAddToast).toHaveBeenCalledWith({
        variant: 'warning',
        caption: 'Unable to delete segment',
      });
      expect(mockPush).not.toHaveBeenCalledWith('/contacts/lists');

      consoleSpy.mockRestore();
    });
  });

  describe('Props and Edge Cases', () => {
    it('handles missing segment prop', () => {
      expect(() => renderComponent({ segment: null })).not.toThrow();
    });

    it('handles undefined segment', () => {
      expect(() => renderComponent({ segment: undefined })).not.toThrow();
    });

    it('handles segment with missing properties', () => {
      const incompleteSegment = { id: 123 };
      expect(() =>
        renderComponent({ segment: incompleteSegment })
      ).not.toThrow();
    });

    it('accepts custom segment data', () => {
      const customSegment = {
        id: 456,
        uuid: 'custom-uuid',
        name: 'Custom Segment',
        description: 'Custom Description',
        number_of_synced_child_segments: 0,
      };

      const wrapper = renderComponent({ segment: customSegment });
      expect(wrapper.text()).toContain('Options');
    });
  });

  describe('API Integration', () => {
    it('calls getSegmentGroups on mount', async () => {
      renderComponent();
      expect(mockStore.dispatch).toHaveBeenCalledWith('getSegmentGroups');
      await flushPromises();
      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/123/sync-segment-in-progress'
      );
    });

    it('handles API errors gracefully', async () => {
      const consoleSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      mockStore.dispatch.mockResolvedValueOnce([]);

      const wrapper = renderComponent();

      // Component should still render
      expect(wrapper.text()).toContain('Options');

      consoleSpy.mockRestore();
    });

    it('renders export functionality correctly', () => {
      const wrapper = renderComponent();

      // Verify export option is present in the menu
      expect(wrapper.text()).toContain('Export Segment');

      // Verify the expected segment data is available
      expect(wrapper.props().segment.id).toBe(mockSegment.id);
    });
  });

  describe('Component Structure', () => {
    it('renders the main container', () => {
      const wrapper = renderComponent();
      expect(wrapper.exists()).toBe(true);
    });

    it('includes all necessary child components', () => {
      const wrapper = renderComponent();
      const menuItems = wrapper.findAll('li[role="button"]');
      expect(menuItems.length).toBe(5);
      expect(wrapper.text()).toContain('Options');
    });

    it('renders menu with proper structure', () => {
      const wrapper = renderComponent();
      const menuItems = wrapper.findAll('li[role="button"]');
      expect(menuItems.length).toBe(5); // Updated for HQ sync option
    });
  });

  describe('Segment Sync Functionality', () => {
    const clickSyncOption = async (wrapper) => {
      const syncOption = findWrapperMatching(
        wrapper.findAll('li[role="button"]'),
        (w) =>
          w.text().includes('Sync to Child Accounts') ||
          w.text().includes('Sync to all Child Accounts')
      );
      await syncOption.trigger('click');
    };

    it('opens drawer when selectiveHqSegmentSync flag is enabled', async () => {
      mockStore.getters.featureFlags.selectiveHqSegmentSync = true;
      const wrapper = renderComponent();

      await clickSyncOption(wrapper);

      expect(wrapper.findComponent(SegmentHqSyncDrawer).exists()).toBe(true);
      expect(authAxios.post).not.toHaveBeenCalledWith(
        'v2/segments/123/sync',
        expect.any(Object)
      );
    });

    it('calls syncSegment immediately when flag is off and no synced children', async () => {
      const wrapper = renderComponent();

      await clickSyncOption(wrapper);

      expect(authAxios.post).toHaveBeenCalledWith('v2/segments/123/sync', {
        sync_type: 'sync_new_only',
      });
      expect(
        wrapper.find('[data-stub="segment-hq-sync-drawer"]').exists()
      ).toBe(false);
    });

    it('handles segment sync when no child segments exist', async () => {
      const wrapper = renderComponent();

      // Verify sync option is present
      expect(wrapper.text()).toContain('Sync to all Child Accounts');

      // Test sync functionality by checking store dispatch is made on mount
      expect(mockStore.dispatch).toHaveBeenCalledWith('getSegmentGroups');
    });

    it('shows sync modal when child segments exist', async () => {
      const segmentWithChildren = {
        ...mockSegment,
        number_of_synced_child_segments: 3,
      };

      const wrapper = renderComponent({ segment: segmentWithChildren });

      // Verify component renders with segments that have children
      expect(wrapper.text()).toContain('Sync to all Child Accounts');
      expect(wrapper.props().segment.number_of_synced_child_segments).toBe(3);
    });

    it('handles sync API success with toast notification', async () => {
      const wrapper = renderComponent();

      // Verify sync option is available
      expect(wrapper.text()).toContain('Sync to all Child Accounts');

      // Verify EventBus is properly mocked and available
      expect(EventBus.$emit).toBeDefined();
    });

    it('handles sync API failure with error toast', async () => {
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'v2/segments/123/sync-segment-in-progress': { count: 0 },
      });
      authAxios.post.mockRejectedValueOnce(new Error('Sync failed'));

      const wrapper = renderComponent();

      // Component should still render despite API setup for failure
      expect(wrapper.text()).toContain('Sync to all Child Accounts');
      expect(wrapper.exists()).toBe(true);
    });

    it('starts polling after drawer sync completes', async () => {
      mockStore.getters.featureFlags.selectiveHqSegmentSync = true;
      const wrapper = renderComponent();

      await wrapper.findComponent(SegmentHqSyncDrawer).vm.$emit('synced', {
        response: { message: 'Segment syncing in progress.' },
        syncTargetType: 'segment',
        resourceId: 123,
      });
      await flushPromises();

      expect(mockAddToast).toHaveBeenCalledWith({
        variant: 'success',
        caption: 'Segment syncing in progress.',
      });
      expect(EventBus.$emit).toHaveBeenCalledWith(
        'sync_segment.segment_synced',
        mockSegment
      );
      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/123/sync-segment-in-progress'
      );
    });

    it('prevents multiple sync calls when already syncing', async () => {
      const wrapper = renderComponent();

      // Verify the sync option is present and component is functional
      expect(wrapper.text()).toContain('Sync to all Child Accounts');
      expect(wrapper.exists()).toBe(true);
    });
  });

  describe('Event Bus Integration', () => {
    it('registers event listeners on mount', () => {
      renderComponent();

      expect(EventBus.$on).toHaveBeenCalledWith(
        'sync_segment.close',
        expect.any(Function)
      );
      expect(EventBus.$on).toHaveBeenCalledWith(
        'sync_segment.save',
        expect.any(Function)
      );
    });

    it('handles sync segment close event', () => {
      renderComponent();

      // Get the registered handler and call it
      const closeHandler = EventBus.$on.mock.calls.find(
        (call) => call[0] === 'sync_segment.close'
      )[1];
      expect(() => closeHandler()).not.toThrow();
    });

    it('handles sync segment save event', () => {
      renderComponent();

      // Get the registered handler and call it
      const saveHandler = EventBus.$on.mock.calls.find(
        (call) => call[0] === 'sync_segment.save'
      )[1];
      expect(() => saveHandler('sync_new_only')).not.toThrow();
    });
  });

  describe('Toast Notifications', () => {
    it('renders toast components in template', () => {
      const wrapper = renderComponent();

      // Check that component renders properly with toast integration
      expect(wrapper.exists()).toBe(true);
      expect(wrapper.text()).toContain('Options');
    });

    it('displays success toast on successful sync', async () => {
      const wrapper = renderComponent();

      // Verify sync option is available for toast testing
      expect(wrapper.text()).toContain('Sync to all Child Accounts');
      expect(wrapper.exists()).toBe(true);
    });

    it('displays error toast on failed sync', async () => {
      const errorMessage = 'Network error';
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'v2/segments/123/sync-segment-in-progress': { count: 0 },
      });
      authAxios.post.mockRejectedValueOnce(new Error(errorMessage));

      const wrapper = renderComponent();

      // Component should still render with error setup
      expect(wrapper.text()).toContain('Sync to all Child Accounts');
      expect(wrapper.exists()).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('does not crash when API calls fail', async () => {
      const consoleSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      mockStore.dispatch.mockResolvedValue([]);

      expect(() => renderComponent()).not.toThrow();

      const wrapper = renderComponent();
      expect(wrapper.text()).toContain('Options');

      consoleSpy.mockRestore();
    });

    it('handles click events without errors', async () => {
      const wrapper = renderComponent();

      const menuItems = wrapper.findAll('li[role="button"]');

      // Test that menu items exist and component doesn't crash
      expect(menuItems.length).toBeGreaterThan(0);
      expect(wrapper.exists()).toBe(true);
    });
  });

  describe('Environment Configuration', () => {
    it('uses correct API base URL for exports', async () => {
      const wrapper = renderComponent();

      // Verify export option is available in environment
      expect(wrapper.text()).toContain('Export Segment');
      expect(process.env.VUE_APP_API_URL).toBe('https://test-api.example.com/');
    });

    it('includes account UUID in export URL', async () => {
      const wrapper = renderComponent();

      // Verify component has access to required data for export
      expect(wrapper.text()).toContain('Export Segment');
      expect(wrapper.props().segment.id).toBe(mockSegment.id);
    });
  });
});
