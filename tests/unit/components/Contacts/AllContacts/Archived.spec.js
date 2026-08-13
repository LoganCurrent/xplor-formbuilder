import { render, screen, waitFor } from '@testing-library/vue';
import { shallowMount, mount } from '@vue/test-utils';
import userEvent from '@testing-library/user-event';
import authAxios from '@/api/AuthAxios';
import Archived from '@/components/Contacts/AllContacts/Archived.vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => {
  const mockEventBus = {
    $emit: jest.fn(),
    $on: jest.fn(),
    $off: jest.fn(),
  };
  return {
    __esModule: true,
    default: mockEventBus,
  };
});

describe('Archived.vue', () => {
  let mocksOpts;
  let wrapper;

  const DEFAULT_STUBS = [
    'router-link',
    'BrandbotTable',
    'BrandbotTableColumn',
    'ApolloPagination',
    'PollingProgress',
  ];

  const getMockContacts = () => ({
    contacts: {
      data: [
        {
          id: 1,
          uuid: 'uuid-1',
          email: 'test1@example.com',
          fullname: 'Test User 1',
          source: 'form',
          created_at: '2024-01-01T00:00:00Z',
          unsubscribed_sms_at: null,
          unsubscribed_at: null,
        },
        {
          id: 2,
          uuid: 'uuid-2',
          email: 'test2@example.com',
          fullname: 'Test User 2',
          source: 'manual',
          created_at: '2024-01-02T00:00:00Z',
          unsubscribed_sms_at: '2024-01-03T00:00:00Z',
          unsubscribed_at: null,
        },
        {
          id: 3,
          uuid: 'uuid-3',
          email: 'test3@example.com',
          fullname: 'Test User 3',
          source: 'import',
          created_at: '2024-01-03T00:00:00Z',
          unsubscribed_sms_at: null,
          unsubscribed_at: '2024-01-04T00:00:00Z',
        },
      ],
      current_page: 1,
      last_page: 1,
      per_page: 10,
      total: 3,
    },
  });

  const createStatusResponse = (
    processingCount = 0,
    failedCount = 0,
    processing = {},
    failed = {}
  ) => ({
    processing_count: processingCount,
    failed_count: failedCount,
    processing,
    failed,
  });

  const createPollingStatus = (
    total = [],
    success = [],
    failed = [],
    completedAt = null
  ) => ({
    success,
    failed,
    total,
    completed_at: completedAt,
  });

  const createShallowWrapper = (props = {}, options = {}) => {
    return shallowMount(Archived, {
      propsData: { count: 3, ...props },
      ...mocksOpts,
      stubs: options.stubs || DEFAULT_STUBS,
      ...options,
    });
  };

  const createWrapper = (props = {}, options = {}) => {
    const stubs = options.stubs || DEFAULT_STUBS;
    return mount(Archived, {
      propsData: { count: 3, ...props },
      ...mocksOpts,
      stubs: Array.isArray(stubs) ? stubs : stubs,
      ...options,
    });
  };

  const setupWrapperWithData = (wrapper, data = {}) => {
    wrapper.setData({
      contacts: getMockContacts().contacts,
      ...data,
    });
    return wrapper;
  };

  const renderComponent = (props = {}) => {
    wrapper = render(Archived, {
      props: {
        count: 3,
        ...props,
      },
      ...mocksOpts,
      stubs: ['router-link'],
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/': getMockContacts(),
      'contacts/unarchive-status': createStatusResponse(),
    });
    setupIntegrationsAuthAxiosPost({
      'contacts/unarchive': { message: 'Contact unarchived', count: 1 },
    });

    const EventBus = require('@/event-bus').default;
    EventBus.$emit.mockClear();
    EventBus.$on.mockClear();
    EventBus.$off.mockClear();

    mocksOpts = createDefaultMocks();
    mocksOpts.global.mocks.$filters.prettyNumber = jest.fn(
      (num) => num?.toString() || '0'
    );
    mocksOpts.global.mocks.$filters.maskEmail = jest.fn(
      (email, name) => email || name
    );
    mocksOpts.global.mocks.$filters.contactSource = jest.fn(
      (source) => source || 'Unknown'
    );

    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    jest.useRealTimers();
    jest.clearAllTimers();
  });

  describe('Component initialization', () => {
    it('should render correctly with initial data', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Archived Contacts')).toBeInTheDocument();
      });

      expect(screen.getByText('All archived contacts')).toBeInTheDocument();
      expect(authAxios.get).toHaveBeenCalledWith('contacts/', {
        params: { page: 1, filter: 'archived', sort: '', query: '' },
      });
    });

    it('should display the count prop correctly', async () => {
      renderComponent({ count: 42 });

      await waitFor(() => {
        expect(screen.getByText(/42/)).toBeInTheDocument();
      });
    });

    it('should fetch archived contacts on mount', async () => {
      renderComponent();

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith('contacts/', {
        params: { page: 1, filter: 'archived', sort: '', query: '' },
      });
      });
    });

    it('should display contacts in the table', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
        expect(screen.getByText('Test User 2')).toBeInTheDocument();
        expect(screen.getByText('Test User 3')).toBeInTheDocument();
      });
    });
  });

  describe('Search functionality', () => {
    it('should display search input', async () => {
      renderComponent();

      await waitFor(() => {
        const searchInput = screen.getByPlaceholderText('Search');
        expect(searchInput).toBeInTheDocument();
      });
    });

    it('should call searchContacts when query changes', async () => {
      jest.useFakeTimers();
      const user = userEvent.setup({ delay: null });

      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      const searchInput = screen.getByPlaceholderText('Search');
      await user.type(searchInput, 'test');

      jest.advanceTimersByTime(1000);
      await flushPromises();

      await waitFor(() => {
        expect(authAxios.get).toHaveBeenCalledWith('contacts/', {
          params: { query: 'test', filter: 'archived', include_mobile_phone: undefined },
        });
      });

      jest.useRealTimers();
    });

    it('should handle search error', async () => {
      jest.useFakeTimers();
      const user = userEvent.setup({ delay: null });

      const errorMessage = 'Search failed';
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Test User 1')).toBeInTheDocument();
      });

      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'contacts/unarchive-status') {
          return Promise.resolve(createAuthAxiosResponse(createStatusResponse()));
        }
        return Promise.reject({ message: errorMessage });
      });

      const searchInput = screen.getByPlaceholderText('Search');
      await user.type(searchInput, 'test');

      jest.advanceTimersByTime(1000);
      await flushPromises();

      await waitFor(() => {
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'error',
          message: { message: errorMessage },
        });
      });

      jest.useRealTimers();
    });
  });

  describe('Pagination', () => {
    it('should display pagination when contacts exist', async () => {
      const shallowWrapper = createShallowWrapper();
      setupWrapperWithData(shallowWrapper);
      await nextTick();

      expect(shallowWrapper.vm.contacts.data).toHaveLength(3);
      expect(shallowWrapper.vm.contacts.total).toBe(3);
    });

    it('should handle page change', async () => {
      const mockContactsPage2 = {
        contacts: {
          data: [
            {
              id: 4,
              uuid: 'uuid-4',
              email: 'test4@example.com',
              fullname: 'Test User 4',
              source: 'form',
              created_at: '2024-01-04T00:00:00Z',
              unsubscribed_sms_at: null,
              unsubscribed_at: null,
            },
          ],
          current_page: 2,
          last_page: 2,
          per_page: 10,
          total: 4,
        },
      };

      resetIntegrationsAuthAxiosMocks();
      let contactsGetCount = 0;
      setupIntegrationsAuthAxiosGet({
        'contacts/': () => {
          contactsGetCount += 1;
          return contactsGetCount === 1 ? getMockContacts() : mockContactsPage2;
        },
        'contacts/unarchive-status': createStatusResponse(),
      });
      setupIntegrationsAuthAxiosPost({
        'contacts/unarchive': { message: 'Contact unarchived', count: 1 },
      });

      const shallowWrapper = createShallowWrapper();
      await flushPromises();

      await shallowWrapper.vm.handlePageChange(2);
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('contacts/', {
        params: { page: 2, filter: 'archived', sort: '', query: '' },
      });
    });

    it('should not display pagination when no contacts', async () => {
      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'contacts/': {
          contacts: {
            data: [],
            current_page: 1,
            last_page: 1,
            per_page: 10,
            total: 0,
          },
        },
        'contacts/unarchive-status': createStatusResponse(),
      });

      const shallowWrapper = createShallowWrapper({ count: 0 });
      await flushPromises();

      expect(shallowWrapper.vm.contacts.data).toHaveLength(0);
      expect(shallowWrapper.vm.contacts.total).toBe(0);
    });
  });

  describe('Error handling', () => {
    it('should handle fetch contacts error', async () => {
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'contacts/unarchive-status') {
          return Promise.resolve(createAuthAxiosResponse(createStatusResponse()));
        }
        return Promise.reject({ message: 'Failed to fetch contacts' });
      });

      renderComponent();

      await waitFor(() => {
        expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
          type: 'error',
          message:
            'Something wrong happened while fetching archived contacts...',
        });
      });
    });

    it('should set loading to false on error', async () => {
      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'contacts/unarchive-status') {
          return Promise.resolve(createAuthAxiosResponse(createStatusResponse()));
        }
        return Promise.reject({ message: 'Failed to fetch contacts' });
      });

      const shallowWrapper = createShallowWrapper();
      await flushPromises();

      expect(shallowWrapper.vm.loading).toBe(false);
    });
  });

  describe('Loading states', () => {
    it('should set loading to true when fetching contacts', async () => {
      let resolvePromise;
      const promise = new Promise((resolve) => {
        resolvePromise = resolve;
      });

      resetIntegrationsAuthAxiosMocks();
      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'contacts/unarchive-status') {
          return Promise.resolve(createAuthAxiosResponse(createStatusResponse()));
        }
        return promise.then(() => createAuthAxiosResponse(getMockContacts()));
      });

      const shallowWrapper = createShallowWrapper();
      await nextTick();

      expect(shallowWrapper.vm.loading).toBe(true);
      resolvePromise(getMockContacts());
      await flushPromises();

      expect(shallowWrapper.vm.loading).toBe(false);
    });
  });

  describe('Table columns', () => {
    it('should display all required columns', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Email')).toBeInTheDocument();
        expect(screen.getByText('Name')).toBeInTheDocument();
        expect(screen.getByText('Source')).toBeInTheDocument();
        expect(screen.getByText('Date Added')).toBeInTheDocument();
        expect(screen.getByText('SMS Subscription')).toBeInTheDocument();
        expect(screen.getByText('Email Subscription')).toBeInTheDocument();
      });
    });
  });

  describe('Props', () => {
    it('should accept and display count prop', async () => {
      renderComponent({ count: 100 });

      await waitFor(() => {
        const countText = screen.getByText(/100/);
        expect(countText).toBeInTheDocument();
      });
    });
  });

  describe('Unarchive behaviour', () => {
    it('shows correct button text for single vs multiple selection', async () => {
      const shallowWrapper = createShallowWrapper();
      setupWrapperWithData(shallowWrapper);
      await nextTick();

      shallowWrapper.setData({ selectedContactIds: [1] });
      await nextTick();
      expect(shallowWrapper.text()).toContain('Unarchive Contact');

      shallowWrapper.setData({ selectedContactIds: [1, 2] });
      await nextTick();
      expect(shallowWrapper.text()).toContain(
        'Unarchive Contacts (2 selected)'
      );
    });

    it('unarchives a single contact and refetches contacts', async () => {
      const confirmedSpy = jest
        .spyOn(window, 'confirm')
        .mockImplementation(() => true);

      setupIntegrationsAuthAxiosPost({
        'contacts/unarchive': { message: 'Contact unarchived', count: 1 },
      });

      const shallowWrapper = createShallowWrapper();
      await flushPromises();

      setupWrapperWithData(shallowWrapper, { selectedContactIds: [1] });

      const fetchSpy = jest.spyOn(shallowWrapper.vm, 'fetchContacts');

      await shallowWrapper.vm.unarchiveSelectedContacts();
      await flushPromises();

      expect(confirmedSpy).toHaveBeenCalled();
      expect(authAxios.post).toHaveBeenCalledWith('contacts/unarchive', {
        ids: [1],
      });
      expect(fetchSpy).toHaveBeenCalledWith(1, '', '');
      expect(shallowWrapper.vm.selectedContactIds).toEqual([]);
      const EventBus = require('@/event-bus').default;
      expect(EventBus.$emit).toHaveBeenCalledWith('contacts.segments.refresh');

      confirmedSpy.mockRestore();
    });

    it('unarchives multiple contacts using polling and resets selection', async () => {
      jest.useFakeTimers();

      const confirmedSpy = jest
        .spyOn(window, 'confirm')
        .mockImplementation(() => true);

      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'contacts/': getMockContacts(),
      });
      setupIntegrationsAuthAxiosPost({
        'contacts/unarchive': { message: 'Contacts queued', count: 2 },
      });

      let statusCallCount = 0;
      jest.mocked(authAxios.get).mockImplementation((url, config) => {
        if (url === 'contacts/unarchive-status') {
          statusCallCount += 1;
          if (statusCallCount === 1) {
            return Promise.resolve(createAuthAxiosResponse(createStatusResponse()));
          }
          if (statusCallCount === 2) {
            return Promise.resolve(
              createAuthAxiosResponse(
                createStatusResponse(2, 0, { 1: {}, 2: {} })
              )
            );
          }
          return Promise.resolve(
            createAuthAxiosResponse(createStatusResponse(0, 1, {}, { 2: {} }))
          );
        }
        return Promise.resolve(createAuthAxiosResponse(getMockContacts()));
      });

      const shallowWrapper = createShallowWrapper();
      await flushPromises();

      setupWrapperWithData(shallowWrapper, {
        selectedContactIds: [1, 2],
        unarchiveContactIds: [],
        isPollingWithSelectedContacts: false,
        previousSuccessCount: 0,
      });

      const fetchSpy = jest.spyOn(shallowWrapper.vm, 'fetchContacts');

      const promise = shallowWrapper.vm.unarchiveSelectedContacts();
      await flushPromises();

      expect(shallowWrapper.vm.isPollingWithSelectedContacts).toBe(true);

      jest.runOnlyPendingTimers();
      await flushPromises();
      await nextTick();

      jest.runOnlyPendingTimers();
      await flushPromises();
      await nextTick();

      await promise;
      await nextTick();

      expect(confirmedSpy).toHaveBeenCalled();
      expect(authAxios.post).toHaveBeenCalledWith('contacts/unarchive', {
        ids: [1, 2],
      });
      expect(authAxios.get).toHaveBeenCalledWith('contacts/unarchive-status', {
        params: { 'contact_ids[]': [1, 2] },
      });
      expect(fetchSpy).toHaveBeenCalledWith(1, '', '');
      expect(shallowWrapper.vm.selectedContactIds).toEqual([]);
      expect(shallowWrapper.vm.isPollingWithSelectedContacts).toBe(false);
      const EventBus = require('@/event-bus').default;
      expect(EventBus.$emit).toHaveBeenCalledWith('contacts.segments.refresh');

      confirmedSpy.mockRestore();
      jest.useRealTimers();
    });

    it('clears existing polling timeout when unarchive is clicked', async () => {
      const confirmedSpy = jest
        .spyOn(window, 'confirm')
        .mockImplementation(() => true);

      const clearTimeoutSpy = jest.spyOn(window, 'clearTimeout');

      setupIntegrationsAuthAxiosPost({
        'contacts/unarchive': { message: 'Contacts queued', count: 1 },
      });

      const shallowWrapper = createShallowWrapper();
      await flushPromises();

      const timeoutId = setTimeout(() => {}, 2000);
      shallowWrapper.setData({
        selectedContactIds: [1],
        unarchivePollingTimeoutId: timeoutId,
        unarchivePollingStatus: createPollingStatus([1]),
        isPollingWithSelectedContacts: true,
      });

      await shallowWrapper.vm.unarchiveSelectedContacts();
      await flushPromises();

      expect(clearTimeoutSpy).toHaveBeenCalledWith(timeoutId);

      confirmedSpy.mockRestore();
      clearTimeoutSpy.mockRestore();
    });

    it('should show polling progress when polling with selected contacts', async () => {
      const wrapper = createWrapper({
        stubs: {
          ...DEFAULT_STUBS.reduce((acc, stub) => {
            acc[stub] = true;
            return acc;
          }, {}),
          PollingProgress: false,
        },
      });
      setupWrapperWithData(wrapper, {
        selectedContactIds: [1, 2],
        unarchivePollingStatus: createPollingStatus([1, 2]),
        isPollingWithSelectedContacts: true,
      });
      await nextTick();

      expect(wrapper.vm.isPolling).toBe(true);

      const pollingProgress = wrapper.findComponent({
        name: 'PollingProgress',
      });
      expect(pollingProgress.exists()).toBe(true);
      expect(pollingProgress.props('inProgressMessage')).toBe(
        'Unarchiving selected contacts in progress.'
      );

      wrapper.unmount();
    });

    it('should show polling progress message for initial polling', async () => {
      const wrapper = createWrapper();
      setupWrapperWithData(wrapper, {
        selectedContactIds: [],
        unarchivePollingStatus: createPollingStatus([1, 2, 3]),
        isPollingWithSelectedContacts: false,
      });
      await nextTick();

      expect(wrapper.vm.isPolling).toBe(true);
      expect(wrapper.vm.pollingMessage).toBe(
        'Unarchiving contacts in progress. Some contacts may still be unarchived.'
      );

      wrapper.unmount();
    });
  });

  describe('Initial polling status check', () => {
    it('should check initial unarchive status on mount', async () => {
      createShallowWrapper();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('contacts/unarchive-status', {
        params: { 'contact_ids[]': [] },
      });
    });

    it('should start polling and show polling progress if processing items exist on initial load', async () => {
      jest.useFakeTimers();

      resetIntegrationsAuthAxiosMocks();
      setupIntegrationsAuthAxiosGet({
        'contacts/': getMockContacts(),
      });
      let statusCallCount = 0;
      jest.mocked(authAxios.get).mockImplementation((url) => {
        if (url === 'contacts/unarchive-status') {
          statusCallCount += 1;
          if (statusCallCount === 1) {
            return Promise.resolve(
              createAuthAxiosResponse(
                createStatusResponse(5, 0, {
                  10: {},
                  11: {},
                  12: {},
                  13: {},
                  14: {},
                })
              )
            );
          }
          if (statusCallCount === 2) {
            return Promise.resolve(
              createAuthAxiosResponse(
                createStatusResponse(3, 0, { 10: {}, 11: {}, 12: {} })
              )
            );
          }
          return Promise.resolve(
            createAuthAxiosResponse(createStatusResponse())
          );
        }
        return Promise.resolve(createAuthAxiosResponse(getMockContacts()));
      });

      const shallowWrapper = createShallowWrapper();

      await flushPromises();

      expect(shallowWrapper.vm.initialProcessingTotal).toBe(5);
      expect(shallowWrapper.vm.unarchivePollingStatus.total.length).toBe(5);

      jest.runOnlyPendingTimers();
      await flushPromises();

      expect(shallowWrapper.vm.isPolling).toBe(true);
      const pollingProgress = shallowWrapper.findComponent({
        name: 'PollingProgress',
      });
      expect(pollingProgress.exists()).toBe(true);

      jest.runOnlyPendingTimers();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'contacts/unarchive-status',
        expect.any(Object)
      );
      expect(
        jest.mocked(authAxios.get).mock.calls.filter(
          ([url]) => url === 'contacts/unarchive-status'
        ).length
      ).toBeGreaterThanOrEqual(3);

      jest.useRealTimers();
    });

    it('should not start polling if no processing items exist on initial load', async () => {
      const shallowWrapper = createShallowWrapper();
      await flushPromises();

      expect(shallowWrapper.vm.unarchivePollingStatus).toBeNull();
      expect(shallowWrapper.vm.initialProcessingTotal).toBeNull();

      shallowWrapper.unmount();
    });

    it.each([undefined, null])(
      'should handle %s status response gracefully',
      async (status) => {
        const consoleErrorSpy = jest
          .spyOn(console, 'error')
          .mockImplementation(() => {});

        resetIntegrationsAuthAxiosMocks();
        setupIntegrationsAuthAxiosGet({
          'contacts/': getMockContacts(),
          'contacts/unarchive-status': status,
        });

        const shallowWrapper = createShallowWrapper();
        await flushPromises();

        expect(authAxios.get).toHaveBeenCalledWith(
          'contacts/unarchive-status',
          expect.any(Object)
        );
        expect(shallowWrapper.vm.unarchivePollingStatus).toBeNull();
        expect(shallowWrapper.vm.initialProcessingTotal).toBeNull();

        consoleErrorSpy.mockRestore();
        shallowWrapper.unmount();
      }
    );
  });

  describe('PollingProgress close button', () => {
    it('should hide close button when polling with selected contacts', async () => {
      const wrapper = createWrapper();
      setupWrapperWithData(wrapper, {
        unarchivePollingStatus: createPollingStatus([1, 2, 3]),
        isPollingWithSelectedContacts: true,
      });
      await nextTick();

      const pollingProgress = wrapper.findComponent({
        name: 'PollingProgress',
      });
      expect(pollingProgress.exists()).toBe(true);
      expect(pollingProgress.props('enableClose')).toBe(false);

      wrapper.unmount();
    });

    it('should show close button and stop polling when close button is clicked', async () => {
      jest.useFakeTimers();

      const clearTimeoutSpy = jest.spyOn(window, 'clearTimeout');

      const wrapper = createWrapper();
      setupWrapperWithData(wrapper, {
        unarchivePollingStatus: createPollingStatus([1, 2, 3]),
        isPollingWithSelectedContacts: false,
        unarchivePollingTimeoutId: setTimeout(() => {}, 2000),
      });
      await nextTick();

      const pollingProgress = wrapper.findComponent({
        name: 'PollingProgress',
      });
      expect(pollingProgress.exists()).toBe(true);
      expect(pollingProgress.props('enableClose')).toBe(true);

      wrapper.vm.stopPolling();
      await nextTick();

      expect(clearTimeoutSpy).toHaveBeenCalled();
      expect(wrapper.vm.unarchivePollingStatus).toBeNull();
      expect(wrapper.vm.isPollingWithSelectedContacts).toBe(false);
      expect(wrapper.vm.initialProcessingTotal).toBeNull();

      wrapper.unmount();
      clearTimeoutSpy.mockRestore();
      jest.useRealTimers();
    });
  });

  describe('Table disabled state during polling', () => {
    it('should NOT disable table checkboxes during initial polling (no selected contacts)', async () => {
      const wrapper = createWrapper();
      setupWrapperWithData(wrapper, {
        unarchivePollingStatus: createPollingStatus([1, 2, 3]),
        isPollingWithSelectedContacts: false,
      });
      await nextTick();

      expect(wrapper.vm.isPolling).toBe(true);
      expect(wrapper.vm.isPollingWithSelectedContacts).toBe(false);

      const tableWrapper = wrapper.find('.table-disabled');
      expect(tableWrapper.exists()).toBe(false);
    });

    it('should disable table checkboxes and unarchive button when polling with selected contacts', async () => {
      const wrapper = createWrapper();
      setupWrapperWithData(wrapper, {
        selectedContactIds: [1, 2],
        unarchivePollingStatus: createPollingStatus([1, 2, 3]),
        isPollingWithSelectedContacts: true,
      });
      await nextTick();

      expect(wrapper.vm.isPolling).toBe(true);
      expect(wrapper.vm.isPollingWithSelectedContacts).toBe(true);

      const tableWrapper = wrapper.find('.table-disabled');
      expect(tableWrapper.exists()).toBe(true);

      const button = wrapper.find('button[data-test-unarchive-contacts]');
      expect(button.exists()).toBe(true);
      expect(button.element.disabled).toBe(true);
    });
  });
});
