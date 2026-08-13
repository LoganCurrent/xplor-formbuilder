import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import Conversations from '@/components/Inbox/Conversations.vue';
import MatchedContactsModal from '@/components/Inbox/MatchedContactsModal.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { axiosHttpErr, createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';
import { nextTick, reactive } from 'vue';

jest.mock('@/api/AuthAxios');
// M4 reconcile scheduler also uses a 5-minute setInterval; keep this suite
// focused on the M3 idle-poll lifecycle (flag matrix asserts setInterval counts).
jest.mock('@/utils/inbox-realtime/inboxReconcileScheduler', () => ({
  __esModule: true,
  start: jest.fn(),
  stop: jest.fn(),
  createInboxReconcileScheduler: jest.fn(() => ({
    start: jest.fn(),
    stop: jest.fn(),
  })),
  FOCUS_VISIBILITY_DEBOUNCE_MS: 1000,
}));
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getThreads: jest.fn().mockReturnValue(
    Promise.resolve({
      threads: {
        '+14076012543': {
          to: '+14076012543',
          body: 'test 2',
          created_at: '2025-01-14 19:23:46',
          uuid: 'test-2',
          contact_id: 1113404603,
          email: 'test@xplor.com',
          first_name: 'Jane',
          last_name: 'Doe',
          unread: false,
        },
        '+14076002543': {
          to: '+14076002543',
          body: 'test2',
          created_at: '2025-01-13 10:13:49',
          uuid: 'test-1',
          contact_id: 1234,
          email: 'john@xplor.com',
          first_name: 'John',
          last_name: 'Doe',
          unread: true,
        },
      },
    })
  ),
  sendContactMessage: jest
    .fn()
    .mockReturnValue(Promise.resolve({ response: 'Success' })),
  getContactMessages: jest.fn().mockReturnValue(
    Promise.resolve({
      conversation: [
        {
          to: '+14076012543',
          body: 'Failed message',
          failed_at: '2024-03-20T10:00:00Z',
          original_message_sid: 'MSG123',
          created_at: '2024-03-20T10:00:00Z',
          sent_user: null,
          campaign: null,
          delivered_at: null,
          from: undefined,
          hasOwnProperty: function (prop) {
            return Object.prototype.hasOwnProperty.call(this, prop);
          },
        },
      ],
    })
  ),
  getUnreadThreads: jest.fn().mockReturnValue(
    Promise.resolve({
      threads: {
        '+14076002543': {
          to: '+14076002543',
          body: 'test2',
          created_at: '2025-01-13 10:13:49',
          uuid: 'test-1',
          contact_id: 1234,
          email: 'john@xplor.com',
          first_name: 'John',
          last_name: 'Doe',
          unread: true,
        },
      },
      unread: ['+14076002543'],
      metadata: {
        total_count: 1,
        unread_count: 1,
        page_count: 1,
        offset: 1,
        limit: 100,
      },
    })
  ),
  markThreadAsUnread: jest.fn().mockReturnValue(Promise.resolve({})),
}));

function findApolloIconByIcon(container, icon) {
  const icons = container.findAllComponents(ApolloIcon);
  for (let i = 0; i < icons.length; i++) {
    const w = icons[i];
    if (w.props('icon') === icon) {
      return w;
    }
  }
  return undefined;
}

const defaultSearchContactsResponse = {
  contacts: {
    current_page: 1,
    data: [
      {
        id: 1234,
        uuid: 'test-1',
        email: 'john@xplor.com',
        first_name: 'John',
        fullname: 'John Doe',
        source: 'brandbot',
        status: 'active',
        contact_method: 'email',
        unsubscribed_at: null,
        unsubscribed_sms_at: null,
        unsubscribed_reason: null,
        created_at: '2025-01-13 10:08:16',
        parent_id: null,
      },
    ],
  },
};

function setupSearchContactsRoute(
  handler = () => defaultSearchContactsResponse
) {
  jest.mocked(authAxios.get).mockImplementation((url, config) => {
    if (url === 'contacts/') {
      const data = handler(config);
      return Promise.resolve(createAuthAxiosResponse(data));
    }
    return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
  });
}

