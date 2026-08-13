import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { nextTick, reactive } from 'vue';
import Conversations from '@/components/Inbox/Conversations.vue';
import * as api from '@/api';
import { inboxRealtimeClient } from '@/utils/inbox-realtime/inboxRealtimeClient';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getThreads: jest.fn(() => Promise.resolve({ threads: {}, unread: [] })),
  getContactMessages: jest.fn(() => Promise.resolve({ conversation: [] })),
  getUnreadThreads: jest.fn(() =>
    Promise.resolve({ threads: {}, unread: [], metadata: {} })
  ),
  searchContacts: jest.fn(() => Promise.resolve({ contacts: { data: [] } })),
  markThreadAsUnread: jest.fn(() => Promise.resolve({})),
  sendContactMessage: jest.fn(() => Promise.resolve({})),
}));

// Real composable + a fake M1 client double. The composable owns all
// WebSocket/router/mapper logic; the client double just captures the message
// listener the composable registers and lets the test replay fanout frames.
jest.mock('@/utils/inbox-realtime/inboxRealtimeClient', () => {
  const listeners = new Set();
  const stateListeners = new Set();
  const client = {
    onMessage: jest.fn((listener) => listeners.add(listener)),
    offMessage: jest.fn((listener) => listeners.delete(listener)),
    onStateChange: jest.fn((listener) => stateListeners.add(listener)),
    offStateChange: jest.fn((listener) => stateListeners.delete(listener)),
    start: jest.fn(),
    stop: jest.fn(),
    setSubscribedListener: jest.fn(),
    state: 'idle',
    isDegraded: false,
    disconnectedAt: null,
    __emit: (frame) => [...listeners].forEach((listener) => listener(frame)),
    __listenerCount: () => listeners.size,
  };
  return { __esModule: true, inboxRealtimeClient: client, default: client };
});

const THREAD = '+15551110001';
const CONTACT = 101;

let eventCounter = 0;
function receivedFrame(overrides = {}) {
  eventCounter += 1;
  const { event_id = `evt-${eventCounter}`, ...payloadOverrides } = overrides;
  return {
    type: 'message.received',
    event_id,
    payload: {
      conversation_id: `conv-${eventCounter}`,
      contact_id: CONTACT,
      message_id: `msg-${eventCounter}`,
      body: 'Inbound',
      to: THREAD,
      created_at: '2026-07-31T11:00:00Z',
      ...payloadOverrides,
    },
  };
}

function existingThreads() {
  return {
    [THREAD]: {
      to: THREAD,
      contact_id: CONTACT,
      body: 'Earlier',
      created_at: '2026-07-31T10:00:00Z',
      unread: false,
    },
  };
}

function mountConversations({
  featureFlags = {},
  state = {},
  getters = {},
  data = {},
} = {}) {
  const mocksOpts = createDefaultMocks({ featureFlags, state, getters });
  mocksOpts.mocks.$store.commit = jest.fn();
  const wrapper = mount(Conversations, {
    ...mocksOpts,
    data() {
      return { ...data };
    },
    attachTo: document.createElement('div'),
  });
  return { wrapper, store: mocksOpts.mocks.$store };
}

