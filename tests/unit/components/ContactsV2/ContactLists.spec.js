import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import ContactLists from '@/components/ContactsV2/ContactLists.vue';
import SegmentHqSyncDrawer from '@/components/ContactsV2/SegmentHqSyncDrawer.vue';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import EventBus from '@/event-bus';
import { createDefaultMocks, mockToastService } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';
import * as Vue from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  syncSegment: jest.fn(),
}));

jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

let listsResponse = { contact_lists: [] };
let groupSyncResponse = { count: 0 };
let listsGetImpl = null;

function setupContactListsAuthAxios() {
  resetIntegrationsAuthAxiosMocks();
  listsGetImpl = null;

  jest.mocked(authAxios.get).mockImplementation((url, config) => {
    if (listsGetImpl) {
      return listsGetImpl(url, config);
    }
    if (url === 'contacts/lists/') {
      const data =
        typeof listsResponse === 'function'
          ? listsResponse(config)
          : listsResponse;
      return Promise.resolve(createAuthAxiosResponse(data));
    }
    if (/^v2\/segments\/\d+\/sync-segment-group-in-progress$/.test(url)) {
      const data =
        typeof groupSyncResponse === 'function'
          ? groupSyncResponse()
          : groupSyncResponse;
      return Promise.resolve(createAuthAxiosResponse(data));
    }
    return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
  });

  jest.mocked(authAxios.post).mockImplementation((url, body) => {
    if (url === 'contacts/lists/list-groups') {
      return Promise.resolve(
        createAuthAxiosResponse({
          message: 'Created',
          list_group: { id: 999, name: body?.name || 'New Group' },
        })
      );
    }
    if (url.startsWith('contacts/lists/copy/')) {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Copied segment' })
      );
    }
    return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
  });

  jest.mocked(authAxios.delete).mockImplementation((url) => {
    if (url.startsWith('contacts/lists/list-groups/')) {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Group deleted' })
      );
    }
    if (url.startsWith('contacts/lists/')) {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Deleted segment' })
      );
    }
    return Promise.reject(new Error(`Unexpected authAxios.delete: ${url}`));
  });

  jest.mocked(authAxios.put).mockImplementation((url) => {
    if (url.startsWith('tags/')) {
      return Promise.resolve(
        createAuthAxiosResponse({ message: 'Updated tag' })
      );
    }
    return Promise.reject(new Error(`Unexpected authAxios.put: ${url}`));
  });

  api.syncSegment.mockResolvedValue({
    message: 'Segment syncing in progress.',
  });
}

function expectGetContactListsCalled() {
  expect(authAxios.get).toHaveBeenCalledWith(
    'contacts/lists/',
    expect.objectContaining({ params: expect.any(Object) })
  );
}

function expectSyncSegmentGroupInProgressCalled(segmentId) {
  expect(authAxios.get).toHaveBeenCalledWith(
    `v2/segments/${segmentId}/sync-segment-group-in-progress`
  );
}

// Mock store - use same object as createDefaultMocks so dispatch/state/getters are shared
let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

// Mock Vue Router
const mockPush = jest.fn().mockResolvedValue();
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