describe('Conversations.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    // Conversations.vue uses window.clearInterval in beforeUnmount; ensure it's callable
    window.clearInterval = jest.fn();
  });

  const createWrapper = ({
    flag = true,
    smsUnread = 0,
    unreadKeys = {},
  } = {}) => {
    mocksOpts.mocks.$store.state.user.current_account.sms_unread = smsUnread;
    mocksOpts.mocks.$store.getters.featureFlags.inboxPaginationEnabled = flag;

    return mount(Conversations, {
      ...mocksOpts,
      data() {
        return {
          unreadKeys, // 👈 inject into component’s data
        };
      },
    });
  };

  function mountComponent(options = {}) {
    return (wrapper = mount(Conversations, {
      ...mocksOpts,
      data() {
        return {
          threads: {},
          selectedThread: null,
          body: '',
          conversation: [],
          ...options.data,
        };
      },
      attachTo: document.createElement('div'),
    }));
  }

  beforeEach(() => {
    Element.prototype.scrollIntoView = jest.fn();

    mocksOpts = createDefaultMocks();
    mocksOpts.mocks.$store.commit = jest.fn();
    mocksOpts.mocks.$store.getters.currentTimezone = 'UTC';
    // Realtime inbox polling flag defaults to off; the auto-refresh flag
    // matrix below opts cases in/out explicitly.
    mocksOpts.mocks.$store.getters.featureFlags.inboxRealtimeEnabled = false;

    resetIntegrationsAuthAxiosMocks();
    setupSearchContactsRoute();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.useRealTimers();
    jest.clearAllTimers();
  });

  describe('Send message', () => {
    beforeEach(() => {
      wrapper = mountComponent();
    });

    afterEach(() => jest.clearAllMocks());

    it('Should refetch threads after message is sent', async () => {
      // send new message
      const msgArea = wrapper.find('[data-testid="conversation-message-body"]');

      await msgArea.setValue('Test message');
      await msgArea.trigger('input');
      await nextTick();

      // click and send new message
      const sendMsgButton = wrapper.find(
        '[data-testid="conversations-send-message-button"]'
      );
      sendMsgButton.trigger('click');
      await nextTick();

      expect(api.sendContactMessage).toHaveBeenCalled();
      await nextTick();

      // threads should refetch
      expect(api.getThreads).toHaveBeenCalled();
    });

    it('Should not refetch threads because message is not sent', async () => {
      wrapper.vm.body = '';
      await nextTick();

      const fetchThreadsSpy = jest.spyOn(wrapper.vm, 'fetchThreads');

      wrapper.vm.sendMessage();
      await nextTick();

      expect(fetchThreadsSpy).not.toHaveBeenCalled();
    });
    it('should sort threads so the latest message thread appears on top after send', async () => {
      // Arrange: Mount with two threads in mocked API (John older, Jane newer)
      wrapper = mountComponent();

      // Force API to return two threads with different created_at values
      api.getThreads.mockResolvedValueOnce({
        threads: {
          '+14076012543': {
            to: '+14076012543',
            body: 'Latest message',
            created_at: '2025-01-15 10:00:00', // newer
            uuid: 'test-new',
            contact_id: 9999,
            email: 'new@xplor.com',
            first_name: 'Alice',
            last_name: 'Smith',
            unread: false,
          },
          '+14076002543': {
            to: '+14076002543',
            body: 'Older message',
            created_at: '2025-01-14 09:00:00', // older
            uuid: 'test-old',
            contact_id: 1234,
            email: 'john@xplor.com',
            first_name: 'John',
            last_name: 'Doe',
            unread: true,
          },
        },
      });

      // Act: Send a new message
      wrapper.vm.selectedThread = {
        contact_id: 9999,
        uuid: 'test-new',
      };
      wrapper.vm.body = 'Hello world';
      await nextTick();

      await wrapper.vm.sendMessage();
      await nextTick();

      // Assert: getThreads was called, and threads list is sorted
      expect(api.getThreads).toHaveBeenCalled();

      const threadKeys = Object.keys(wrapper.vm.threads);
      expect(threadKeys[0]).toBe('+14076012543'); // newest (Alice) should be first
      expect(threadKeys[1]).toBe('+14076002543'); // older (John) second
    });
  });

  describe('Resend failed message', () => {
    beforeEach(async () => {
      wrapper = mountComponent({
        data: {
          selectedThread: {
            contact_id: 1113404603,
            uuid: 'test-uuid',
            unsubscribed_sms_at: null,
          },
        },
      });

      // Wait for initial data to load
      await nextTick();
      await wrapper.vm.selectThread(wrapper.vm.selectedThread);
      await nextTick();

      // Manually set a failed message in the conversation so .message is rendered
      wrapper.vm.conversation = [
        {
          to: '+14076012543',
          body: 'Failed message',
          failed_at: '2024-03-20T10:00:00Z',
          original_message_sid: 'MSG123',
          created_at: '2024-03-20T10:00:00Z',
          sent_user: null,
          campaign: null,
          delivered_at: null,
          from: undefined,
          hasOwnProperty: function (prop) {
            return Object.prototype.hasOwnProperty.call(this, prop);
          },
        },
      ];
      await nextTick();
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('should show resend icon for failed messages', async () => {
      const messageElement = wrapper.find('.message');
      expect(messageElement.exists()).toBe(true);

      const messageFooter = messageElement.find('.message-footer');
      expect(messageFooter.exists()).toBe(true);

      const failedSpan = messageFooter.find('.message-failed-status');
      expect(failedSpan.exists()).toBe(true);

      const resendIcon = findApolloIconByIcon(
        failedSpan,
        'arrow-rotate-anticlockwise-1'
      );
      expect(resendIcon).toBeDefined();
      expect(resendIcon.exists()).toBe(true);
      expect(resendIcon.props('icon')).toBe('arrow-rotate-anticlockwise-1');
    });

    it('should change icon to sync and add loading class when resending', async () => {
      const messageElement = wrapper.find('.message');
      const messageFooter = messageElement.find('.message-footer');
      const failedSpan = messageFooter.find('.message-failed-status');
      const resendIcon = findApolloIconByIcon(
        failedSpan,
        'arrow-rotate-anticlockwise-1'
      );

      await resendIcon.trigger('click');
      await nextTick();

      expect(wrapper.vm.resendingMessageId).toBe('MSG123');
      expect(failedSpan.find('.bb-loader').exists()).toBe(true);
      const updatedIcon = findApolloIconByIcon(failedSpan, 'repeat-3');
      expect(updatedIcon).toBeDefined();
      expect(updatedIcon.props('icon')).toBe('repeat-3');
    });

    it('should send message with original_message_sid and resend flag', async () => {
      const messageElement = wrapper.find('.message');
      const messageFooter = messageElement.find('.message-footer');
      const failedSpan = messageFooter.find('.message-failed-status');
      const resendIcon = findApolloIconByIcon(
        failedSpan,
        'arrow-rotate-anticlockwise-1'
      );

      await resendIcon.trigger('click');
      await nextTick();

      expect(api.sendContactMessage).toHaveBeenCalledWith({
        contact_id: 1113404603,
        body: 'Failed message',
        original_message_sid: 'MSG123',
        resend: true,
      });
    });

    it('should clear resending state after message is sent', async () => {
      const messageElement = wrapper.find('.message');
      const messageFooter = messageElement.find('.message-footer');
      const failedSpan = messageFooter.find('.message-failed-status');
      const resendIcon = findApolloIconByIcon(
        failedSpan,
        'arrow-rotate-anticlockwise-1'
      );

      await resendIcon.trigger('click');
      await nextTick();
      expect(wrapper.vm.resendingMessageId).toBe('MSG123');

      await flushPromises();
      expect(wrapper.vm.resendingMessageId).toBeNull();
    });

    it('should prevent multiple simultaneous resends of the same message', async () => {
      const messageElement = wrapper.find('.message');
      const messageFooter = messageElement.find('.message-footer');
      const failedSpan = messageFooter.find('.message-failed-status');
      const resendIcon = findApolloIconByIcon(
        failedSpan,
        'arrow-rotate-anticlockwise-1'
      );

      // First click
      await resendIcon.trigger('click');
      await nextTick();

      const firstCallCount = api.sendContactMessage.mock.calls.length;

      // Second click while still loading (repeat icon has no handler; guard still prevents duplicate sends)
      await findApolloIconByIcon(failedSpan, 'repeat-3').trigger('click');
      await nextTick();

      expect(api.sendContactMessage.mock.calls.length).toBe(firstCallCount);
    });

    it('should show error message if resend fails', async () => {
      const sendError = new Error('Failed to send');
      api.sendContactMessage.mockRejectedValueOnce(sendError);

      const messageElement = wrapper.find('.message');
      const messageFooter = messageElement.find('.message-footer');
      const failedSpan = messageFooter.find('.message-failed-status');
      const resendIcon = findApolloIconByIcon(
        failedSpan,
        'arrow-rotate-anticlockwise-1'
      );

      await resendIcon.trigger('click');
      await nextTick();

      expect(wrapper.vm.$message).toHaveBeenCalledWith({
        type: 'error',
        message: sendError,
      });

      await flushPromises();
      expect(wrapper.vm.resendingMessageId).toBeNull();
    });
  });

  describe('New SMS message', () => {
    let wrapper;

    beforeEach(() => {
      api.getContactMessages.mockImplementation(() =>
        Promise.resolve({
          conversation: [
            {
              to: '+14076012543',
              body: 'Hi',
              sent_user_uuid: 'test-2',
              campaign_item_id: null,
              delivered_at: null,
              failed_at: null,
              created_at: '2025-01-13 10:12:41',
              sent_user: {
                uuid: 'test-2',
                first_name: 'Jane',
                last_name: 'Doe',
                email: 'Jane.Doe@xplor.com',
              },
            },
          ],
        })
      );

      setupSearchContactsRoute((config) => {
        const query = config?.params?.query;
        const filter = config?.params?.filter;
        return {
          contacts: {
            data:
              filter === 'all' && query === 'John'
                ? [
                    {
                      id: 1234,
                      uuid: 'test-1',
                      contact_id: 1234,
                      fullname: 'John Doe',
                      brandbot_phone: '+14076002543',
                      created_at: '2025-01-13 10:12:41',
                      unsubscribed_sms_at: null,
                    },
                  ]
                : [],
          },
        };
      });

      api.getThreads.mockImplementation(() =>
        Promise.resolve({
          threads: {
            '+14076012543': {
              to: '+14076012543',
              body: 'test 2',
              created_at: '2025-01-14 19:23:46',
              uuid: 'test-2',
              contact_id: 1113404603,
              email: 'test@xplor.com',
              first_name: 'Jane',
              last_name: 'Doe',
              unread: false,
            },
            'new-message': {
              contact_id: 'new-message',
              isNewMessage: true,
            },
          },
        })
      );

      wrapper = mountComponent({
        data() {
          return {
            activeTab: 'all',
            unreadKeys: [],
            threadLoading: false,
            globalLoading: false,
            sendLoading: false,
            resendingMessageId: null,
            body: null,
            threads: {
              'new-message': {
                contact_id: 'new-message',
                isNewMessage: true,
              },
            },
            selectedThread: null,
            conversation: [],
            interval: null,
            loading: false,
            scrolled: false,
            searchQuery: '',
            stopKeywords: ['STOP', 'END', 'QUIT', 'CANCEL', 'UNSUBSCRIBE'],
            startKeywords: ['START'],
            NEW_THREAD_ID: 'new-message',
            specialKeywords: [
              'STOP',
              'END',
              'QUIT',
              'CANCEL',
              'UNSUBSCRIBE',
              'START',
            ],
            query: '',
            contacts: [],
            refreshInterval: null,
            userInteracted: false,
            resendData: null,
          };
        },
      });
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('should not render the chatbox if selectedThread.unsubscribed_sms_at is truthy', async () => {
      wrapper.vm.selectedThread = {
        unsubscribed_sms_at: '2024-03-20T10:00:00Z',
      };
      await nextTick();
      expect(wrapper.find('.composer').exists()).toBe(false);
    });

    it('should display the message for users with chat history', async () => {
      wrapper.vm.selectedThread = {
        contact_id: 1113404603,
        uuid: 'test-uuid',
        unsubscribed_sms_at: null,
      };
      await nextTick();
      await wrapper.vm.selectThread(wrapper.vm.selectedThread);
      await nextTick();

      expect(wrapper.find('.message').exists()).toBe(true);
      expect(wrapper.find('.message-inner').text().trim()).toBe('Hi');
    });

    it('Should render new message button on Inbox', () => {
      expect(wrapper.find('[data-testid="new-message-button"]').exists()).toBe(
        true
      );
    });

    it('places the compose button on the same row as the search input', () => {
      const filter = wrapper.find('.bb-aside .filter');
      const searchContainer = filter.find(
        '[data-testid="threads-search-container"]'
      );
      const composeButton = filter.find('[data-testid="new-message-button"]');

      expect(searchContainer.exists()).toBe(true);
      expect(composeButton.exists()).toBe(true);
      expect(filter.find('.search-container').exists()).toBe(false);
      expect(
        searchContainer.find('[placeholder="Search Messages"]').exists()
      ).toBe(true);
    });

    it('Should render pencil icon', () => {
      const pencil = findApolloIconByIcon(wrapper, 'pen-2');
      expect(pencil).toBeDefined();
      expect(pencil.exists()).toBe(true);
    });

    it('Should open Empty Chat box on New Message button click', async () => {
      const newMessageButton = wrapper.find(
        '[data-testid="new-message-button"]'
      );
      await newMessageButton.trigger('click');
      await nextTick();

      expect(wrapper.find('[data-testid="new-message-search"]').exists()).toBe(
        true
      );
      expect(wrapper.vm.selectedThread.contact_id).toBe('new-message');
    });

    it('does not show stale messages when New Message is clicked during thread load', async () => {
      let resolveMessages;
      api.getContactMessages.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveMessages = resolve;
        })
      );

      const existingThread = {
        contact_id: 1113404603,
        uuid: 'test-uuid',
        unsubscribed_sms_at: null,
      };
      wrapper.vm.selectThread(existingThread);
      await nextTick();

      await wrapper.find('[data-testid="new-message-button"]').trigger('click');
      await nextTick();

      expect(wrapper.vm.selectedThread.contact_id).toBe('new-message');
      expect(wrapper.vm.conversation).toEqual([]);

      resolveMessages({
        conversation: [
          { body: 'Stale message', created_at: '2024-03-20T10:00:00Z' },
        ],
      });
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.conversation).toEqual([]);
    });

    it('Should render Search box at the top of the New Message component', async () => {
      const newMessageButton = wrapper.find(
        '[data-testid="new-message-button"]'
      );
      await newMessageButton.trigger('click');
      await nextTick();

      expect(wrapper.find('[data-testid="new-message-search"]').exists()).toBe(
        true
      );
      expect(
        wrapper.find('[data-testid="new-message-search"] input').exists()
      ).toBe(true);
    });

    const selectUserForNewMessage = async () => {
      const newMessageButton = wrapper.find(
        '[data-testid="new-message-button"]'
      );
      await newMessageButton.trigger('click');
      await nextTick();

      // Search John
      const search = wrapper.find('[data-testid="new-message-search"]');
      const input = search.find('input');
      expect(input.element.value).toBe('');
      wrapper.vm.query = 'John';
      await nextTick();

      // Wait for debounce and search results
      await new Promise((resolve) => setTimeout(resolve, 300));
      await nextTick();

      // Verify search was called and results are set
      expect(authAxios.get).toHaveBeenCalledWith('contacts/', {
        params: {
          query: 'John',
          filter: 'all',
          include_mobile_phone: undefined,
        },
      });
      await nextTick();

      // Wait for search results to be processed
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 100));
      await nextTick();

      // Verify search results are set
      expect(wrapper.vm.contacts.length).toBe(1);
      expect(wrapper.vm.contacts[0].fullname).toBe('John Doe');

      // Select first result
      const dropdown = wrapper.find('[data-testid="new-message-dropdown"]');
      expect(dropdown.exists()).toBe(true);

      const firstResult = dropdown.find('[data-testid="dropdown-name"]');
      expect(firstResult.exists()).toBe(true);
      expect(firstResult.text().trim()).toBe('John Doe');
      await firstResult.trigger('click');
      await nextTick();

      expect(wrapper.vm.selectedThread.contact_id).toBe(1234);
    };

    it('requests include_mobile_phone when includeContactMobilePhone feature flag is true', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.includeContactMobilePhone = true;
      jest.mocked(authAxios.get).mockClear();
      setupSearchContactsRoute();

      const newMessageButton = wrapper.find(
        '[data-testid="new-message-button"]'
      );
      await newMessageButton.trigger('click');
      await nextTick();

      wrapper.vm.query = 'John';
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 300));
      await nextTick();

      expect(authAxios.get).toHaveBeenCalledWith('contacts/', {
        params: {
          query: 'John',
          filter: 'all',
          include_mobile_phone: 1,
        },
      });

      mocksOpts.mocks.$store.getters.featureFlags.includeContactMobilePhone = false;
    });

    it('Should render show search result, select contact and send new message', async () => {
      await selectUserForNewMessage();

      const messageInput = wrapper.find(
        '[data-testid="conversation-message-body"]'
      );
      await messageInput.setValue('Test message');
      await messageInput.trigger('input');
      await nextTick();

      const sendButton = wrapper.find(
        '[data-testid="conversations-send-message-button"]'
      );
      expect(sendButton.exists()).toBe(true);
      expect(sendButton.attributes('disabled')).toBeFalsy();
      await sendButton.trigger('click');
      await nextTick();

      expect(api.sendContactMessage).toHaveBeenCalledWith({
        contact_id: 1234,
        body: 'Test message',
      });
      expect(api.getThreads).toHaveBeenCalled();
    });

    it('Should render New Message to at the top of the Conversation Catalgoue with the close button', async () => {
      await selectUserForNewMessage();

      const catalogueItem = wrapper.find(
        '[data-testid="new-message-catalogue-item"]'
      );
      expect(catalogueItem.exists()).toBe(true);
      expect(catalogueItem.text()).toContain('New message to: John');

      const closeButton = catalogueItem.find(
        '[data-testid="cancel-new-message"]'
      );
      expect(closeButton.exists()).toBe(true);
      await closeButton.trigger('click');
      await nextTick();

      expect(
        wrapper.find('[data-testid="new-message-catalogue-item"]').exists()
      ).toBe(false);
      expect(wrapper.vm.selectedThread.uuid).toBe('test-2');
    });
  });

  describe('Thread contact details', () => {
    it('shows primary contact and matched contacts button from the thread response', async () => {
      wrapper = mountComponent();
      wrapper.vm.selectedThread = {
        body: 'Thank you',
        created_at: '2026-04-28 17:39:46',
        from: '+17724734678',
        uuid: 'primary-contact-uuid',
        contact_id: 123,
        email: 'primary@example.com',
        first_name: 'Primary',
        last_name: 'Contact',
        unsubscribed_sms_at: null,
        matched_contact_count: 3,
        matched_contacts: [
          {
            uuid: 'primary-contact-uuid',
            contact_id: 123,
            email: 'primary@example.com',
            first_name: 'Primary',
            last_name: 'Contact',
            brandbot_phone: '+17724734678',
            unsubscribed_sms_at: null,
            match_phone: '+17724734678',
            match_type: 'exact_brandbot_phone',
          },
          {
            uuid: 'second-contact-uuid',
            contact_id: 456,
            email: 'second@example.com',
            first_name: null,
            last_name: null,
            brandbot_phone: '7724734678',
            unsubscribed_sms_at: null,
            match_phone: '7724734678',
            match_type: 'normalized_brandbot_phone',
          },
        ],
      };
      await nextTick();

      const details = wrapper.find('[data-testid="thread-contact-details"]');
      expect(details.exists()).toBe(true);
      expect(details.text()).toContain('Primary Contact');
      expect(details.text()).toContain('primary@example.com');
      expect(details.text()).toContain('+17724734678');
      expect(details.text()).toContain('3 matched contacts');
      expect(details.text()).not.toContain('second@example.com');

      const matchedContactsButton = wrapper.find(
        '[data-testid="matched-contacts-button"]'
      );
      expect(matchedContactsButton.exists()).toBe(true);

      await matchedContactsButton.trigger('click');
      await nextTick();

      expect(wrapper.vm.showMatchedContactsModal).toBe(true);
      expect(document.body.classList.contains('stop-scroll')).toBe(true);

      const matchedContactsModal = wrapper.findComponent(MatchedContactsModal);
      expect(matchedContactsModal.exists()).toBe(true);
      expect(matchedContactsModal.props('isOpen')).toBe(true);

      const apolloModal = matchedContactsModal.findComponent(ApolloModal);
      expect(apolloModal.exists()).toBe(true);
      expect(apolloModal.props('isOpen')).toBe(true);

      wrapper.vm.showMatchedContactsModal = false;
      await nextTick();
      expect(document.body.classList.contains('stop-scroll')).toBe(false);
    });

    it('keeps matched contacts modal open when the same thread is refreshed', async () => {
      wrapper = mountComponent();
      const thread = {
        body: 'Thank you',
        created_at: '2026-04-28 17:39:46',
        from: '+17724734678',
        to: '+15551234567',
        uuid: 'primary-contact-uuid',
        contact_id: 123,
        email: 'primary@example.com',
        first_name: 'Primary',
        last_name: 'Contact',
        unsubscribed_sms_at: null,
        matched_contact_count: 3,
        matched_contacts: [],
      };

      wrapper.vm.selectedThread = thread;
      await nextTick();
      wrapper.vm.showMatchedContactsModal = true;
      await nextTick();

      wrapper.vm.selectedThread = { ...thread, body: 'Updated message' };
      await nextTick();

      expect(wrapper.vm.showMatchedContactsModal).toBe(true);
    });

    it('shows the thread to line in the header for matched contacts', async () => {
      wrapper = mountComponent();
      wrapper.vm.selectedThread = {
        body: 'Thank you',
        created_at: '2026-04-28 17:39:46',
        from: '+17724734678',
        to: '+15559876543',
        uuid: 'primary-contact-uuid',
        contact_id: 123,
        email: 'primary@example.com',
        first_name: 'Primary',
        last_name: 'Contact',
        unsubscribed_sms_at: null,
        matched_contact_count: 2,
        matched_contacts: [],
      };
      await nextTick();

      const header = wrapper.find('.search-header');
      const footer = header.find('.message-footer');
      expect(footer.exists()).toBe(true);
      expect(footer.text()).toBe('+15559876543');
    });

    it('closes matched contacts modal when switching to a different thread', async () => {
      wrapper = mountComponent();
      wrapper.vm.selectedThread = {
        contact_id: 123,
        to: '+15551111111',
        matched_contact_count: 2,
        matched_contacts: [],
      };
      wrapper.vm.showMatchedContactsModal = true;
      await nextTick();

      wrapper.vm.selectedThread = {
        contact_id: 456,
        to: '+15552222222',
        matched_contact_count: 2,
        matched_contacts: [],
      };
      await nextTick();

      expect(wrapper.vm.showMatchedContactsModal).toBe(false);
    });

    it('shows phone number instead of inbound SMS email when contact has no name', async () => {
      wrapper = mountComponent();
      wrapper.vm.selectedThread = {
        body: 'Hello',
        created_at: '2026-04-28 17:39:46',
        from: '+17724734678',
        uuid: 'primary-contact-uuid',
        contact_id: 123,
        email: '+17724734678@inbound-sms',
        first_name: null,
        last_name: null,
        unsubscribed_sms_at: null,
        matched_contact_count: 1,
        matched_contacts: [
          {
            uuid: 'primary-contact-uuid',
            contact_id: 123,
            email: '+17724734678@inbound-sms',
            first_name: null,
            last_name: null,
            brandbot_phone: '+17724734678',
            unsubscribed_sms_at: null,
            match_phone: '+17724734678',
            match_type: 'exact_brandbot_phone',
          },
        ],
      };
      await nextTick();

      const details = wrapper.find('[data-testid="thread-contact-details"]');
      expect(details.exists()).toBe(true);
      expect(details.text()).toContain('+17724734678');
      expect(details.text()).not.toContain('@inbound-sms');
    });
  });

  describe('threadDate method', () => {
    let wrapper;

    beforeEach(() => {
      wrapper = mountComponent();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('calls debouncedSearch after input change and debounce delay', async () => {
      jest.useFakeTimers();
      // Initial getThreads is called
      expect(api.getThreads).toHaveBeenCalledTimes(1);

      // Trigger the first input change event and verify if getThreads is not called yet
      const searchInput = wrapper.find('[name="searchQuery"]');
      await searchInput.setValue('testing');
      await nextTick();
      expect(api.getThreads).toHaveBeenCalledTimes(1);

      // Trigger a second input change event and verify if getThreads is not called yet
      await searchInput.setValue('testing111');
      await nextTick();
      expect(api.getThreads).toHaveBeenCalledTimes(1);

      // Wait for debounce
      jest.advanceTimersByTime(500);

      expect(api.getThreads).toHaveBeenCalledTimes(2);
      expect(wrapper.vm.searchQuery).toBe('testing111');
      expect(api.getThreads.mock.calls[0][0]).toBe('');
      expect(api.getThreads.mock.calls[1][0]).toBe('testing111');
      jest.useRealTimers();
    });
  });
  afterEach(() => {
    wrapper.unmount();
    jest.clearAllMocks();
  });

  describe('Auto-refresh inbox after 5 minutes of inactivity', () => {
    let wrapper;

    beforeEach(() => {
      jest.useRealTimers();
      wrapper = mountComponent();
    });

    afterEach(() => {
      jest.useRealTimers();
      wrapper.unmount();
      jest.clearAllMocks();
    });

    it('should set userInteracted to true when userEngaged is called', () => {
      wrapper.vm.userEngaged();
      expect(wrapper.vm.userInteracted).toBe(true);
    });

    it('should clear the refresh interval when userEngaged is called', () => {
      wrapper.vm.startAutoRefresh();
      const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

      wrapper.vm.userEngaged();

      expect(clearIntervalSpy).toHaveBeenCalled();
    });

    it('should start the auto refresh and call fetchThreadsWithoutSelect and refreshState when selectedThread is valid', async () => {
      // mounted() already started an interval under real timers; stop it so
      // the guarded startAutoRefresh() below creates one tracked by fake timers
      wrapper.vm.stopAutoRefresh();
      jest.useFakeTimers();
      const fetchThreadsWithoutSelectSpy = jest.spyOn(
        wrapper.vm,
        'fetchThreadsWithoutSelect'
      );
      const refreshStateSpy = jest.spyOn(wrapper.vm, 'refreshState');
      wrapper.vm.selectedThread = {
        contact_id: 1113404603,
      };
      await nextTick();
      wrapper.vm.startAutoRefresh();
      jest.advanceTimersByTime(5 * 60 * 1000);
      await nextTick();
      expect(fetchThreadsWithoutSelectSpy).toHaveBeenCalled();
      expect(refreshStateSpy).toHaveBeenCalled();
      jest.useRealTimers();
    });
    it('should not fetch threads if userInteracted is true', () => {
      // mounted() already started an interval under real timers; stop it so
      // the guarded startAutoRefresh() below creates one tracked by fake timers
      wrapper.vm.stopAutoRefresh();
      jest.useFakeTimers();
      wrapper.vm.userInteracted = true;

      const fetchThreadsWithoutSelectSpy = jest.spyOn(
        wrapper.vm,
        'fetchThreadsWithoutSelect'
      );

      wrapper.vm.startAutoRefresh();

      jest.advanceTimersByTime(5 * 60 * 1000);

      expect(fetchThreadsWithoutSelectSpy).not.toHaveBeenCalled();
      jest.useRealTimers();
    });

    describe('inboxRealtimeEnabled flag matrix', () => {
      // The shared beforeEach mounts a default (flag-off) wrapper; each case
      // replaces it with a flag-configured mount.
      const remountWithFlag = (flag) => {
        wrapper.unmount();
        mocksOpts.mocks.$store.getters.featureFlags.inboxRealtimeEnabled = flag;
        wrapper = mountComponent();
      };

      // Runtime flag transitions need a reactive flags object so the
      // component's isInboxRealtimeEnabled watcher fires (ConfigCat resolves
      // flags asynchronously after mount).
      const remountWithReactiveFlag = (initialFlag) => {
        wrapper.unmount();
        const flags = reactive({
          ...mocksOpts.mocks.$store.getters.featureFlags,
          inboxRealtimeEnabled: initialFlag,
        });
        mocksOpts.mocks.$store.getters.featureFlags = flags;
        wrapper = mountComponent();
        return flags;
      };

      it.each([
        { flag: true, shouldStartPolling: false },
        { flag: false, shouldStartPolling: true },
        { flag: null, shouldStartPolling: true },
      ])(
        'on mount with inboxRealtimeEnabled=$flag, registers the poll interval: $shouldStartPolling',
        ({ flag, shouldStartPolling }) => {
          const setIntervalSpy = jest.spyOn(global, 'setInterval');

          remountWithFlag(flag);

          if (shouldStartPolling) {
            expect(setIntervalSpy).toHaveBeenCalledTimes(1);
            expect(wrapper.vm.refreshInterval).not.toBeNull();
          } else {
            expect(setIntervalSpy).not.toHaveBeenCalled();
            expect(wrapper.vm.refreshInterval).toBeNull();
          }
          setIntervalSpy.mockRestore();
        }
      );

      it.each([
        { flag: true, shouldFetch: false },
        { flag: false, shouldFetch: true },
      ])(
        'on the 5-minute idle tick with inboxRealtimeEnabled=$flag, fetches threads: $shouldFetch',
        async ({ flag, shouldFetch }) => {
          jest.useFakeTimers();
          remountWithFlag(flag);
          const fetchThreadsWithoutSelectSpy = jest.spyOn(
            wrapper.vm,
            'fetchThreadsWithoutSelect'
          );
          const refreshStateSpy = jest.spyOn(wrapper.vm, 'refreshState');

          jest.advanceTimersByTime(5 * 60 * 1000);
          await nextTick();

          if (shouldFetch) {
            expect(fetchThreadsWithoutSelectSpy).toHaveBeenCalled();
            expect(refreshStateSpy).toHaveBeenCalled();
          } else {
            expect(fetchThreadsWithoutSelectSpy).not.toHaveBeenCalled();
            expect(refreshStateSpy).not.toHaveBeenCalled();
          }
        }
      );

      // Regression guard for plan §8 (poll + reconciliation double-fetch
      // risk): with the flag on, the 5-minute idle poll must never fire a
      // second getThreads call — the created()/fetchThreads mount fetch is the
      // only REST fetch. Fails if T1's gating is reverted.
      it('with the flag on, an idle 5-minute advance never triggers a poll-driven getThreads call', async () => {
        jest.useFakeTimers();
        // The shared beforeEach already mounted (flag off) and fetched once;
        // drop that history so the count below covers only the flag-on mount.
        api.getThreads.mockClear();

        remountWithFlag(true);

        // Idle (no userEngaged call) and only the mount fetch has run.
        expect(wrapper.vm.userInteracted).toBe(false);
        const mountFetchCount = api.getThreads.mock.calls.length;
        expect(mountFetchCount).toBe(1);

        jest.advanceTimersByTime(5 * 60 * 1000);
        await nextTick();

        expect(api.getThreads).toHaveBeenCalledTimes(mountFetchCount);
      });

      it('clears the poll interval when the flag flips off -> on at runtime', async () => {
        const flags = remountWithReactiveFlag(false);
        const intervalId = wrapper.vm.refreshInterval;
        expect(intervalId).not.toBeNull();
        const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
        // The spy reuses the shared clearInterval mock, which recorded the
        // previous wrapper's unmount during remountWithReactiveFlag.
        clearIntervalSpy.mockClear();

        flags.inboxRealtimeEnabled = true;
        await nextTick();

        expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
        expect(clearIntervalSpy).toHaveBeenCalledWith(intervalId);
        expect(wrapper.vm.refreshInterval).toBeNull();
        clearIntervalSpy.mockRestore();
      });

      it('starts polling and fetches on the idle tick when the flag flips on -> off at runtime', async () => {
        jest.useFakeTimers();
        const flags = remountWithReactiveFlag(true);
        expect(wrapper.vm.refreshInterval).toBeNull();
        const setIntervalSpy = jest.spyOn(global, 'setInterval');
        const fetchThreadsWithoutSelectSpy = jest.spyOn(
          wrapper.vm,
          'fetchThreadsWithoutSelect'
        );
        const refreshStateSpy = jest.spyOn(wrapper.vm, 'refreshState');

        flags.inboxRealtimeEnabled = false;
        await nextTick();

        expect(setIntervalSpy).toHaveBeenCalledTimes(1);
        expect(wrapper.vm.refreshInterval).not.toBeNull();

        jest.advanceTimersByTime(5 * 60 * 1000);
        await nextTick();

        expect(fetchThreadsWithoutSelectSpy).toHaveBeenCalled();
        expect(refreshStateSpy).toHaveBeenCalled();
        setIntervalSpy.mockRestore();
      });

      it('treats userEngaged as a safe no-op when the flag is on', () => {
        remountWithFlag(true);
        expect(wrapper.vm.refreshInterval).toBeNull();
        const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
        // The spy reuses the shared clearInterval mock, which recorded the
        // previous wrapper's unmount during remountWithFlag — drop that call.
        clearIntervalSpy.mockClear();

        wrapper.vm.userEngaged();

        expect(wrapper.vm.userInteracted).toBe(true);
        expect(wrapper.vm.refreshInterval).toBeNull();
        expect(clearIntervalSpy).not.toHaveBeenCalled();
        clearIntervalSpy.mockRestore();
      });

      it('does not register an interval on a direct startAutoRefresh call when the flag is on', () => {
        remountWithFlag(true);
        const setIntervalSpy = jest.spyOn(global, 'setInterval');

        wrapper.vm.startAutoRefresh();

        expect(setIntervalSpy).not.toHaveBeenCalled();
        expect(wrapper.vm.refreshInterval).toBeNull();
        setIntervalSpy.mockRestore();
      });
    });
  });

  describe('Scroll-based pagination when inboxPaginationEnabled', () => {
    let wrapper;

    const mountWithPagination = async (overrides = {}) => {
      mocksOpts.mocks.$store.getters.featureFlags.inboxPaginationEnabled = true;

      wrapper = mount(Conversations, {
        ...mocksOpts,
        attachTo: document.createElement('div'),
      });

      // Ensure starting state
      Object.assign(wrapper.vm, {
        threads: overrides.threads || {
          '+11111111111': { contact_id: 1, to: '+11111111111' },
          '+12222222222': { contact_id: 2, to: '+12222222222' },
        },
        activeTab: overrides.activeTab || 'all',
        offset: overrides.offset || 1,
        limit: overrides.limit || 100,
        hasMoreThreads:
          overrides.hasMoreThreads !== undefined
            ? overrides.hasMoreThreads
            : true,
        hasMoreUnread:
          overrides.hasMoreUnread !== undefined
            ? overrides.hasMoreUnread
            : true,
        globalLoading: false,
        loadingMore: false,
        loadingMoreUnread: false,
        selectedThread: overrides.selectedThread || null,
        conversation: overrides.conversation || [],
        conversationOffset: overrides.conversationOffset || 1,
        conversationLimit: overrides.conversationLimit || 50,
        hasMoreMessages:
          overrides.hasMoreMessages !== undefined
            ? overrides.hasMoreMessages
            : true,
        loadingOlderMessages: false,
        unreadThreads: overrides.unreadThreads || {},
        unreadKeys: overrides.unreadKeys || [],
        unreadOffset: overrides.unreadOffset || 1,
        unreadLimit: overrides.unreadLimit || 100,
      });

      await nextTick();
      return wrapper;
    };

    afterEach(() => {
      wrapper.unmount();
      jest.clearAllMocks();
    });

    it('preserves new-message thread when switching from unread to all', async () => {
      await mountWithPagination({ activeTab: 'unread' });
      wrapper.vm.createNewMessage();
      await nextTick();

      api.getThreads.mockResolvedValueOnce({
        threads: {
          '+11111111111': { contact_id: 1, to: '+11111111111' },
        },
        metadata: { total_count: 1, unread_count: 0, page_count: 1 },
      });

      wrapper.vm.setActiveTab('all');
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.threads['new-message']).toBeDefined();
      expect(wrapper.vm.selectedThread.contact_id).toBe('new-message');
    });

    it('hides Mark Unread while composing a new message', async () => {
      await mountWithPagination();
      wrapper.vm.createNewMessage();
      await nextTick();

      expect(wrapper.text()).not.toContain('Mark Unread');
    });

    it('hides Mark Unread after a recipient is chosen on a new message', async () => {
      await mountWithPagination();
      wrapper.vm.createNewMessage();
      wrapper.vm.threads['new-message'].contact_id = 1234;
      wrapper.vm.threads['new-message'].to = '+14076002543';
      wrapper.vm.threads['new-message'].isNewMessage = true;
      wrapper.vm.selectedThread = wrapper.vm.threads['new-message'];
      await nextTick();

      expect(wrapper.text()).not.toContain('Mark Unread');
    });

    it('preserves new-message draft when switching tabs after recipient chosen', async () => {
      await mountWithPagination({ activeTab: 'unread' });
      wrapper.vm.createNewMessage();
      wrapper.vm.threads['new-message'].contact_id = 1234;
      wrapper.vm.threads['new-message'].to = '+14076002543';
      wrapper.vm.threads['new-message'].first_name = 'John Doe';
      wrapper.vm.threads['new-message'].isNewMessage = true;
      wrapper.vm.selectedThread = wrapper.vm.threads['new-message'];
      await nextTick();

      api.getThreads.mockResolvedValueOnce({
        threads: {
          '+14076002543': {
            contact_id: 1234,
            to: '+14076002543',
            first_name: 'John',
            last_name: 'Doe',
          },
        },
        metadata: { total_count: 1, unread_count: 0, page_count: 1 },
      });

      wrapper.vm.setActiveTab('all');
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.threads['new-message']).toBeDefined();
      expect(wrapper.vm.selectedThread.isNewMessage).toBe(true);
      expect(wrapper.vm.selectedThread.contact_id).toBe(1234);
    });

    it('restores new-message draft when getThreads fails during tab switch', async () => {
      await mountWithPagination({ activeTab: 'unread' });
      wrapper.vm.createNewMessage();
      await nextTick();

      api.getThreads.mockRejectedValueOnce(new Error('Network error'));

      wrapper.vm.setActiveTab('all');
      await flushPromises();
      await nextTick();

      expect(wrapper.vm.threads['new-message']).toBeDefined();
      expect(wrapper.vm.selectedThread.contact_id).toBe('new-message');
    });

    it('preserves new-message draft when overlapping fetchThreads reset calls race', async () => {
      await mountWithPagination({ activeTab: 'all' });
      await flushPromises();
      await nextTick();

      wrapper.vm.createNewMessage();
      await nextTick();

      let resolveFirst;
      api.getThreads.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
      );
      api.getThreads.mockResolvedValueOnce({
        threads: {
          '+11111111111': { contact_id: 1, to: '+11111111111' },
        },
        metadata: { total_count: 1, unread_count: 0, page_count: 1 },
      });

      wrapper.vm.fetchThreads(true);
      wrapper.vm.fetchThreads(true);

      resolveFirst({
        threads: {
          '+12222222222': { contact_id: 2, to: '+12222222222' },
        },
        metadata: { total_count: 1, unread_count: 0, page_count: 1 },
      });

      await flushPromises();
      await nextTick();

      expect(wrapper.vm.threads['new-message']).toBeDefined();
      expect(wrapper.vm.selectedThread.contact_id).toBe('new-message');
    });

    it('keeps the newer fetchThreadsWithoutSelect result when responses arrive out of order', async () => {
      await mountWithPagination({ activeTab: 'all' });
      await flushPromises();
      await nextTick();

      Object.assign(wrapper.vm, {
        threads: {
          '+10000000000': { contact_id: 0, to: '+10000000000' },
        },
        globalLoading: false,
      });

      let resolveFirst;
      api.getThreads.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
      );
      api.getThreads.mockResolvedValueOnce({
        threads: {
          '+13333333333': { contact_id: 3, to: '+13333333333' },
        },
        unread: [],
        metadata: { total_count: 1, unread_count: 0, page_count: 1 },
      });

      wrapper.vm.fetchThreadsWithoutSelect();
      wrapper.vm.fetchThreadsWithoutSelect();

      resolveFirst({
        threads: {
          '+12222222222': { contact_id: 2, to: '+12222222222' },
        },
        unread: [],
        metadata: { total_count: 1, unread_count: 0, page_count: 1 },
      });

      await flushPromises();
      await nextTick();

      expect(wrapper.vm.threads).toEqual({
        '+13333333333': { contact_id: 3, to: '+13333333333' },
      });
      expect(wrapper.vm.globalLoading).toBe(false);
    });

    it('applies the newest fetchUnreadThreads(true) when overlapping resets race', async () => {
      await mountWithPagination({
        activeTab: 'unread',
        unreadThreads: {
          '+11111111111': {
            contact_id: 1,
            to: '+11111111111',
            unread: true,
          },
        },
        unreadKeys: ['+11111111111'],
      });
      await flushPromises();
      await nextTick();

      Object.assign(wrapper.vm, {
        globalLoading: false,
        loadingMoreUnread: false,
        hasMoreUnread: true,
      });

      let resolveFirst;
      api.getUnreadThreads.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          })
      );
      api.getUnreadThreads.mockResolvedValueOnce({
        threads: {
          '+14444444444': {
            contact_id: 4,
            to: '+14444444444',
            unread: true,
          },
        },
        unread: ['+14444444444'],
        metadata: { total_count: 1, unread_count: 1, page_count: 1 },
      });

      wrapper.vm.fetchUnreadThreads(true);
      wrapper.vm.fetchUnreadThreads(true);

      resolveFirst({
        threads: {
          '+15555555555': {
            contact_id: 5,
            to: '+15555555555',
            unread: true,
          },
        },
        unread: ['+15555555555'],
        metadata: { total_count: 1, unread_count: 1, page_count: 1 },
      });

      await flushPromises();
      await nextTick();

      expect(wrapper.vm.unreadThreads).toEqual({
        '+14444444444': {
          contact_id: 4,
          to: '+14444444444',
          unread: true,
        },
      });
      expect(wrapper.vm.unreadKeys).toEqual(['+14444444444']);
      expect(wrapper.vm.globalLoading).toBe(false);
      expect(wrapper.vm.loadingMoreUnread).toBe(false);
    });

    it('loads more threads when scrolled near bottom on all tab', async () => {
      await mountWithPagination({ activeTab: 'all' });

      // Wait for initial created() fetch to settle, then force hasMoreThreads true and seed threads
      await nextTick();
      await nextTick();
      Object.assign(wrapper.vm, {
        activeTab: 'all',
        hasMoreThreads: true,
        loadingMore: false,
        globalLoading: false,
        threads: {
          '+11111111111': { contact_id: 1, to: '+11111111111' },
          '+12222222222': { contact_id: 2, to: '+12222222222' },
        },
        offset: 1,
      });
      await nextTick();

      const getThreadsSpy = jest.spyOn(api, 'getThreads');
      api.getThreads.mockImplementationOnce(() =>
        Promise.resolve({
          threads: {
            '+13333333333': { contact_id: 3, to: '+13333333333' },
          },
          unread: [],
          metadata: {
            total_count: 3,
            unread_count: 0,
            page_count: 2,
          },
        })
      );

      const event = {
        target: { scrollTop: 480, scrollHeight: 1000, clientHeight: 500 },
      };
      await wrapper.vm.handleThreadsScroll(event);
      await flushPromises();

      // Last call should be with incremented offset (2)
      expect(getThreadsSpy).toHaveBeenLastCalledWith('', 100, 2);
      expect(Object.keys(wrapper.vm.threads).length).toBeGreaterThan(2);
      expect(wrapper.vm.totalThreadCount).toBe(3);
      expect(wrapper.vm.loadingMore).toBe(false);
    });

    it('does not fetch threads when scrolled near top on all tab', async () => {
      await mountWithPagination({ offset: 2, activeTab: 'all' });

      await nextTick();
      await nextTick();
      Object.assign(wrapper.vm, {
        activeTab: 'all',
        hasMoreThreads: true,
        loadingMore: false,
        globalLoading: false,
        offset: 2,
      });
      await nextTick();

      const getThreadsSpy = jest.spyOn(api, 'getThreads');
      const callsBefore = getThreadsSpy.mock.calls.length;

      await wrapper.vm.handleThreadsScroll({
        target: { scrollTop: 0, scrollHeight: 1000, clientHeight: 500 },
      });

      expect(getThreadsSpy.mock.calls.length).toBe(callsBefore);
    });

    it('loads more unread threads when scrolled near bottom on unread tab', async () => {
      await mountWithPagination({
        activeTab: 'unread',
        hasMoreUnread: true,
      });

      await flushPromises();
      await nextTick();

      Object.assign(wrapper.vm, {
        activeTab: 'unread',
        hasMoreUnread: true,
        loadingMoreUnread: false,
        globalLoading: false,
        unreadThreads: {
          '+11111111111': { contact_id: 1, to: '+11111111111', unread: true },
        },
        unreadOffset: 1,
      });
      await nextTick();

      api.getUnreadThreads.mockClear();
      api.getUnreadThreads.mockResolvedValueOnce({
        threads: {
          '+19999999999': {
            contact_id: 99,
            to: '+19999999999',
            unread: true,
          },
        },
        metadata: {
          total_count: 2,
          unread_count: 2,
          page_count: 2,
        },
      });

      await wrapper.vm.handleThreadsScroll({
        target: { scrollTop: 480, scrollHeight: 1000, clientHeight: 500 },
      });
      await flushPromises();

      expect(api.getUnreadThreads).toHaveBeenCalledTimes(1);
      expect(api.getUnreadThreads).toHaveBeenCalledWith({
        limit: 100,
        offset: 1,
        is_read: false,
        search: '',
      });
      expect(wrapper.vm.totalThreadCount).toBe(2);
      expect(wrapper.vm.loadingMoreUnread).toBe(false);
    });

    it('uses metadata.page_count to determine if more all threads exist', async () => {
      await mountWithPagination({ activeTab: 'all' });

      api.getThreads.mockImplementationOnce(() =>
        Promise.resolve({
          threads: {
            '+13333333333': { contact_id: 3, to: '+13333333333' },
          },
          unread: [],
          metadata: {
            total_count: 100,
            unread_count: 10,
            page_count: 5,
          },
        })
      );

      Object.assign(wrapper.vm, {
        activeTab: 'all',
        hasMoreThreads: true,
        loadingMore: false,
        globalLoading: false,
        offset: 1,
      });

      await wrapper.vm.handleThreadsScroll({
        target: { scrollTop: 480, scrollHeight: 1000, clientHeight: 500 },
      });
      await flushPromises();

      expect(wrapper.vm.offset).toBe(2);
      expect(wrapper.vm.hasMoreThreads).toBe(true);
      expect(wrapper.vm.totalThreadCount).toBe(100);
    });

    it('does not overwrite the unread badge with the list raw unread_count when accurate flag on', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.inboxAccurateUnreadCountEnabled = true;
      await mountWithPagination({ activeTab: 'all' });

      // With inboxAccurateUnreadCountEnabled on, the inbox service's raw
      // unread_count (which includes orphan/unknown-contact threads filtered out
      // of the list) must not be committed; the badge is driven by
      // account.sms_unread (user endpoint) instead (XG-7150).
      api.getThreads.mockImplementationOnce(() =>
        Promise.resolve({
          threads: {
            '+13333333333': { contact_id: 3, to: '+13333333333' },
          },
          unread: [],
          metadata: {
            total_count: 100,
            unread_count: 99,
            page_count: 5,
          },
        })
      );

      Object.assign(wrapper.vm, {
        activeTab: 'all',
        hasMoreThreads: true,
        loadingMore: false,
        globalLoading: false,
        offset: 1,
      });

      wrapper.vm.$store.commit.mockClear();

      await wrapper.vm.handleThreadsScroll({
        target: { scrollTop: 480, scrollHeight: 1000, clientHeight: 500 },
      });
      await flushPromises();

      expect(wrapper.vm.$store.commit).not.toHaveBeenCalledWith(
        'UPDATE_SMS_UNREAD',
        expect.anything()
      );
    });

    it('commits the list raw unread_count when accurate flag off (legacy)', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.inboxAccurateUnreadCountEnabled = false;
      await mountWithPagination({ activeTab: 'all' });

      // Legacy behavior: with the accurate-count flag off, loading more threads
      // still commits UPDATE_SMS_UNREAD from the list's raw unread_count.
      api.getThreads.mockImplementationOnce(() =>
        Promise.resolve({
          threads: {
            '+13333333333': { contact_id: 3, to: '+13333333333' },
          },
          unread: [],
          metadata: {
            total_count: 100,
            unread_count: 99,
            page_count: 5,
          },
        })
      );

      Object.assign(wrapper.vm, {
        activeTab: 'all',
        hasMoreThreads: true,
        loadingMore: false,
        globalLoading: false,
        offset: 1,
      });

      wrapper.vm.$store.commit.mockClear();

      await wrapper.vm.handleThreadsScroll({
        target: { scrollTop: 480, scrollHeight: 1000, clientHeight: 500 },
      });
      await flushPromises();

      expect(wrapper.vm.$store.commit).toHaveBeenCalledWith(
        'UPDATE_SMS_UNREAD',
        99
      );
    });

    it('loads older conversation messages when scrolled to top', async () => {
      await mountWithPagination({
        selectedThread: {
          contact_id: 123,
          uuid: 'u-123',
          unsubscribed_sms_at: null,
        },
        conversation: [
          {
            _id: 'm2',
            body: 'recent',
            created_at: '2024-03-21T10:00:00Z',
            hasOwnProperty: Object.prototype.hasOwnProperty,
          },
        ],
      });

      // Mock the initial element metrics
      const convEl = document.createElement('div');
      convEl.id = 'conversation';
      convEl.style.height = '500px';
      document.body.appendChild(convEl);
      Object.defineProperty(convEl, 'scrollHeight', {
        value: 1000,
        configurable: true,
      });

      const getContactMessagesSpy = jest.spyOn(api, 'getContactMessages');
      api.getContactMessages.mockImplementationOnce(() =>
        Promise.resolve({
          conversation: [
            {
              _id: 'm1',
              body: 'older',
              created_at: '2024-03-20T10:00:00Z',
              hasOwnProperty: Object.prototype.hasOwnProperty,
            },
          ],
        })
      );

      // Trigger scroll near top
      const event = { target: { scrollTop: 10 } };
      await wrapper.vm.handleConversationScroll(event);

      expect(getContactMessagesSpy).toHaveBeenCalledWith(123, 50, 2);
      await nextTick();
      // Older message should be prepended
      expect(wrapper.vm.conversation[0].body).toBe('older');
      expect(wrapper.vm.loadingOlderMessages).toBe(false);
    });

    it('shows error toast with caption when loading older messages fails', async () => {
      await mountWithPagination({
        selectedThread: {
          contact_id: 123,
          uuid: 'u-123',
          unsubscribed_sms_at: null,
        },
        conversation: [
          {
            _id: 'm2',
            body: 'recent',
            created_at: '2024-03-21T10:00:00Z',
            hasOwnProperty: Object.prototype.hasOwnProperty,
          },
        ],
        conversationOffset: 1,
      });

      const convEl = document.createElement('div');
      convEl.id = 'conversation';
      convEl.style.height = '500px';
      document.body.appendChild(convEl);

      const loadError = axiosHttpErr(500, { message: 'Network error' });
      api.getContactMessages.mockRejectedValueOnce(loadError);

      const event = { target: { scrollTop: 10 } };
      await wrapper.vm.handleConversationScroll(event);
      await flushPromises();

      expect(wrapper.vm.$message).toHaveBeenCalledWith({
        type: 'error',
        message: loadError,
        caption: 'Failed to load conversation',
      });
      expect(wrapper.vm.loadingOlderMessages).toBe(false);
      expect(wrapper.vm.conversationOffset).toBe(1);
    });
  });
  describe('Conversations.vue › unreadCount and memoizedThreadsLength with feature flag', () => {
    it('returns sms_unread from store when inboxPaginationEnabled is true', () => {
      const wrapper = createWrapper({
        flag: true,
        smsUnread: 28,
      });
      expect(wrapper.vm.unreadCount).toBe(28);
    });

    it('returns totalThreadCount for All Messages when inboxPaginationEnabled is true', () => {
      const wrapper = createWrapper({ flag: true });
      wrapper.vm.totalThreadCount = 28;
      expect(wrapper.vm.memoizedThreadsLength).toBe(28);
    });

    it('returns unreadKeys length when inboxPaginationEnabled is false', () => {
      const wrapper = createWrapper({
        flag: false,
        unreadKeys: { a: true, b: true },
      });
      expect(wrapper.vm.unreadCount).toBe(2);
    });

    it('returns 0 when inboxPaginationEnabled is false and unreadKeys is empty', () => {
      const wrapper = createWrapper({ flag: false, unreadKeys: {} });
      expect(wrapper.vm.unreadCount).toBe(0);
    });

    it('returns 0 when inboxPaginationEnabled is false and unreadKeys is null', () => {
      const wrapper = createWrapper({ flag: false, unreadKeys: null });
      expect(wrapper.vm.unreadCount).toBe(0);
    });

    it('calls fetchUnreadThreads on debounced search when unread tab is active', async () => {
      jest.useFakeTimers();
      mocksOpts.mocks.$store.getters.featureFlags.inboxPaginationEnabled = true;

      wrapper = mount(Conversations, {
        ...mocksOpts,
        attachTo: document.createElement('div'),
      });

      wrapper.vm.activeTab = 'unread';
      await nextTick();

      const fetchUnreadSpy = jest.spyOn(wrapper.vm, 'fetchUnreadThreads');
      const initialGetThreadsCalls = api.getThreads.mock.calls.length;

      const searchInput = wrapper.find('[name="searchQuery"]');
      await searchInput.setValue('john');
      jest.advanceTimersByTime(500);
      await flushPromises();

      expect(fetchUnreadSpy).toHaveBeenCalledWith(true);
      expect(api.getThreads.mock.calls.length).toBe(initialGetThreadsCalls);
      expect(api.getUnreadThreads).toHaveBeenCalled();

      jest.useRealTimers();
    });
  });

  describe('Unknown contact threads', () => {
    beforeEach(() => {
      mocksOpts.mocks.$store.getters.featureFlags.inboxUnknownContactThreadsEnabled = true;
      api.getContactMessages.mockClear();
    });

    const unknownThread = {
      from: '+15551640504',
      to: '+15551640504',
      contact_id: '+15551640504',
      first_name: 'Unknown',
      last_name: '+1 (555) 164-0504',
      is_unknown_contact: true,
      body: 'Hello?',
      created_at: '2025-01-14 19:23:46',
      unread: true,
    };

    const otherUnknownThread = {
      from: '+15551640505',
      to: '+15551640505',
      contact_id: '+15551640505',
      first_name: 'Unknown',
      last_name: '+1 (555) 164-0505',
      is_unknown_contact: true,
      body: 'Anyone there?',
      created_at: '2025-01-14 18:23:46',
      unread: true,
    };

    it('formats unknown contact display name when flag is enabled', () => {
      wrapper = mountComponent();
      expect(wrapper.vm.contactDisplayName(unknownThread)).toBe(
        'Unknown: +1 (555) 164-0504'
      );
    });

    it('hides compose for unknown contacts when flag is enabled', async () => {
      wrapper = mountComponent({
        data: {
          selectedThread: unknownThread,
        },
      });
      await nextTick();
      expect(wrapper.vm.showSMSTextArea).toBe(false);
    });

    it('loads unknown thread messages using phone instead of sentinel contact id', async () => {
      wrapper = mountComponent({
        data: {
          threads: {
            [unknownThread.from]: unknownThread,
          },
          selectedThread: unknownThread,
        },
      });

      await wrapper.vm.selectThread(otherUnknownThread);
      await flushPromises();

      expect(api.getContactMessages).toHaveBeenCalledWith(
        otherUnknownThread.from,
        undefined,
        undefined,
        otherUnknownThread.from
      );
    });

    it('preserves selected unknown thread after refresh using phone map key', async () => {
      wrapper = mountComponent({
        data: {
          threads: {
            [unknownThread.from]: unknownThread,
          },
          selectedThread: unknownThread,
          body: 'draft text',
        },
      });

      api.getThreads.mockResolvedValueOnce({
        threads: {
          [unknownThread.from]: { ...unknownThread, body: 'updated body' },
        },
        unread: [unknownThread.from],
      });

      await wrapper.vm.fetchThreads(true);
      await flushPromises();

      expect(wrapper.vm.getThreadKey(wrapper.vm.selectedThread)).toBe(
        unknownThread.from
      );
      expect(wrapper.vm.selectedThread.body).toBe('updated body');
      expect(wrapper.vm.body).toBe('draft text');
    });
  });

  describe('Unread tab when opening a thread', () => {
    const unreadThread = {
      to: '+14076002543',
      contact_id: 1234,
      uuid: 'test-1',
      unread: true,
    };
    const threadKey = '+14076002543';

    const mountWithUnreadThread = (isSuper = true) => {
      mocksOpts.mocks.$store.state.user.is_super = isSuper;
      mocksOpts.mocks.$store.getters.isBrandBotAdmin = isSuper;
      mocksOpts.mocks.$store.getters.featureFlags.inboxPaginationEnabled = true;

      return mountComponent({
        data: {
          activeTab: 'unread',
          threads: { [threadKey]: unreadThread },
          unreadThreads: { [threadKey]: unreadThread },
          unreadKeys: [threadKey],
          selectedThread: null,
        },
      });
    };

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('keeps the thread in the Unread list for super admins', async () => {
      wrapper = mountWithUnreadThread(true);

      await wrapper.vm.selectThread(unreadThread);
      await flushPromises();

      expect(wrapper.vm.unreadKeys).toContain(threadKey);
      expect(wrapper.vm.unreadThreads[threadKey]).toBeDefined();
      expect(wrapper.vm.selectedThread.unread).toBe(true);
    });

    it('removes the thread from the Unread list for non-super admins', async () => {
      wrapper = mountWithUnreadThread(false);

      await wrapper.vm.selectThread(unreadThread);
      await flushPromises();

      expect(wrapper.vm.unreadKeys).not.toContain(threadKey);
      expect(wrapper.vm.unreadThreads[threadKey]).toBeUndefined();
      expect(wrapper.vm.selectedThread.unread).toBe(false);
    });
  });

  describe('Outbound message lifecycle visuals (T5)', () => {
    const thread = {
      to: '+14076012543',
      contact_id: 1113404603,
      uuid: 'test-uuid',
      unsubscribed_sms_at: null,
      first_name: 'Jane',
      last_name: 'Doe',
    };

    function mountWithConversation(messages) {
      // mountComponent spreads `options.data` as an object (not a data fn).
      return mountComponent({
        data: {
          selectedThread: thread,
          conversation: messages,
          threads: { [thread.to]: thread },
          threadLoading: false,
          globalLoading: false,
        },
      });
    }

    it('marks a pending outbound bubble with the pending lifecycle class and attr', async () => {
      wrapper = mountWithConversation([
        {
          _id: 'pending-1',
          message_id: 'pending-1',
          body: 'Sending…',
          pending: true,
          created_at: '2026-08-03T12:00:00Z',
        },
      ]);
      await nextTick();

      const bubble = wrapper.find('.message.account');
      expect(bubble.classes()).toContain('is-pending');
      expect(bubble.classes()).not.toContain('is-message-created');
      expect(bubble.attributes('data-message-lifecycle')).toBe('pending');
      expect(findApolloIconByIcon(wrapper, 'clock')).toBeDefined();
    });

    it('marks a message-created outbound bubble with the created border class', async () => {
      wrapper = mountWithConversation([
        {
          _id: 'msg-1',
          message_id: 'msg-1',
          body: 'On the wire',
          status: 'message-created',
          created_at: '2026-08-03T12:00:00Z',
        },
      ]);
      await nextTick();

      const bubble = wrapper.find('.message.account');
      expect(bubble.classes()).toContain('is-message-created');
      expect(bubble.classes()).not.toContain('is-pending');
      expect(bubble.attributes('data-message-lifecycle')).toBe(
        'message-created'
      );
      expect(findApolloIconByIcon(wrapper, 'clock')).toBeUndefined();
    });

    it('does not apply lifecycle classes to terminal sent bubbles', async () => {
      wrapper = mountWithConversation([
        {
          _id: 'msg-2',
          message_id: 'msg-2',
          body: 'Delivered copy',
          status: 'sent',
          sent_user: {
            uuid: 'u1',
            first_name: 'Jane',
            last_name: 'Doe',
            email: 'jane@xplor.com',
          },
          created_at: '2026-08-03T12:00:00Z',
        },
      ]);
      await nextTick();

      const bubble = wrapper.find('.message.account');
      expect(bubble.classes()).not.toContain('is-pending');
      expect(bubble.classes()).not.toContain('is-message-created');
      expect(bubble.attributes('data-message-lifecycle')).toBe('sent');
      expect(bubble.text()).toContain('Sent By');
      expect(bubble.text()).toContain('Jane');
    });

    it('does not apply outbound lifecycle classes to inbound bubbles', async () => {
      wrapper = mountWithConversation([
        {
          _id: 'msg-in',
          message_id: 'msg-in',
          body: 'Inbound',
          from: '+14076012543',
          status: 'message-created',
          pending: true,
          created_at: '2026-08-03T12:00:00Z',
        },
      ]);
      await nextTick();

      const bubble = wrapper.find('.message.own');
      expect(bubble.classes()).not.toContain('is-pending');
      expect(bubble.classes()).not.toContain('is-message-created');
      expect(bubble.attributes('data-message-lifecycle')).toBeUndefined();
    });
  });

  describe('sortedUnreadThreads', () => {
    it('orders unreadThreads by created_at descending', async () => {
      // Seed threads so created() skips fetchThreads (which would overwrite unreadThreads).
      wrapper = mountComponent({
        data: {
          threads: {
            '+10000000001': { contact_id: 1, unread: true },
          },
          unreadThreads: {
            '+10000000001': {
              to: '+10000000001',
              contact_id: 1,
              created_at: '2025-01-14 09:00:00',
              unread: true,
            },
            '+10000000002': {
              to: '+10000000002',
              contact_id: 2,
              created_at: '2025-01-15 10:00:00',
              unread: true,
            },
            '+10000000003': {
              to: '+10000000003',
              contact_id: 3,
              created_at: '2025-01-13 08:00:00',
              unread: true,
            },
          },
        },
      });
      await nextTick();

      const sorted = wrapper.vm.sortedUnreadThreads.map((t) => t.contact_id);
      expect(sorted).toEqual([2, 1, 3]);
    });
  });
});