describe('Conversations.vue inbox realtime bridge', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('mount wiring (flag on)', () => {
    it('registers a single realtime listener without owning the client lifecycle', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: true },
        data: { threads: existingThreads() },
      });
      await flushPromises();

      expect(inboxRealtimeClient.onMessage).toHaveBeenCalledTimes(1);
      // The WebSocket lifecycle stays owned by Inbox.vue (M1).
      expect(inboxRealtimeClient.start).not.toHaveBeenCalled();
      expect(inboxRealtimeClient.stop).not.toHaveBeenCalled();

      wrapper.unmount();
    });

    it('applies a realtime patch to component-local state via the accessors', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: true },
        state: { user: { is_super: false, id: 42 } },
        data: { threads: existingThreads(), selectedThread: null },
      });
      await flushPromises();

      inboxRealtimeClient.__emit(receivedFrame());
      await nextTick();

      expect(wrapper.vm.threads[THREAD].unread).toBe(true);
      expect(wrapper.vm.unreadKeys).toContain(THREAD);
      expect(wrapper.vm.unreadThreads[THREAD]).toBeTruthy();

      wrapper.unmount();
    });

    it('refetches the thread list when a frame targets an unknown thread', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: true },
        data: { threads: {} },
      });
      await flushPromises();
      api.getThreads.mockClear();

      inboxRealtimeClient.__emit(
        receivedFrame({ to: '+19998887777', contact_id: 999 })
      );
      await nextTick();

      expect(api.getThreads).toHaveBeenCalled();

      wrapper.unmount();
    });

    it('tears down the realtime listener on unmount', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: true },
        data: { threads: existingThreads() },
      });
      await flushPromises();
      const listener = inboxRealtimeClient.onMessage.mock.calls[0][0];

      wrapper.unmount();

      expect(inboxRealtimeClient.offMessage).toHaveBeenCalledWith(listener);
      expect(inboxRealtimeClient.__listenerCount()).toBe(0);
    });
  });

  describe('flag off', () => {
    it('never instantiates the bridge and produces zero realtime side effects', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: false },
        data: { threads: existingThreads(), selectedThread: null },
      });
      await flushPromises();

      // The bridge is not even created while the flag is off.
      expect(wrapper.vm._inboxRealtime == null).toBe(true);
      expect(inboxRealtimeClient.onMessage).not.toHaveBeenCalled();

      inboxRealtimeClient.__emit(receivedFrame());
      await nextTick();

      expect(inboxRealtimeClient.onMessage).not.toHaveBeenCalled();
      expect(inboxRealtimeClient.start).not.toHaveBeenCalled();
      expect(wrapper.vm.threads[THREAD].unread).toBe(false);
      expect(wrapper.vm.unreadKeys).toEqual([]);

      wrapper.unmount();
    });

    it('sets up the bridge when the flag resolves on after mount', async () => {
      const flags = reactive({ inboxRealtimeEnabled: false });
      const { wrapper } = mountConversations({
        getters: { featureFlags: flags },
        data: { threads: existingThreads() },
      });
      await flushPromises();
      expect(wrapper.vm._inboxRealtime == null).toBe(true);
      expect(inboxRealtimeClient.onMessage).not.toHaveBeenCalled();

      flags.inboxRealtimeEnabled = true;
      await nextTick();

      expect(inboxRealtimeClient.onMessage).toHaveBeenCalledTimes(1);

      inboxRealtimeClient.__emit(receivedFrame());
      await nextTick();
      expect(wrapper.vm.threads[THREAD].unread).toBe(true);

      wrapper.unmount();
    });
  });

  describe('accessor mapping', () => {
    it('maps getters to All-tab page size and component-local state', async () => {
      const { wrapper } = mountConversations({
        featureFlags: {
          inboxRealtimeEnabled: false,
          inboxPaginationEnabled: true,
        },
        state: { user: { id: 777, current_account: { sms_unread: 0 } } },
        data: {
          threads: { a: { to: 'a' } },
          conversation: [],
          unreadKeys: ['k'],
          unreadThreads: { k: {} },
          activeTab: 'all',
          searchQuery: 'query',
          limit: 50,
          offset: 3,
          unreadLimit: 20,
          unreadOffset: 4,
          conversationLimit: 25,
          conversationOffset: 2,
          selectedThread: null,
        },
      });
      await flushPromises();

      const accessors = wrapper.vm.buildInboxRealtimeAccessors();

      expect(accessors.getThreads()).toBe(wrapper.vm.threads);
      expect(accessors.getConversation()).toBe(wrapper.vm.conversation);
      expect(accessors.getUnreadKeys()).toBe(wrapper.vm.unreadKeys);
      expect(accessors.getUnreadThreads()).toBe(wrapper.vm.unreadThreads);
      expect(accessors.getActiveTab()).toBe('all');
      expect(accessors.getSearchQuery()).toBe('query');
      expect(accessors.getLimit()).toBe(50);
      expect(accessors.getConversationLimit()).toBe(25);
      expect(accessors.getActiveThread()).toBe(wrapper.vm.selectedThread);
      expect(accessors.getCurrentUserId()).toBe(777);

      wrapper.unmount();
    });

    it('resets offsets to the first page for a wholesale reconcile replace', async () => {
      const { wrapper } = mountConversations({
        featureFlags: {
          inboxRealtimeEnabled: false,
          inboxPaginationEnabled: true,
        },
        state: { user: { current_account: { sms_unread: 0 } } },
        data: {
          threads: { a: { to: 'a' } },
          activeTab: 'all',
          offset: 3,
          unreadOffset: 4,
          conversationOffset: 2,
        },
      });
      await flushPromises();

      const accessors = wrapper.vm.buildInboxRealtimeAccessors();

      // Even after loading later pages, reconcile fetches page 1.
      expect(accessors.getOffset()).toBe(1);
      expect(accessors.getConversationOffset()).toBe(1);

      wrapper.unmount();
    });

    it('surfaces the Unread-tab page size but still resets the offset', async () => {
      const { wrapper } = mountConversations({
        featureFlags: {
          inboxRealtimeEnabled: false,
          inboxPaginationEnabled: true,
        },
        state: { user: { current_account: { sms_unread: 0 } } },
        data: {
          threads: { a: { to: 'a' } },
          activeTab: 'unread',
          limit: 50,
          offset: 3,
          unreadLimit: 20,
          unreadOffset: 4,
        },
      });
      await flushPromises();

      const accessors = wrapper.vm.buildInboxRealtimeAccessors();

      expect(accessors.getLimit()).toBe(20);
      expect(accessors.getOffset()).toBe(1);

      wrapper.unmount();
    });

    it('returns undefined pagination params when pagination is off', async () => {
      const { wrapper } = mountConversations({
        featureFlags: {
          inboxRealtimeEnabled: false,
          inboxPaginationEnabled: false,
        },
        data: {
          threads: { a: { to: 'a' } },
          limit: 50,
          offset: 3,
          conversationLimit: 25,
          conversationOffset: 2,
        },
      });
      await flushPromises();

      const accessors = wrapper.vm.buildInboxRealtimeAccessors();

      // Non-paginated inbox: reconcile must fetch the full list, not a page.
      expect(accessors.getLimit()).toBeUndefined();
      expect(accessors.getOffset()).toBeUndefined();
      expect(accessors.getConversationLimit()).toBeUndefined();
      expect(accessors.getConversationOffset()).toBeUndefined();

      wrapper.unmount();
    });

    it('setters replace the corresponding slice wholesale', async () => {
      const { wrapper, store } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: false },
        data: { threads: { x: {} } },
      });
      await flushPromises();

      const accessors = wrapper.vm.buildInboxRealtimeAccessors();

      const nextThreads = { t1: { to: 't1' } };
      accessors.setThreads(nextThreads, { total_count: 9 });
      expect(wrapper.vm.threads).toEqual(nextThreads);
      expect(wrapper.vm.totalThreadCount).toBe(9);

      accessors.setConversation([{ _id: 'c1' }]);
      expect(wrapper.vm.conversation).toEqual([{ _id: 'c1' }]);

      accessors.setUnreadKeys(['u1']);
      expect(wrapper.vm.unreadKeys).toEqual(['u1']);

      accessors.setUnreadThreads({ u1: {} });
      expect(wrapper.vm.unreadThreads).toEqual({ u1: {} });

      accessors.setAccountUnreadCount(4);
      expect(store.commit).toHaveBeenCalledWith('UPDATE_SMS_UNREAD', 4);

      wrapper.unmount();
    });

    it('setConversation no-ops when forThreadKey does not match the selected thread', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: false },
        data: {
          threads: existingThreads(),
          selectedThread: null,
          conversation: [{ _id: 'keep-me' }],
        },
      });
      await flushPromises();

      wrapper.vm.selectedThread = existingThreads()[THREAD];
      const accessors = wrapper.vm.buildInboxRealtimeAccessors();

      accessors.setConversation([{ _id: 'stale-a' }], '+15550009999');
      expect(wrapper.vm.conversation).toEqual([{ _id: 'keep-me' }]);

      accessors.setConversation([{ _id: 'fresh' }], THREAD);
      expect(wrapper.vm.conversation).toEqual([{ _id: 'fresh' }]);

      wrapper.unmount();
    });

    it('setThreads preserves an in-progress new-message draft on a full replace', async () => {
      const draft = {
        contact_id: 'new-message',
        isNewMessage: true,
        body: 'half typed',
      };
      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: false },
        data: { threads: { 'new-message': draft, [THREAD]: { to: THREAD } } },
      });
      await flushPromises();

      wrapper.vm.buildInboxRealtimeAccessors().setThreads({ t1: { to: 't1' } });

      expect(wrapper.vm.threads['new-message']).toEqual(draft);
      expect(wrapper.vm.threads.t1).toEqual({ to: 't1' });

      wrapper.unmount();
    });

    it('resets All-list and conversation cursors on a reconcile setThreads', async () => {
      const { wrapper } = mountConversations({
        featureFlags: {
          inboxRealtimeEnabled: false,
          inboxPaginationEnabled: true,
        },
        state: { user: { current_account: { sms_unread: 0 } } },
        data: {
          threads: { a: { to: 'a' } },
          offset: 4,
          hasMoreThreads: false,
          conversationOffset: 3,
          hasMoreMessages: false,
        },
      });
      await flushPromises();

      // Two args = reconcile wholesale replace (page 1 + metadata).
      wrapper.vm
        .buildInboxRealtimeAccessors()
        .setThreads({ t1: { to: 't1' } }, { total_count: 5, page_count: 3 });

      expect(wrapper.vm.offset).toBe(1);
      expect(wrapper.vm.hasMoreThreads).toBe(true);
      expect(wrapper.vm.conversationOffset).toBe(1);
      expect(wrapper.vm.hasMoreMessages).toBe(true);

      wrapper.unmount();
    });

    it('resets Unread-list and conversation cursors on a reconcile setUnreadThreads', async () => {
      const { wrapper } = mountConversations({
        featureFlags: {
          inboxRealtimeEnabled: false,
          inboxPaginationEnabled: true,
        },
        state: { user: { current_account: { sms_unread: 0 } } },
        data: {
          threads: { a: { to: 'a' } },
          activeTab: 'unread',
          unreadOffset: 5,
          hasMoreUnread: false,
          conversationOffset: 3,
          hasMoreMessages: false,
        },
      });
      await flushPromises();

      wrapper.vm
        .buildInboxRealtimeAccessors()
        .setUnreadThreads({ u1: { to: 'u1' } }, ['u1']);

      expect(wrapper.vm.unreadOffset).toBe(2);
      expect(wrapper.vm.hasMoreUnread).toBe(true);
      expect(wrapper.vm.conversationOffset).toBe(1);
      expect(wrapper.vm.hasMoreMessages).toBe(true);

      wrapper.unmount();
    });

    it('does not reset pagination cursors on a fanout setThreads', async () => {
      const { wrapper } = mountConversations({
        featureFlags: {
          inboxRealtimeEnabled: false,
          inboxPaginationEnabled: true,
        },
        state: { user: { current_account: { sms_unread: 0 } } },
        data: {
          threads: { a: { to: 'a' } },
          offset: 4,
          hasMoreThreads: false,
          conversationOffset: 3,
          hasMoreMessages: false,
        },
      });
      await flushPromises();

      // Single arg = fanout patch: cursors must be left untouched.
      wrapper.vm.buildInboxRealtimeAccessors().setThreads({ t1: { to: 't1' } });

      expect(wrapper.vm.offset).toBe(4);
      expect(wrapper.vm.hasMoreThreads).toBe(false);
      expect(wrapper.vm.conversationOffset).toBe(3);
      expect(wrapper.vm.hasMoreMessages).toBe(false);

      wrapper.unmount();
    });

    it('refetchThreads refetches the All list on the All tab', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: false },
        data: { threads: { x: {} }, activeTab: 'all' },
      });
      await flushPromises();
      const allSpy = jest.spyOn(wrapper.vm, 'fetchThreadsWithoutSelect');
      const unreadSpy = jest
        .spyOn(wrapper.vm, 'fetchUnreadThreads')
        .mockImplementation(() => {});

      wrapper.vm.buildInboxRealtimeAccessors().refetchThreads();

      expect(allSpy).toHaveBeenCalledTimes(1);
      expect(allSpy).toHaveBeenCalledWith({ silent: true });
      expect(unreadSpy).not.toHaveBeenCalled();

      wrapper.unmount();
    });

    it('refetchThreads refetches the Unread list on the Unread tab', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: false },
        data: { threads: { x: {} }, activeTab: 'unread' },
      });
      await flushPromises();
      const allSpy = jest.spyOn(wrapper.vm, 'fetchThreadsWithoutSelect');
      const unreadSpy = jest
        .spyOn(wrapper.vm, 'fetchUnreadThreads')
        .mockImplementation(() => {});

      wrapper.vm.buildInboxRealtimeAccessors().refetchThreads();

      expect(unreadSpy).toHaveBeenCalledWith(true, { silent: true });
      expect(allSpy).not.toHaveBeenCalled();

      wrapper.unmount();
    });

    it('All-tab mapper fallback syncs unreadThreads for page keys (F4)', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxPaginationEnabled: true },
        data: {
          activeTab: 'all',
          threads: existingThreads(),
          unreadThreads: {
            [THREAD]: { to: THREAD, body: 'stale', unread: true },
            other: { to: 'other', body: 'off-page', unread: true },
          },
          globalLoading: false,
        },
      });
      await flushPromises();

      wrapper.vm.unreadThreads = {
        [THREAD]: { to: THREAD, body: 'stale', unread: true },
        other: { to: 'other', body: 'off-page', unread: true },
      };
      wrapper.vm.globalLoading = false;
      api.getThreads.mockResolvedValueOnce({
        threads: {
          [THREAD]: {
            to: THREAD,
            body: 'fresh',
            created_at: '2026-08-06T12:00:00Z',
          },
        },
        unread: [THREAD],
      });

      wrapper.vm.buildInboxRealtimeAccessors().refetchThreads();
      await flushPromises();

      expect(wrapper.vm.unreadThreads[THREAD].body).toBe('fresh');
      expect(wrapper.vm.unreadThreads.other.body).toBe('off-page');
      wrapper.unmount();
    });

    it('All-tab fallback with omitted unread keeps membership (F4)', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxPaginationEnabled: true },
        data: {
          activeTab: 'all',
          threads: existingThreads(),
          unreadThreads: {
            [THREAD]: { to: THREAD, body: 'stale', unread: true },
          },
          globalLoading: false,
        },
      });
      await flushPromises();

      wrapper.vm.unreadThreads = {
        [THREAD]: { to: THREAD, body: 'stale', unread: true },
      };
      wrapper.vm.globalLoading = false;
      // unread omitted → preview-only sync (must not clear membership via []).
      api.getThreads.mockResolvedValueOnce({
        threads: {
          [THREAD]: {
            to: THREAD,
            body: 'fresh',
            created_at: '2026-08-06T12:00:00Z',
          },
        },
      });

      wrapper.vm.buildInboxRealtimeAccessors().refetchThreads();
      await flushPromises();

      expect(wrapper.vm.unreadThreads[THREAD]).toEqual(
        expect.objectContaining({ body: 'fresh', unread: true })
      );
      wrapper.unmount();
    });

    it('Unread-tab mapper fallback syncs overlapping All preview (F4)', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxPaginationEnabled: true },
        data: {
          activeTab: 'unread',
          threads: existingThreads(),
          hasMoreUnread: true,
          globalLoading: false,
          loadingMoreUnread: false,
        },
      });
      await flushPromises();

      wrapper.vm.threads = existingThreads();
      wrapper.vm.globalLoading = false;
      wrapper.vm.loadingMoreUnread = false;
      wrapper.vm.hasMoreUnread = true;
      api.getUnreadThreads.mockResolvedValueOnce({
        threads: {
          [THREAD]: {
            to: THREAD,
            body: 'fresh unread',
            created_at: '2026-08-06T12:00:00Z',
          },
        },
        metadata: { page_count: 1 },
      });

      wrapper.vm.buildInboxRealtimeAccessors().refetchThreads();
      await flushPromises();

      expect(wrapper.vm.threads[THREAD].body).toBe('fresh unread');
      wrapper.unmount();
    });
  });

  describe('optimistic send (T4)', () => {
    const selectedThread = {
      to: THREAD,
      contact_id: CONTACT,
      body: 'Earlier',
      created_at: '2026-07-31T10:00:00Z',
      unsubscribed_sms_at: null,
    };

    function mountForSend(overrides = {}) {
      const { data: dataOverrides, featureFlags, ...rest } = overrides;
      return mountConversations({
        featureFlags: { inboxRealtimeEnabled: true, ...featureFlags },
        state: {
          user: {
            is_super: false,
            id: 42,
            first_name: 'Testman',
            last_name: 'Jones',
            email: 'tj@test.com',
            uuid: 'user-uuid-1',
          },
        },
        data: {
          threads: existingThreads(),
          selectedThread,
          conversation: [
            {
              _id: 'msg-older',
              message_id: 'msg-older',
              body: 'Earlier',
              created_at: '2026-07-31T10:00:00Z',
              from: THREAD,
            },
          ],
          body: 'Hello optimistic',
          ...dataOverrides,
        },
        ...rest,
      });
    }

    function echoCreatedForSend(overrides = {}) {
      inboxRealtimeClient.__emit({
        type: 'message.created',
        event_id: `evt-echo-${Math.random()}`,
        payload: {
          conversation_id: 'conv-echo-1',
          contact_id: CONTACT,
          message_id: 'msg-echo-1',
          body: 'Hello optimistic',
          to: THREAD,
          created_at: new Date().toISOString(),
          ...overrides,
        },
      });
    }

    beforeEach(() => {
      localStorage.getItem.mockReset();
      localStorage.setItem.mockReset();
      localStorage.removeItem.mockReset();
      api.sendContactMessage.mockReset();
      api.getThreads.mockClear();
      api.getContactMessages.mockClear();
    });

    it('inserts a pending placeholder immediately and skips the spinner and list refetch', async () => {
      let resolveSend;
      api.sendContactMessage.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveSend = resolve;
          })
      );

      const { wrapper } = mountForSend();
      await flushPromises();

      const fetchThreadsSpy = jest.spyOn(wrapper.vm, 'fetchThreads');
      const refreshSpy = jest.spyOn(wrapper.vm, 'refreshState');

      const sendPromise = wrapper.vm.sendMessage();
      await nextTick();

      expect(wrapper.vm.sendLoading).toBe(false);
      expect(wrapper.vm.body).toBe('');
      expect(localStorage.removeItem).toHaveBeenCalledWith(`draft-${CONTACT}`);

      expect(wrapper.vm.conversation).toHaveLength(2);
      const pending = wrapper.vm.conversation.find((m) => m.pending);
      expect(pending).toMatchObject({
        body: 'Hello optimistic',
        pending: true,
        sent_user: {
          first_name: 'Testman',
          last_name: 'Jones',
          email: 'tj@test.com',
          uuid: 'user-uuid-1',
        },
      });
      expect(pending._id).toMatch(/^pending-/);
      expect(pending).not.toHaveProperty('from');

      // Thread preview updated locally, no list refetch.
      expect(wrapper.vm.threads[THREAD]).toMatchObject({
        body: 'Hello optimistic',
      });
      expect(fetchThreadsSpy).not.toHaveBeenCalled();
      expect(refreshSpy).not.toHaveBeenCalled();

      resolveSend({ message_id: 'msg-real-1', message: 'Queued' });
      await sendPromise;
      wrapper.unmount();
    });

    it('re-keys the placeholder when the POST returns message_id', async () => {
      api.sendContactMessage.mockResolvedValue({
        message_id: 'msg-real-1',
        message: 'Queued',
      });

      const { wrapper } = mountForSend();
      await flushPromises();

      await wrapper.vm.sendMessage();

      expect(wrapper.vm.conversation).toHaveLength(2);
      const rekeyed = wrapper.vm.conversation.find(
        (m) => m.message_id === 'msg-real-1'
      );
      expect(rekeyed).toMatchObject({
        _id: 'msg-real-1',
        body: 'Hello optimistic',
        status: 'created',
        pending: true,
      });
      expect(
        wrapper.vm.conversation.some((m) =>
          String(m._id).startsWith('pending-')
        )
      ).toBe(false);

      wrapper.unmount();
    });

    it('settles the re-keyed row when the realtime echo arrives through the pipeline', async () => {
      api.sendContactMessage.mockResolvedValue({
        message_id: 'msg-real-1',
        message: 'Queued',
      });

      const { wrapper } = mountForSend();
      await flushPromises();

      await wrapper.vm.sendMessage();
      api.getContactMessages.mockClear();

      echoCreatedForSend({ message_id: 'msg-real-1' });
      await nextTick();

      const row = wrapper.vm.conversation.find(
        (m) => m.message_id === 'msg-real-1'
      );
      expect(row).not.toHaveProperty('pending');
      // Echo cancelled the missed-event safety: no targeted fetch.
      await flushPromises();
      expect(api.getContactMessages).not.toHaveBeenCalled();

      wrapper.unmount();
    });

    it('adopts the placeholder when the echo arrives before the POST resolves', async () => {
      let resolveSend;
      api.sendContactMessage.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveSend = resolve;
          })
      );

      const { wrapper } = mountForSend();
      await flushPromises();

      const sendPromise = wrapper.vm.sendMessage();
      await nextTick();

      // Echo lands first through the real realtime pipeline.
      echoCreatedForSend({ message_id: 'msg-real-1' });
      await nextTick();

      // No duplicate bubble: the placeholder was adopted and re-keyed.
      expect(wrapper.vm.conversation).toHaveLength(2);
      const adopted = wrapper.vm.conversation.find(
        (m) => m.message_id === 'msg-real-1'
      );
      expect(adopted).toBeDefined();
      expect(adopted).not.toHaveProperty('pending');

      // POST resolves after: the send settles silently (no safety fetch).
      api.getContactMessages.mockClear();
      resolveSend({ message_id: 'msg-real-1', message: 'Queued' });
      await sendPromise;
      await flushPromises();

      expect(wrapper.vm.conversation).toHaveLength(2);
      expect(api.getContactMessages).not.toHaveBeenCalled();

      wrapper.unmount();
    });

    it('falls back to the legacy refetch flow when the response has no message_id', async () => {
      api.sendContactMessage.mockResolvedValue({ message: 'Queued' });

      const { wrapper } = mountForSend();
      await flushPromises();

      const fetchThreadsSpy = jest
        .spyOn(wrapper.vm, 'fetchThreads')
        .mockResolvedValue();
      const selectThreadSpy = jest
        .spyOn(wrapper.vm, 'selectThread')
        .mockImplementation(() => {});
      const refreshSpy = jest
        .spyOn(wrapper.vm, 'refreshState')
        .mockImplementation(() => {});

      await wrapper.vm.sendMessage();

      expect(fetchThreadsSpy).toHaveBeenCalledTimes(1);
      expect(selectThreadSpy).toHaveBeenCalledWith(selectedThread, true);
      expect(refreshSpy).toHaveBeenCalledTimes(1);

      wrapper.unmount();
    });

    it('restores the draft and removes the placeholder on send failure', async () => {
      api.sendContactMessage.mockRejectedValue(new Error('send failed'));

      const { wrapper } = mountForSend();
      await flushPromises();

      await wrapper.vm.sendMessage();

      // Placeholder removed, composer/draft restored, error toast shown.
      expect(wrapper.vm.conversation).toHaveLength(1);
      expect(wrapper.vm.conversation.some((m) => m.pending)).toBe(false);
      expect(wrapper.vm.body).toBe('Hello optimistic');
      expect(localStorage.setItem).toHaveBeenCalledWith(
        `draft-${CONTACT}`,
        'Hello optimistic'
      );
      expect(wrapper.vm.$message).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'error' })
      );
      // Preview rolled back to the pre-send snapshot.
      expect(wrapper.vm.threads[THREAD]).toMatchObject({
        body: 'Earlier',
        created_at: '2026-07-31T10:00:00Z',
      });

      wrapper.unmount();
    });

    it('runs one targeted conversation fetch when no echo arrives within the safety window', async () => {
      jest.useFakeTimers({ doNotFake: ['setImmediate'] });
      try {
        api.sendContactMessage.mockResolvedValue({
          message_id: 'msg-real-1',
          message: 'Queued',
        });
        api.getContactMessages.mockResolvedValue({
          conversation: [
            {
              message_id: 'msg-real-1',
              body: 'Hello optimistic',
              created_at: '2026-08-03T12:00:00Z',
              status: 'sent',
            },
          ],
        });

        const { wrapper } = mountForSend();
        await flushPromises();

        await wrapper.vm.sendMessage();
        api.getContactMessages.mockClear();

        jest.advanceTimersByTime(30000);
        await flushPromises();

        expect(api.getContactMessages).toHaveBeenCalledTimes(1);
        const row = wrapper.vm.conversation.find(
          (m) => m.message_id === 'msg-real-1'
        );
        expect(row).toMatchObject({ status: 'sent' });
        expect(row).not.toHaveProperty('pending');
        // Never a list refetch.
        expect(api.getThreads).not.toHaveBeenCalled();

        wrapper.unmount();
      } finally {
        jest.useRealTimers();
      }
    });

    it('flows resendMessage through the same optimistic lifecycle', async () => {
      api.sendContactMessage.mockResolvedValue({
        message_id: 'msg-real-9',
        message: 'Queued',
      });

      const { wrapper } = mountForSend();
      await flushPromises();

      wrapper.vm.resendMessage({
        body: 'Resend me',
        original_message_sid: 'SMFAILED1',
      });
      await nextTick();
      await flushPromises();

      expect(api.sendContactMessage).toHaveBeenCalledWith({
        contact_id: CONTACT,
        body: 'Resend me',
        original_message_sid: 'SMFAILED1',
        resend: true,
      });
      const rekeyed = wrapper.vm.conversation.find(
        (m) => m.message_id === 'msg-real-9'
      );
      expect(rekeyed).toMatchObject({ body: 'Resend me', status: 'created' });

      wrapper.unmount();
    });

    it('keeps the exact legacy flow while the flag is off', async () => {
      api.sendContactMessage.mockResolvedValue({ message: 'Queued' });

      const { wrapper } = mountConversations({
        featureFlags: { inboxRealtimeEnabled: false },
        data: {
          threads: existingThreads(),
          selectedThread,
          conversation: [],
          body: 'Legacy body',
        },
      });
      await flushPromises();

      const fetchThreadsSpy = jest
        .spyOn(wrapper.vm, 'fetchThreads')
        .mockResolvedValue();
      const selectThreadSpy = jest
        .spyOn(wrapper.vm, 'selectThread')
        .mockImplementation(() => {});
      const refreshSpy = jest
        .spyOn(wrapper.vm, 'refreshState')
        .mockImplementation(() => {});

      await wrapper.vm.sendMessage();

      // Spinner path ran, no optimistic placeholder, legacy refetch ran.
      expect(wrapper.vm.conversation.some((m) => m.pending)).toBe(false);
      expect(fetchThreadsSpy).toHaveBeenCalledTimes(1);
      expect(selectThreadSpy).toHaveBeenCalledWith(selectedThread, true);
      expect(refreshSpy).toHaveBeenCalledTimes(1);

      wrapper.unmount();
    });
  });

  describe('REST fallback request-generation guards (F8 / T6)', () => {
    function defer() {
      let resolve;
      const promise = new Promise((r) => {
        resolve = r;
      });
      return { promise, resolve: (value) => resolve(value) };
    }

    function allPage(to, contactId) {
      return {
        threads: { [to]: { to, contact_id: contactId } },
        unread: [],
        metadata: { total_count: 1, unread_count: 0, page_count: 1 },
      };
    }

    function unreadPage(to, contactId) {
      return {
        threads: { [to]: { to, contact_id: contactId, unread: true } },
        unread: [to],
        metadata: { total_count: 1, unread_count: 1, page_count: 1 },
      };
    }

    it('rejects an older out-of-order fetchThreadsWithoutSelect response', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxPaginationEnabled: true },
        data: { threads: existingThreads() },
      });
      await flushPromises();

      const first = defer();
      api.getThreads
        .mockImplementationOnce(() => first.promise)
        .mockResolvedValueOnce(allPage('+15550000002', 2));

      wrapper.vm.fetchThreadsWithoutSelect();
      wrapper.vm.fetchThreadsWithoutSelect();
      first.resolve(allPage('+15550000001', 1));
      await flushPromises();

      expect(wrapper.vm.threads).toEqual(allPage('+15550000002', 2).threads);
      expect(wrapper.vm.threads['+15550000001']).toBeUndefined();
      expect(wrapper.vm.globalLoading).toBe(false);
      wrapper.unmount();
    });

    it('silent fetchThreadsWithoutSelect does not set globalLoading', async () => {
      const { wrapper } = mountConversations({
        featureFlags: {
          inboxPaginationEnabled: true,
          inboxRealtimeEnabled: true,
        },
        data: { threads: existingThreads() },
      });
      await flushPromises();

      const pending = defer();
      api.getThreads.mockImplementationOnce(() => pending.promise);

      wrapper.vm.fetchThreadsWithoutSelect({ silent: true });
      expect(wrapper.vm.globalLoading).toBe(false);

      pending.resolve(allPage('+15550000002', 2));
      await flushPromises();

      expect(wrapper.vm.globalLoading).toBe(false);
      expect(wrapper.vm.threads).toEqual(allPage('+15550000002', 2).threads);
      wrapper.unmount();
    });

    it('silent unread reset clears loadingMoreUnread left by a superseded load', async () => {
      const { wrapper } = mountConversations({
        featureFlags: {
          inboxPaginationEnabled: true,
          inboxRealtimeEnabled: true,
        },
        data: {
          threads: existingThreads(),
          activeTab: 'unread',
          hasMoreUnread: true,
        },
      });
      await flushPromises();

      const first = defer();
      api.getUnreadThreads
        .mockImplementationOnce(() => first.promise)
        .mockResolvedValueOnce(unreadPage('+15550000002', 2));

      wrapper.vm.fetchUnreadThreads();
      expect(wrapper.vm.loadingMoreUnread).toBe(true);

      wrapper.vm.fetchUnreadThreads(true, { silent: true });
      await flushPromises();

      expect(wrapper.vm.loadingMoreUnread).toBe(false);

      first.resolve(unreadPage('+15550000001', 1));
      await flushPromises();

      expect(wrapper.vm.loadingMoreUnread).toBe(false);
      expect(wrapper.vm.unreadThreads['+15550000002']).toBeDefined();
      expect(wrapper.vm.unreadThreads['+15550000001']).toBeUndefined();
      wrapper.unmount();
    });

    it('shares threadsFetchGeneration across WithoutSelect and fetchThreads', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxPaginationEnabled: true },
        data: { threads: existingThreads() },
      });
      await flushPromises();

      const withoutSelect = defer();
      api.getThreads
        .mockImplementationOnce(() => withoutSelect.promise)
        .mockResolvedValueOnce(allPage('+15550000099', 99));

      wrapper.vm.fetchThreadsWithoutSelect();
      wrapper.vm.fetchThreads(true);
      withoutSelect.resolve(allPage('+15550000001', 1));
      await flushPromises();

      expect(wrapper.vm.threads).toEqual(allPage('+15550000099', 99).threads);
      expect(wrapper.vm.threads['+15550000001']).toBeUndefined();
      wrapper.unmount();
    });

    it('lets a concurrent unread reset win over an older in-flight response', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxPaginationEnabled: true },
        data: {
          threads: existingThreads(),
          unreadThreads: unreadPage(THREAD, CONTACT).threads,
          unreadKeys: [THREAD],
          activeTab: 'unread',
          hasMoreUnread: true,
        },
      });
      await flushPromises();

      const first = defer();
      api.getUnreadThreads
        .mockImplementationOnce(() => first.promise)
        .mockResolvedValueOnce(unreadPage('+15552220002', 202));

      // Reset while a load is in flight must still start (not early-return
      // after clearing), and the newer response must win.
      const older = wrapper.vm.fetchUnreadThreads(false);
      const newer = wrapper.vm.fetchUnreadThreads(true);
      expect(api.getUnreadThreads).toHaveBeenCalledTimes(2);

      first.resolve(unreadPage('+15553330003', 303));
      await older;
      await newer;
      await flushPromises();

      expect(wrapper.vm.unreadThreads).toEqual(
        unreadPage('+15552220002', 202).threads
      );
      expect(wrapper.vm.unreadKeys).toEqual(['+15552220002']);
      expect(wrapper.vm.unreadThreads['+15553330003']).toBeUndefined();
      expect(wrapper.vm.globalLoading).toBe(false);
      expect(wrapper.vm.loadingMoreUnread).toBe(false);
      wrapper.unmount();
    });

    it('keeps globalLoading until overlapping All and Unread fetches settle', async () => {
      const { wrapper } = mountConversations({
        featureFlags: { inboxPaginationEnabled: true },
        data: {
          threads: existingThreads(),
          unreadThreads: unreadPage(THREAD, CONTACT).threads,
          unreadKeys: [THREAD],
          hasMoreUnread: true,
        },
      });
      await flushPromises();

      const threadsFetch = defer();
      api.getThreads.mockImplementationOnce(() => threadsFetch.promise);
      api.getUnreadThreads.mockResolvedValueOnce(
        unreadPage('+15552220002', 202)
      );

      // All reset empties threads; unread finishing first must not clear the
      // shared spinner or the empty-state check can flash.
      wrapper.vm.fetchThreads(true);
      expect(Object.keys(wrapper.vm.threads)).toHaveLength(0);
      expect(wrapper.vm.globalLoading).toBe(true);

      await wrapper.vm.fetchUnreadThreads(true);
      await flushPromises();
      expect(wrapper.vm.listFetchInFlight).toBeGreaterThan(0);
      expect(wrapper.vm.globalLoading).toBe(true);
      expect(Object.keys(wrapper.vm.threads)).toHaveLength(0);

      threadsFetch.resolve(allPage('+15550000099', 99));
      await flushPromises();

      expect(wrapper.vm.listFetchInFlight).toBe(0);
      expect(wrapper.vm.globalLoading).toBe(false);
      expect(wrapper.vm.threads['+15550000099']).toBeDefined();
      wrapper.unmount();
    });
  });
});