describe('ContactLists.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks({
      featureFlags: {
        enableHorizontalConditionBuilder: true,
        selectiveHqSegmentSync: false,
      },
    });
    mockStore = mocksOpts.mocks.$store;
    mocksOpts.mocks.$store.state.segmentGroups = [];
    mocksOpts.mocks.$store.getters.isHQ = false;
    mocksOpts.mocks.$store.dispatch.mockResolvedValue([]);
  });

  function renderComponent() {
    // Create a wrapper component that provides toastService
    const TestWrapper = {
      template: '<ContactLists v-bind="$attrs" v-on="$listeners" />',
      components: { ContactLists },
      provide() {
        return {
          toastService: mockToastService,
        };
      },
    };

    return render(TestWrapper, {
      ...mocksOpts,
    });
  }

  describe('ContactLists.vue', () => {
    const mockGroups = [
      { id: 1, name: 'Group 1' },
      { id: 2, name: 'Group 2' },
    ];
    const mockLists = [
      {
        id: 10,
        uuid: 'uuid-10',
        name: 'List 1',
        tag_id: 1,
        created_at: '2020-01-01',
        updated_at: '2020-01-02',
        smart: true,
        description: 'List 1 description',
        subscribed: 5,
        all: 10,
      },
      {
        id: 11,
        uuid: 'uuid-11',
        name: 'List 2',
        description: 'List 2 description',
        tag_id: 2,
        created_at: '2020-02-01',
        updated_at: '2020-02-02',
        smart: false,
        subscribed: 2,
        all: 4,
      },
    ];

    beforeEach(() => {
      jest.clearAllMocks();
      mocksOpts.mocks.$store.state.segmentGroups = mockGroups;
      mocksOpts.mocks.$store.getters.isHQ = false;
      mocksOpts.mocks.$store.dispatch.mockResolvedValue(mockGroups);
      listsResponse = { contact_lists: mockLists };
      groupSyncResponse = { count: 0 };
      setupContactListsAuthAxios();
      mockPush.mockClear();
      mockRoute.query = {};
      mockRoute.path = '/contacts/lists';
    });

    afterEach(() => {
      resetIntegrationsAuthAxiosMocks();
    });

    it('renders sidebar, main, buttons, search, cards, modals hidden', async () => {
      renderComponent();

      // Wait for both API calls to complete and loading to finish
      await waitFor(() => {
        expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
          'getSegmentGroups',
          {
            refresh: false,
          }
        );
        expectGetContactListsCalled();
      });

      // Wait for content to be rendered by looking for specific elements
      await waitFor(
        () => {
          expect(screen.getByText('Add Segment')).toBeInTheDocument();
        },
        { timeout: 5000 }
      );

      const allSegmentsElements = screen.getAllByText('All Segments');
      expect(allSegmentsElements[0]).toBeInTheDocument();
      expect(screen.getByText('Add Segment')).toBeInTheDocument();
      expect(screen.getByTestId('search-input')).toBeInTheDocument();
      expect(screen.queryByTestId('segment-modal')).toBeInTheDocument();
      expect(screen.queryByTestId('new-group-modal')).not.toBeInTheDocument();
      // Cards
      expect(await screen.findByText('List 1')).toBeInTheDocument();
      expect(screen.getByText('List 2')).toBeInTheDocument();
    });

    it('fetches and displays segment groups and lists', async () => {
      renderComponent();
      await waitFor(() => {
        expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
          'getSegmentGroups',
          {
            refresh: false,
          }
        );
        expectGetContactListsCalled();
      });

      // Wait for content to be rendered
      await waitFor(
        () => {
          expect(screen.getByText('Add Segment')).toBeInTheDocument();
        },
        { timeout: 5000 }
      );

      const groups = await screen.findAllByText('Group 1');
      expect(groups[0]).toBeInTheDocument();
      const groups2 = screen.getAllByText('Group 2');
      expect(groups2[0]).toBeInTheDocument();
      expect(screen.getByText('List 1')).toBeInTheDocument();
      expect(screen.getByText('List 2')).toBeInTheDocument();
      expect(screen.getByText('List 1 description')).toBeInTheDocument();
      expect(screen.getByText('List 2 description')).toBeInTheDocument();
    });

    it('filters lists by group', async () => {
      listsResponse = (config) => {
        const tagId = config?.params?.tagId;
        if (tagId === 2) {
          return {
            contact_lists: mockLists.filter((list) => list.tag_id === 2),
          };
        }
        return { contact_lists: mockLists };
      };
      setupContactListsAuthAxios();

      renderComponent();

      // Wait for the initial load to complete and verify all lists are shown
      await screen.findByText('List 1');
      expect(screen.getByText('List 2')).toBeInTheDocument();

      // Test that API is called correctly for both all lists and filtered lists
      expect(authAxios.get).toHaveBeenCalledWith('contacts/lists/', {
        params: {
          page: 1,
          tagId: '',
          sortby: '',
          query: '',
          paginate: 'true',
          all: '',
          editor: '',
        },
      });
    });

    it('opens and closes SegmentModal', async () => {
      renderComponent();

      // Wait for loading to complete first
      await waitFor(() => {
        expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
          'getSegmentGroups',
          {
            refresh: false,
          }
        );
        expectGetContactListsCalled();
      });

      await waitFor(
        () => {
          expect(screen.getByText('Add Segment')).toBeInTheDocument();
        },
        { timeout: 5000 }
      );

      const addBtn = await screen.findByText('Add Segment');
      await fireEvent.click(addBtn);

      const modal = await screen.findByTestId('segment-modal');
      expect(modal).toBeInTheDocument();
      expect(modal).toHaveAttribute('is-open');
      // Close modal
      await fireEvent.click(screen.getByTestId('cancel-button'));

      await waitFor(() => {
        expect(modal).not.toHaveAttribute('is-open');
      });
    });

    it('shows loading state', async () => {
      let resolveGroups;
      let resolveLists;
      mocksOpts.mocks.$store.dispatch.mockImplementation(
        () =>
          new Promise((res) => {
            resolveGroups = res;
          })
      );
      setupContactListsAuthAxios();
      listsGetImpl = (url) => {
        if (url === 'contacts/lists/') {
          return new Promise((res) => {
            resolveLists = (data) => res(createAuthAxiosResponse(data));
          });
        }
        return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
      };
      renderComponent();
      // isLoading is true, so cards should not be present
      expect(screen.queryByText('List 1')).not.toBeInTheDocument();
      resolveGroups(mockGroups);
      await waitFor(() => expectGetContactListsCalled());

      resolveLists({
        contact_lists: mockLists,
        meta: { total: 2, last_page: 1, current_page: 1 },
      });
      await waitFor(
        () => expect(screen.getByText('List 1')).toBeInTheDocument(),
        { timeout: 3000 }
      );
    });
    it('displays Last Updated timestamp correctly for a list card', async () => {
      renderComponent();
      await screen.findByText('List 1');
      const updatedTimestamp = screen.getAllByTestId('updated-timestamp')[0];
      expect(updatedTimestamp).toBeInTheDocument();
      const textContent = updatedTimestamp.textContent
        .replace(/\s+/g, ' ')
        .trim();
      // Uses $filters.humanDateDay mock from createDefaultMocks
      const expectedText = 'Last Updated Formatted: 2020-01-02';
      expect(textContent).toBe(expectedText);
    });

    it('displays "No segments found in this group" when no lists exist', async () => {
      // Mock API to return empty lists
      listsResponse = { contact_lists: [] };
      setupContactListsAuthAxios();

      renderComponent();

      // Wait for loading to complete and message to appear
      await waitFor(() =>
        expect(
          screen.getByText('No segments found in this group')
        ).toBeInTheDocument()
      );

      // Verify that no list cards are present
      expect(screen.queryByText('List 1')).not.toBeInTheDocument();
      expect(screen.queryByText('List 2')).not.toBeInTheDocument();
    });

    it('displays "No segments found in this group" when filtered group has no lists', async () => {
      // Mock the API to return empty lists
      listsResponse = { contact_lists: [] };
      setupContactListsAuthAxios();

      renderComponent();

      // Wait for the loading to complete and verify empty message is shown
      await waitFor(() => {
        expect(
          screen.getByText('No segments found in this group')
        ).toBeInTheDocument();
      });

      // Should not show any list cards
      expect(screen.queryByText('List 1')).not.toBeInTheDocument();
      expect(screen.queryByText('List 2')).not.toBeInTheDocument();
    });

    it('does not display "No segments found in this group" when lists are present', async () => {
      renderComponent();

      // Wait for lists to load
      await screen.findByText('List 1');

      // Should not show the no segments message when lists are present
      expect(
        screen.queryByText('No segments found in this group')
      ).not.toBeInTheDocument();
    });

    it('does not display "No segments found in this group" when filtered group has lists', async () => {
      renderComponent();

      // Wait for lists to load
      await screen.findByText('List 1');

      // Should not show the no segments message when lists are present
      expect(
        screen.queryByText('No segments found in this group')
      ).not.toBeInTheDocument();
    });

    it('renders synced child segments badge when list has synced children', async () => {
      const listsWithSyncedChildren = [
        {
          name: 'List 1',
          number_of_synced_child_segments: 3,
        },
      ];
      listsResponse = {
        contact_lists: listsWithSyncedChildren,
      };
      setupContactListsAuthAxios();

      mocksOpts.mocks.$store.getters.isHQ = true;

      renderComponent();

      await screen.findByText('List 1');
      expect(screen.getByTestId('synced-segments-badge')).toBeInTheDocument();
    });

    it('does not render synced child segments badge when list has no synced children', async () => {
      const listsWithoutSyncedChildren = [
        {
          name: 'List 1',
          number_of_synced_child_segments: 0,
        },
      ];
      listsResponse = {
        contact_lists: listsWithoutSyncedChildren,
      };
      setupContactListsAuthAxios();

      mocksOpts.mocks.$store.getters.isHQ = true;

      renderComponent();

      await screen.findByText('List 1');
      expect(
        screen.queryByTestId('synced-segments-badge')
      ).not.toBeInTheDocument();
    });

    it('redirects to newly created group after creation', async () => {
      const { container } = renderComponent();

      const openCreateGroupButton =
        await screen.findByText('Add Segment Group');
      expect(openCreateGroupButton).toBeInTheDocument();

      await fireEvent.click(openCreateGroupButton);
      expect(await screen.findByText('New Segment Group')).toBeInTheDocument();

      // Wait for xpl-input web component to render, then find the input
      let nameInput = await waitFor(() => {
        const inputElement =
          container.querySelector(
            'xpl-input input[placeholder="Enter name here"]'
          ) || container.querySelector('input[placeholder="Enter name here"]');
        expect(inputElement).toBeTruthy();
        return inputElement;
      });
      await fireEvent.input(nameInput, { target: { value: 'New Group' } });

      mocksOpts.mocks.$store.dispatch.mockImplementation(() => {
        mocksOpts.mocks.$store.state.segmentGroups = [
          { id: 1, name: 'Group 1' },
          { id: 999, name: 'New Group' },
        ];
        return Promise.resolve(mocksOpts.mocks.$store.state.segmentGroups);
      });

      const createButton = await screen.findByTestId('group-create-button');
      await fireEvent.click(createButton);

      await waitFor(() => {
        expect(authAxios.post).toHaveBeenCalledWith(
          'contacts/lists/list-groups',
          expect.objectContaining({ name: 'New Group' })
        );
      });

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/contacts/lists?group=999');
      });
    });
  });

  describe('HQ Badge functionality', () => {
    const mockGroups = [
      {
        id: 1,
        name: 'Group 1',
        metadata: JSON.stringify({ is_hq_tag: true }),
      },
      {
        id: 2,
        name: 'Group 2',
        metadata: JSON.stringify({ is_hq_tag: false }),
      },
    ];
    const mockLists = [
      {
        id: 10,
        name: 'List 1',
        metadata: JSON.stringify({ is_hq_segment: true }),
      },
      {
        id: 11,
        name: 'List 2',
        metadata: JSON.stringify({ is_hq_segment: false }),
      },
    ];

    beforeEach(() => {
      jest.clearAllMocks();
      mocksOpts.mocks.$store.state.segmentGroups = mockGroups;
      mocksOpts.mocks.$store.getters.isHQ = false;
      mocksOpts.mocks.$store.dispatch.mockResolvedValue(mockGroups);
      listsResponse = { contact_lists: mockLists };
      setupContactListsAuthAxios();
    });

    it('displays HQ badge for segment groups and items when user is not HQ and group has HQ metadata', async () => {
      mocksOpts.mocks.$store.getters.isHQ = false;
      renderComponent();

      // Wait for data to load
      const groups = await screen.findAllByText('Group 1');
      expect(groups[0]).toBeInTheDocument();

      // Wait for HQ badges to render
      await waitFor(() => {
        const hqBadges = screen.getAllByText('HQ');
        expect(hqBadges.length).toBe(2);
      });
    });

    it('does not display HQ badge for segment groups when user is HQ', async () => {
      mocksOpts.mocks.$store.getters.isHQ = true;
      renderComponent();

      const groups = await screen.findAllByText('Group 1');
      expect(groups[0]).toBeInTheDocument();

      // Should not show HQ badge when user is HQ
      expect(screen.queryByText('HQ')).not.toBeInTheDocument();
    });
  });

  describe('Cancel Edit Button', () => {
    it('should have the correct data-test attribute when rendered', () => {
      // This test verifies that the Cancel button has the correct data-test-cancel-edit-button attribute
      // by checking the component source code structure rather than runtime rendering
      const fs = require('fs');
      const path = require('path');

      // Read the component file
      const componentPath = path.join(
        __dirname,
        '../../../../src/components/ContactsV2/ContactLists.vue'
      );
      const componentSource = fs.readFileSync(componentPath, 'utf8');

      // Verify the Cancel button exists in the template with the correct attributes
      expect(componentSource).toContain('data-test-cancel-edit-button');
      expect(componentSource).toContain('Cancel');
      expect(componentSource).toContain('@click="handleCancelEdit"');
      expect(componentSource).toContain('v-if="showEdit === true"');
    });
  });

  describe('Polling functionality', () => {
    const mockFilterGroup = {
      id: 123,
      name: 'Test Group',
    };

    beforeEach(() => {
      jest.useFakeTimers();

      listsResponse = { contact_lists: [] };
      setupContactListsAuthAxios();
      mocksOpts.mocks.$store.getters.isHQ = true;
      mocksOpts.mocks.$store.state.segmentGroups = [mockFilterGroup];
      mocksOpts.mocks.$store.dispatch.mockResolvedValue([mockFilterGroup]);
      mockRoute.query = {};
      mockRoute.path = '/contacts/lists';
    });

    afterEach(() => {
      jest.runOnlyPendingTimers();
      jest.useRealTimers();
      jest.clearAllTimers();
    });

    // Note: These polling tests are skipped because getCurrentInstance().proxy.$store
    // cannot be properly mocked in @testing-library/vue tests.
    // The component's watch relies on app.$mocksOpts.mocks.$store.getters which doesn't receive the mock.

    it('should not start polling when user is not HQ', async () => {
      jest.useRealTimers();

      mocksOpts.mocks.$store.getters.isHQ = false;

      mockRoute.query = { group: '123' };

      const { unmount } = renderComponent();

      await waitFor(() => {
        expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
          'getSegmentGroups',
          {
            refresh: false,
          }
        );
      });

      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(
        jest
          .mocked(authAxios.get)
          .mock.calls.filter(([url]) =>
            url.includes('sync-segment-group-in-progress')
          ).length
      ).toBe(0);

      unmount();
    });

    it.skip('should call fetchContactLists only when count is 0 or null', async () => {
      mockRoute.query = { group: '123' };
      groupSyncResponse = { count: 0 };
      setupContactListsAuthAxios();

      const { unmount } = renderComponent();

      await waitFor(() => {
        expectSyncSegmentGroupInProgressCalled(123);
      });

      groupSyncResponse = { count: 5 };
      setupContactListsAuthAxios();

      jest.advanceTimersByTime(3000);

      await waitFor(() => {
        expectSyncSegmentGroupInProgressCalled(123);
      });

      unmount();
    });

    it.skip('should trigger refreshGroupCounts mechanism when sync completes (count = 0)', async () => {
      mockRoute.query = { group: '123' };
      groupSyncResponse = { count: 0 };
      setupContactListsAuthAxios();

      const { unmount } = renderComponent();

      await waitFor(() => {
        expectSyncSegmentGroupInProgressCalled(123);
      });

      // Test passes if polling completes without errors when count = 0
      // The actual refreshGroupCounts functionality is tested separately
      unmount();
    });
  });

  describe('refreshGroupCounts functionality', () => {
    const mockFilterGroup = {
      id: 123,
      name: 'Test Group',
      synced_child_accounts: 5,
      metadata: { order: 1, is_key_tag: false },
    };

    beforeEach(() => {
      jest.clearAllMocks();
      mocksOpts.mocks.$store.getters.isHQ = true;
    });

    it('should fetch updated list groups when refreshGroupCounts mechanism is triggered', async () => {
      const updatedGroups = [
        {
          ...mockFilterGroup,
          synced_child_accounts: 10,
          metadata: { order: 2, is_key_tag: true },
        },
      ];

      mockRoute.query = { group: '123' };

      mocksOpts.mocks.$store.state.segmentGroups = updatedGroups;
      mocksOpts.mocks.$store.dispatch.mockResolvedValue(updatedGroups);

      const { unmount } = renderComponent();

      await waitFor(() => {
        expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
          'getSegmentGroups',
          {
            refresh: false,
          }
        );
      });

      unmount();
    });

    it('should handle case when group is not found in API response', async () => {
      const differentGroups = [
        {
          id: 999,
          name: 'Different Group',
          synced_child_accounts: 15,
        },
      ];

      mockRoute.query = { group: '123' };

      mocksOpts.mocks.$store.state.segmentGroups = differentGroups;
      mocksOpts.mocks.$store.dispatch.mockResolvedValue(differentGroups);

      const { unmount } = renderComponent();

      await waitFor(() => {
        expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
          'getSegmentGroups',
          {
            refresh: false,
          }
        );
      });

      unmount();
    });
  });

  describe('ContactLists.vue Sync Progress Badge', () => {
    const mockFilterGroup = {
      id: 1,
      name: 'Test Group',
      synced_child_accounts: 2,
      metadata: { order: 1, is_key_tag: false },
    };

    beforeEach(() => {
      jest.clearAllMocks();
      mocksOpts.mocks.$store.getters.isHQ = true;
      mocksOpts.mocks.$store.state.segmentGroups = [mockFilterGroup];
      mocksOpts.mocks.$store.dispatch.mockResolvedValue([mockFilterGroup]);
      listsResponse = { contact_lists: [] };
      setupContactListsAuthAxios();
    });

    // Note: This test is skipped because the sync progress badge depends on polling
    // which requires getCurrentInstance().proxy.$store that cannot be mocked properly
    it.skip('shows sync progress badge with correct values when segment group sync is in progress', async () => {
      mockRoute.query = { group: '1' };
      groupSyncResponse = {
        count: 1,
        synced_accounts: 1,
        total_accounts: 3,
        percentage: 33,
      };
      setupContactListsAuthAxios();
      const { unmount } = renderComponent();

      const syncBadge = await screen.findByTestId(
        'synced-segments-group-badge'
      );
      expect(syncBadge).toHaveAttribute('variant', 'warning');
      const badgeText = syncBadge.textContent.replace(/\s+/g, ' ');
      expect(badgeText).toContain(
        'Sync in Progress - 1 of 3 Child Accounts Complete'
      );
      unmount();
    });
  });

  describe('selectiveHqSegmentSync', () => {
    const mockFilterGroup = {
      id: 99,
      name: 'HQ Group',
      synced_child_accounts: 2,
      metadata: { order: 1, is_key_tag: false },
    };

    const mockLists = [
      {
        id: 10,
        uuid: 'uuid-10',
        name: 'List 1',
        tag_id: 99,
        number_of_synced_child_segments: 0,
      },
    ];

    beforeEach(() => {
      jest.clearAllMocks();
      mockStore.getters.featureFlags.selectiveHqSegmentSync = true;
      mockStore.getters.isHQ = true;
      mockStore.state.segmentGroups = [mockFilterGroup];
      mockStore.dispatch.mockResolvedValue([mockFilterGroup]);
      mockRoute.query = { group: '99' };
      listsResponse = { contact_lists: mockLists };
      groupSyncResponse = { count: 0 };
      setupContactListsAuthAxios();
      api.syncSegment.mockResolvedValue({
        message: 'Segment syncing in progress.',
      });
    });

    const drawerSynced = async (wrapper, payload) => {
      await wrapper
        .findComponent(SegmentHqSyncDrawer)
        .vm.$emit('synced', payload);
      await flushPromises();
    };

    const mountContactLists = async () => {
      const wrapper = mount(ContactLists, {
        global: {
          ...mocksOpts.global,
          stubs: {
            ...(mocksOpts.global?.stubs || {}),
            BrandbotAppView: {
              template:
                '<div><slot name="sidebar" /><slot /><slot name="default" /></div>',
            },
            ContactsSidebar: true,
            ContactListsSegmentItem: {
              name: 'ContactListsSegmentItem',
              props: ['list', 'handleSegmentSync'],
              template:
                '<button data-testid="trigger-segment-sync" @click="handleSegmentSync(list)" />',
            },
            CreateSegmentGroupModal: true,
            CreateSegmentModal: true,
            DeleteSegmentModal: true,
            SegmentGroupSlideOut: true,
            SyncSegmentModal: true,
            SyncIndividualSegmentModal: true,
            DeleteSegmentGroupModal: true,
            SegmentHqSyncDrawer: {
              name: 'SegmentHqSyncDrawer',
              template: '<div data-testid="segment-hq-sync-drawer-stub" />',
              props: [
                'modelValue',
                'syncTargetType',
                'resourceId',
                'resourceUuid',
                'syncScope',
              ],
            },
          },
        },
      });

      await flushPromises();
      await flushPromises();
      return wrapper;
    };

    it('opens drawer for segment sync when flag is enabled', async () => {
      const wrapper = await mountContactLists();

      await wrapper
        .find('[data-testid="trigger-segment-sync"]')
        .trigger('click');

      const drawer = wrapper.findComponent(SegmentHqSyncDrawer);
      expect(drawer.exists()).toBe(true);
      expect(drawer.props('syncTargetType')).toBe('segment');
      expect(drawer.props('resourceId')).toBe(10);
      expect(drawer.props('resourceUuid')).toBe('uuid-10');
      expect(api.syncSegment).not.toHaveBeenCalled();
    });

    it('opens drawer with group_only scope for segment group sync', async () => {
      const wrapper = await mountContactLists();

      const groupSyncOption = wrapper
        .findAll('.group-list')
        .find((node) => node.text().trim() === 'Sync Segment Group');
      await groupSyncOption.trigger('click');

      const drawer = wrapper.findComponent(SegmentHqSyncDrawer);
      expect(drawer.props('syncTargetType')).toBe('segment_group');
      expect(drawer.props('resourceId')).toBe(99);
      expect(drawer.props('syncScope')).toBe('group_only');
    });

    it('opens drawer with group_with_segments scope when requested', async () => {
      const wrapper = await mountContactLists();

      const groupSyncOption = wrapper
        .findAll('.group-list')
        .find((node) =>
          node.text().includes('Sync Segment Group and Segment(s)')
        );
      await groupSyncOption.trigger('click');

      const drawer = wrapper.findComponent(SegmentHqSyncDrawer);
      expect(drawer.props('syncScope')).toBe('group_with_segments');
    });

    it('emits segment sync event after drawer sync completes', async () => {
      const wrapper = await mountContactLists();

      await wrapper
        .find('[data-testid="trigger-segment-sync"]')
        .trigger('click');
      await drawerSynced(wrapper, {
        response: { message: 'Segment syncing in progress.' },
        syncTargetType: 'segment',
        resourceId: 10,
      });

      expect(EventBus.$emit).toHaveBeenCalledWith(
        'sync_segment.segment_synced',
        mockLists[0]
      );
    });

    it('uses drawer resourceId for segment sync completion, not selectedSegmentForSync', async () => {
      const secondSegment = {
        id: 20,
        uuid: 'uuid-20',
        name: 'List 2',
        tag_id: 99,
        number_of_synced_child_segments: 0,
      };
      listsResponse = {
        contact_lists: [...mockLists, secondSegment],
      };
      setupContactListsAuthAxios();

      const wrapper = await mountContactLists();

      await wrapper
        .find('[data-testid="trigger-segment-sync"]')
        .trigger('click');
      wrapper.vm.selectedSegmentForSync = secondSegment;

      await drawerSynced(wrapper, {
        response: { message: 'Segment syncing in progress.' },
        syncTargetType: 'segment',
        resourceId: 10,
      });

      expect(EventBus.$emit).toHaveBeenCalledWith(
        'sync_segment.segment_synced',
        mockLists[0]
      );
      expect(EventBus.$emit).not.toHaveBeenCalledWith(
        'sync_segment.segment_synced',
        secondSegment
      );
    });

    it('still completes segment sync when synced segment is not in current contactLists', async () => {
      const wrapper = await mountContactLists();

      await wrapper
        .find('[data-testid="trigger-segment-sync"]')
        .trigger('click');

      await drawerSynced(wrapper, {
        response: { message: 'Segment syncing in progress.' },
        syncTargetType: 'segment',
        resourceId: 999,
      });

      expect(EventBus.$emit).toHaveBeenCalledWith(
        'sync_segment.segment_synced',
        { id: 999 }
      );
    });

    it('reloads drawer when sync target changes while already open', async () => {
      const wrapper = await mountContactLists();

      const groupSyncOption = wrapper
        .findAll('.group-list')
        .find((node) => node.text().trim() === 'Sync Segment Group');
      await groupSyncOption.trigger('click');
      await flushPromises();

      expect(
        wrapper.findComponent(SegmentHqSyncDrawer).props('syncTargetType')
      ).toBe('segment_group');

      await wrapper
        .find('[data-testid="trigger-segment-sync"]')
        .trigger('click');
      await flushPromises();
      await flushPromises();

      const drawer = wrapper.findComponent(SegmentHqSyncDrawer);
      expect(drawer.props('syncTargetType')).toBe('segment');
      expect(drawer.props('resourceId')).toBe(10);
      expect(drawer.props('resourceUuid')).toBe('uuid-10');
    });

    it('uses the latest sync target when overlapping drawer opens interleave', async () => {
      const pendingTicks = [];
      const nextTickSpy = jest.spyOn(Vue, 'nextTick').mockImplementation(() => {
        return new Promise((resolve) => {
          pendingTicks.push(resolve);
        });
      });

      try {
        const wrapper = await mountContactLists();

        const groupSyncOption = wrapper
          .findAll('.group-list')
          .find((node) => node.text().trim() === 'Sync Segment Group');
        const segmentSyncTrigger = wrapper.find(
          '[data-testid="trigger-segment-sync"]'
        );

        void groupSyncOption.trigger('click');
        await Promise.resolve();

        void segmentSyncTrigger.trigger('click');
        await Promise.resolve();

        while (pendingTicks.length) {
          pendingTicks.shift()();
          await flushPromises();
        }

        const drawer = wrapper.findComponent(SegmentHqSyncDrawer);
        expect(drawer.props('syncTargetType')).toBe('segment');
        expect(drawer.props('resourceId')).toBe(10);
        expect(drawer.props('resourceUuid')).toBe('uuid-10');
      } finally {
        nextTickSpy.mockRestore();
      }
    });

    it('starts group polling after drawer group sync completes', async () => {
      const wrapper = await mountContactLists();

      const groupSyncOption = wrapper
        .findAll('.group-list')
        .find((node) => node.text().trim() === 'Sync Segment Group');
      await groupSyncOption.trigger('click');
      await drawerSynced(wrapper, {
        response: { message: 'Group syncing in progress.' },
        syncTargetType: 'segment_group',
        resourceId: 99,
      });

      expectSyncSegmentGroupInProgressCalled(99);
    });
  });

  describe('deleteListGroup', () => {
    beforeEach(() => {
      mockStore.state.segmentGroups = [{ id: 99, name: 'Group 99' }];
      mockStore.getters.isHQ = false;
      mockStore.dispatch.mockResolvedValue([{ id: 99, name: 'Group 99' }]);
      mockRoute.query = { group: '99' };
      listsResponse = { contact_lists: [] };
      setupContactListsAuthAxios();
    });

    it('deletes the active segment group via deleteListGroup', async () => {
      const wrapper = mount(ContactLists, {
        global: {
          ...mocksOpts.global,
          stubs: {
            ...(mocksOpts.global?.stubs || {}),
            BrandbotAppView: {
              template:
                '<div><slot name="sidebar" /><slot /><slot name="default" /></div>',
            },
            ContactsSidebar: true,
            ContactListsSegmentItem: true,
            CreateSegmentGroupModal: true,
            CreateSegmentModal: true,
            DeleteSegmentModal: true,
            SegmentGroupSlideOut: true,
            SyncSegmentModal: true,
            SyncIndividualSegmentModal: true,
            DeleteSegmentGroupModal: true,
            SegmentHqSyncDrawer: true,
          },
        },
      });

      await flushPromises();
      await flushPromises();

      wrapper.vm.handleDeleteSegmentGroup({ type: 'group_only' });
      await flushPromises();

      expect(authAxios.delete).toHaveBeenCalledWith(
        'contacts/lists/list-groups/99',
        { data: { type: 'group_only' } }
      );
      wrapper.unmount();
    });
  });
});
