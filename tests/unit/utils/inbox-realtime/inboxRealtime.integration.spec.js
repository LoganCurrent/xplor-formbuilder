import { nextTick } from 'vue';
import { createStore } from 'vuex';
import { generateCognitoIdToken } from '@/api/auth.api';
import {
  getContactMessages,
  getThreads,
  getUnreadThreads,
} from '@/api/messages.api';
import { getThreadKey } from '@/utils/inboxThread';
import * as conversationIdIndex from '@/utils/inbox-realtime/conversationIdIndex';
import { createEventDedupeStore } from '@/utils/inbox-realtime/eventDedupeStore';
import { createInboxEventRouter } from '@/utils/inbox-realtime/inboxEventRouter';
import {
  InboxRealtimeClient,
  InboxRealtimeState,
} from '@/utils/inbox-realtime/inboxRealtimeClient';
import { createInboxReconcileService } from '@/utils/inbox-realtime/inboxReconcileService';
import {
  findMessageIndexByMessageId,
  insertMessageByCreatedAt,
  mapInboxEvent,
  mergeWithStatusGuard,
} from '@/utils/inbox-realtime/inboxStateMapper';
import {
  OPTIMISTIC_SEND_ECHO_TIMEOUT_MS,
  OptimisticSendService,
} from '@/utils/inbox-realtime/optimisticSendService';
import { useInboxRealtime } from '@/utils/inbox-realtime/useInboxRealtime';
import { useInboxRealtimeState } from '@/utils/inbox-realtime/useInboxRealtimeState';

jest.mock('@/api/auth.api', () => ({
  generateCognitoIdToken: jest.fn(),
}));

jest.mock('@/api/messages.api', () => ({
  getThreads: jest.fn(),
  getUnreadThreads: jest.fn(),
  getContactMessages: jest.fn(),
}));

jest.mock('@/api/users.api', () => ({
  getAccountScopedUser: jest.fn(),
}));

/**
 * End-to-end integration specs for the inbox-realtime module (plan §9 Phase 5
 * Task 5.1, §10; optimistic-send T6). Each scenario wires the REAL pipeline:
 *
 *   InboxRealtimeClient (fake WebSocket + injectable clock)
 *     -> InboxEventRouter (real FIFO dedupe store)
 *     -> mapInboxEvent (real mapper, real conversationIdIndex)
 *     -> useInboxRealtimeState bridge (accessor-backed component state)
 *     -> OptimisticSendService (outbound lifecycle; injectable clock/API)
 *     -> inboxReconcileService (mocked `@/api` REST layer)
 *
 * No live WebSocket or deployed backend is required. Frame fixtures follow
 * the flat envelope contract from `xcs-inbox-api/docs/realtime-websocket-api.md`
 * (top-level `type`, `event_id`, and `timestamp` alongside the event-specific
 * fields); one scenario pins the payload-wrapped normalizer path.
 */

const BASE_URL = 'wss://inbox.example.com/connect';
const ID_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.payload.sig';
const ACCOUNT_UUID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

const THREAD = '+15551110001';
const CONTACT = 101;
const CONV = 'conv-1';
const CURRENT_USER_ID = 42;
const CURRENT_USER = {
  id: CURRENT_USER_ID,
  first_name: 'Test',
  last_name: 'Sender',
  email: 'sender@example.com',
  uuid: 'user-uuid-sender',
};

const OLDER_AT = '2026-07-31T10:00:00Z';
const NEWER_AT = '2026-07-31T11:00:00Z';
const EVENT_AT = '2026-07-31T12:00:00Z';
const SEND_AT = '2026-08-03T12:00:00.000Z';
const OUTBOUND_BODY = 'Outbound hello';

const WEBSOCKET_OPEN = 1;

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Drain chained microtasks (REST promise -> bridge -> router flush). */
const settle = async () => {
  for (let i = 0; i < 5; i += 1) {
    await flushPromises();
  }
};

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Minimal fake WebSocket that records sent frames and exposes lifecycle hooks. */
class FakeWebSocket {
  constructor(url) {
    this.url = url;
    this.readyState = WEBSOCKET_OPEN;
    this.sent = [];
    this.closed = false;
    this.onopen = null;
    this.onmessage = null;
    this.onerror = null;
    this.onclose = null;
    FakeWebSocket.instances.push(this);
  }

  send(data) {
    this.sent.push(data);
  }

  close() {
    this.closed = true;
  }

  emitOpen() {
    this.onopen?.({});
  }

  emitMessage(frame) {
    const data = typeof frame === 'string' ? frame : JSON.stringify(frame);
    this.onmessage?.({ data });
  }

  emitClose(event = {}) {
    this.onclose?.(event);
  }
}
FakeWebSocket.instances = [];

function createClock() {
  const timeouts = [];
  return {
    setInterval: jest.fn(() => 'ping-timer-id'),
    clearInterval: jest.fn(),
    setTimeout: jest.fn((cb, delay) => {
      timeouts.push({ cb, delay });
      return `timeout-id-${timeouts.length}`;
    }),
    clearTimeout: jest.fn(),
    _timeouts: timeouts,
  };
}

/** Invoke the most recently scheduled backoff timer callback. */
function fireLastTimeout(clock) {
  const entry = clock._timeouts[clock._timeouts.length - 1];
  entry.cb();
  return entry;
}

function createLogger() {
  return {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
}

/** Real (reactive) Vuex store mirroring the getters the composables read. */
function makeStore({
  inboxRealtimeEnabled = null,
  inboxUnknownContactThreadsEnabled = null,
  multiAccountEnabled = false,
  routeAccountId = null,
  user = {
    is_super: false,
    ...CURRENT_USER,
    current_account: { id: 7, uuid: ACCOUNT_UUID },
  },
} = {}) {
  return createStore({
    state: {
      featureFlags: {
        inboxRealtimeEnabled,
        inboxUnknownContactThreadsEnabled,
        multiAccountEnabled,
      },
      routeAccountId,
      user,
    },
    getters: {
      featureFlags: (state) => state.featureFlags,
      routeAccountId: (state) => state.routeAccountId ?? null,
      accountContextId: (state) => {
        if (
          state.featureFlags.multiAccountEnabled &&
          state.routeAccountId != null &&
          state.routeAccountId !== ''
        ) {
          return state.routeAccountId;
        }
        return state.user?.current_account?.id ?? null;
      },
    },
    mutations: {
      setFlag: (state, value) => {
        state.featureFlags.inboxRealtimeEnabled = value;
      },
    },
  });
}

/** Jest-fn accessors backed by a mutable component-state double. */
function makeAccessors(stateOverrides = {}) {
  const state = {
    threads: {
      [THREAD]: {
        to: THREAD,
        contact_id: CONTACT,
        conversation_id: CONV,
        body: 'Earlier',
        created_at: OLDER_AT,
      },
    },
    conversation: [
      {
        message_id: 'msg-0',
        body: 'Earlier',
        created_at: OLDER_AT,
        status: 'sent',
        sid: 'SM0',
      },
    ],
    unreadKeys: [],
    unreadThreads: {},
    activeTab: 'all',
    searchQuery: '',
    limit: 100,
    offset: 1,
    conversationLimit: 50,
    conversationOffset: 1,
    activeThread: { to: THREAD, contact_id: CONTACT, conversation_id: CONV },
    currentUserId: CURRENT_USER_ID,
    currentUser: CURRENT_USER,
    composerBody: OUTBOUND_BODY,
    ...stateOverrides,
  };

  const accessors = {
    getThreads: jest.fn(() => state.threads),
    setThreads: jest.fn((threads) => {
      state.threads = threads;
    }),
    getConversation: jest.fn(() => state.conversation),
    setConversation: jest.fn((conversation) => {
      state.conversation = conversation;
    }),
    getUnreadKeys: jest.fn(() => state.unreadKeys),
    setUnreadKeys: jest.fn((unreadKeys) => {
      state.unreadKeys = unreadKeys;
    }),
    getUnreadThreads: jest.fn(() => state.unreadThreads),
    setUnreadThreads: jest.fn((unreadThreads) => {
      state.unreadThreads = unreadThreads;
    }),
    getActiveTab: jest.fn(() => state.activeTab),
    getSearchQuery: jest.fn(() => state.searchQuery),
    getLimit: jest.fn(() => state.limit),
    getOffset: jest.fn(() => state.offset),
    getConversationLimit: jest.fn(() => state.conversationLimit),
    getConversationOffset: jest.fn(() => state.conversationOffset),
    getActiveThread: jest.fn(() => state.activeThread),
    getCurrentUserId: jest.fn(() => state.currentUserId),
    getCurrentUser: jest.fn(() => state.currentUser),
    setAccountUnreadCount: jest.fn(),
    refetchThreads: jest.fn(),
    // Other-tab/user Sent By attribution (T5): one conversation-scoped GET + merge.
    refetchOpenConversation: jest.fn(async () => {
      const response = await getContactMessages(
        CONTACT,
        state.conversationLimit,
        state.conversationOffset
      );
      const serverMessages = response?.conversation || [];
      let conversation = [...(state.conversation ?? [])];
      for (const serverMsg of serverMessages) {
        const serverId = serverMsg.message_id ?? serverMsg._id;
        if (serverId == null) continue;
        const existingIdx = findMessageIndexByMessageId(conversation, serverId);
        if (existingIdx === -1) {
          conversation = insertMessageByCreatedAt(conversation, serverMsg);
        } else {
          conversation[existingIdx] = mergeWithStatusGuard(
            conversation[existingIdx],
            serverMsg
          );
          delete conversation[existingIdx].pending;
        }
      }
      accessors.setConversation(conversation);
    }),
    onOutboundEcho: jest.fn(),
    scrollToBottom: jest.fn(),
    state,
  };
  return accessors;
}

/** Flat-envelope frame aligned with `realtime-websocket-api.md`. */
function fanoutFrame(type, eventId, fields = {}) {
  return { type, event_id: eventId, timestamp: EVENT_AT, ...fields };
}

function messageReceivedFrame(eventId, fields = {}) {
  return fanoutFrame('message.received', eventId, {
    conversation_id: CONV,
    contact_id: CONTACT,
    message_id: 'msg-1',
    body: 'Inbound hello',
    to: THREAD,
    created_at: NEWER_AT,
    ...fields,
  });
}

function messageCreatedFrame(eventId, fields = {}) {
  return fanoutFrame('message.created', eventId, {
    conversation_id: CONV,
    contact_id: CONTACT,
    message_id: 'msg-out-1',
    body: OUTBOUND_BODY,
    to: THREAD,
    created_at: SEND_AT,
    ...fields,
  });
}

function messageSentFrame(eventId, fields = {}) {
  return fanoutFrame('message.sent', eventId, {
    conversation_id: CONV,
    message_id: 'msg-out-1',
    sid: 'SM-out-1',
    provider_sid: 'SM-out-1',
    status: 'sent',
    sent_at: NEWER_AT,
    ...fields,
  });
}

/**
 * Wire the full real pipeline. Only environment seams are faked: the
 * WebSocket transport, the clock, and the `@/api` REST/auth modules (mocked
 * at the module level above). When `withOptimisticSend` is true, also wires
 * the real {@link OptimisticSendService} behind the bridge's `onOutboundEcho`
 * accessor (T6 outbound lifecycle scenarios).
 */
function createHarness({
  flag = true,
  accessorState = {},
  mapEvent,
  withOptimisticSend = false,
} = {}) {
  const store = makeStore({ inboxRealtimeEnabled: flag });
  const clock = createClock();
  const logger = createLogger();
  const webSocketFactory = jest.fn((url) => new FakeWebSocket(url));
  const client = new InboxRealtimeClient({
    clock,
    logger,
    webSocketFactory,
    getBaseUrl: () => BASE_URL,
    random: () => 1,
  });
  const router = createInboxEventRouter({
    dedupeStore: createEventDedupeStore(),
    logger,
    isDev: false,
  });
  // Defaults intentionally resolve to the mocked `@/api/messages.api`
  // functions and the real getThreadKey / conversationIdIndex rebuild.
  const reconcileService = createInboxReconcileService();
  // Scheduler wiring is covered by useInboxRealtimeState unit tests; keep
  // this harness focused on the client → router → mapper/reconcile path.
  const scheduler = { start: jest.fn(), stop: jest.fn() };
  const rt = useInboxRealtimeState({
    store,
    client,
    router,
    reconcileService,
    scheduler,
    ...(mapEvent ? { mapEvent } : {}),
  });
  const accessors = makeAccessors(accessorState);

  let optimisticSend = null;
  let sendContactMessage = null;
  const optimisticTimers = [];

  if (withOptimisticSend) {
    sendContactMessage = jest.fn();
    let uuidCounter = 0;
    optimisticSend = new OptimisticSendService({
      sendContactMessage,
      getOpenThreadKey: () => {
        const active = accessors.getActiveThread();
        return active == null ? null : (getThreadKey(active) ?? null);
      },
      getConversation: () => accessors.getConversation(),
      setConversation: (conversation) =>
        accessors.setConversation(conversation),
      getThreads: () => accessors.getThreads(),
      setThreads: (threads) => accessors.setThreads(threads),
      getUnreadThreads: () => accessors.getUnreadThreads(),
      setUnreadThreads: (unreadThreads) =>
        accessors.setUnreadThreads(unreadThreads),
      getComposerBody: () => accessors.state.composerBody,
      setComposerBody: (body) => {
        accessors.state.composerBody = body;
      },
      getDraft: () => null,
      setDraft: jest.fn(),
      clearDraft: jest.fn(),
      getCurrentUser: () => accessors.getCurrentUser(),
      getThread: (threadKey) =>
        accessors.getThreads()?.[threadKey] ??
        accessors.getUnreadThreads()?.[threadKey] ??
        null,
      fetchConversationPage: () =>
        getContactMessages(
          CONTACT,
          accessors.getConversationLimit(),
          accessors.getConversationOffset()
        ),
      onLegacySuccess: jest.fn(),
      notify: jest.fn(),
      scrollToBottom: jest.fn(),
      now: () => SEND_AT,
      randomId: () => `uuid-${++uuidCounter}`,
      setTimer: (fn, ms) => {
        const timer = { fn, ms, cleared: false };
        optimisticTimers.push(timer);
        return timer;
      },
      clearTimer: (timer) => {
        if (timer) timer.cleared = true;
      },
    });
    accessors.onOutboundEcho = jest.fn((echo) =>
      optimisticSend.handleOutboundEcho(echo)
    );
  }

  rt.registerStateAccessors(accessors);
  return {
    store,
    clock,
    logger,
    webSocketFactory,
    client,
    router,
    reconcileService,
    rt,
    accessors,
    optimisticSend,
    sendContactMessage,
    optimisticTimers,
  };
}

/** Start the real client and drive the socket to a subscribed state. */
async function connectAndSubscribe(
  harness,
  subscribedFrame = { type: 'subscribed' }
) {
  await harness.client.start(ACCOUNT_UUID, false);
  const ws = FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
  ws.emitOpen();
  ws.emitMessage(subscribedFrame);
  return ws;
}

describe('inbox-realtime integration (client -> router -> mapper/reconcile -> bridge)', () => {
  const teardowns = [];

  beforeEach(() => {
    FakeWebSocket.instances = [];
    jest.clearAllMocks();
    generateCognitoIdToken.mockResolvedValue(ID_TOKEN);
    getThreads.mockResolvedValue({ threads: {}, unread: [], metadata: {} });
    getUnreadThreads.mockResolvedValue({ threads: {} });
    getContactMessages.mockResolvedValue({ conversation: [] });
    conversationIdIndex.clear();
  });

  afterEach(() => {
    while (teardowns.length > 0) {
      teardowns.pop()();
    }
    conversationIdIndex.clear();
    FakeWebSocket.instances = [];
  });

  function harness(options) {
    const h = createHarness(options);
    teardowns.push(h.rt.teardown);
    if (h.optimisticSend) {
      teardowns.push(() => h.optimisticSend.dispose());
    }
    return h;
  }

  function byMessageId(harnessRef, messageId) {
    return harnessRef.accessors.state.conversation.find(
      (m) => m.message_id === messageId
    );
  }

  function startOptimisticSend(harnessRef, { body = OUTBOUND_BODY } = {}) {
    return harnessRef.optimisticSend.send({
      payload: { contact_id: CONTACT, body },
      bodyText: body,
      contactId: CONTACT,
      threadKey: THREAD,
    });
  }

  describe('scenario 1: inbound message.received', () => {
    it('patches the thread list and inserts the message into the open conversation', async () => {
      const h = harness();
      const ws = await connectAndSubscribe(h);

      // The real client reached the mocked auth API and connect-URL builder.
      expect(generateCognitoIdToken).toHaveBeenCalledTimes(1);
      const url = h.webSocketFactory.mock.calls[0][0];
      expect(url).toContain(`token=${ID_TOKEN}`);
      expect(url).toContain(`account_id=${ACCOUNT_UUID}`);
      expect(h.client.state).toBe(InboxRealtimeState.SUBSCRIBED);

      ws.emitMessage(messageReceivedFrame('evt-1'));

      // Session index learned the conversation_id -> threadKey mapping.
      expect(conversationIdIndex.get(CONV)).toBe(THREAD);

      // Thread list patch: preview merged, no unread badge for the open thread.
      expect(h.accessors.setThreads).toHaveBeenCalledTimes(1);
      expect(h.accessors.state.threads[THREAD]).toEqual(
        expect.objectContaining({ body: 'Inbound hello', created_at: NEWER_AT })
      );
      expect(h.accessors.state.threads[THREAD].unread).toBeUndefined();
      expect(h.accessors.setUnreadKeys).not.toHaveBeenCalled();

      // Open conversation insert: appended after the older message.
      expect(h.accessors.setConversation).toHaveBeenCalledTimes(1);
      expect(h.accessors.state.conversation.map((m) => m.message_id)).toEqual([
        'msg-0',
        'msg-1',
      ]);
      expect(h.accessors.state.conversation[1]).toEqual(
        expect.objectContaining({ body: 'Inbound hello', from: THREAD })
      );
      expect(h.accessors.refetchThreads).not.toHaveBeenCalled();
    });
  });

  describe('scenario 2: reconnect reconciliation', () => {
    it('replaces the REST baseline, then applies queued fanout events exactly once', async () => {
      const h = harness();
      const ws1 = await connectAndSubscribe(h);
      // A plain subscribed frame does not trigger reconciliation.
      expect(getThreads).not.toHaveBeenCalled();

      // Connection drops -> backoff -> reconnect on a fresh socket.
      ws1.emitClose();
      expect(h.client.state).toBe(InboxRealtimeState.BACKOFF);
      fireLastTimeout(h.clock);
      await flushPromises();
      const ws2 = FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      expect(ws2).not.toBe(ws1);
      ws2.emitOpen();
      expect(ws2.sent.map((frame) => JSON.parse(frame))).toContainEqual({
        action: 'subscribe',
        account_id: ACCOUNT_UUID,
      });

      // Hold the REST baseline so fanout events queue behind the reconcile.
      const baseline = deferred();
      getThreads.mockReturnValue(baseline.promise);
      getContactMessages.mockResolvedValue({
        conversation: [
          { message_id: 'msg-base', body: 'Baseline', created_at: OLDER_AT },
        ],
      });
      ws2.emitMessage({ type: 'subscribed', reconcile_required: true });
      expect(h.client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(h.router.isReconciling).toBe(true);

      const queued = messageReceivedFrame('evt-reconnect-1', {
        message_id: 'msg-reconnect',
        body: 'While you were away',
      });
      ws2.emitMessage(queued);
      ws2.emitMessage(queued); // redelivery while buffered
      expect(h.router.queueLength).toBe(2);
      expect(h.accessors.setThreads).not.toHaveBeenCalled();
      expect(h.accessors.setConversation).not.toHaveBeenCalled();

      baseline.resolve({
        threads: {
          [THREAD]: {
            to: THREAD,
            contact_id: CONTACT,
            conversation_id: CONV,
            body: 'Baseline',
            created_at: OLDER_AT,
          },
        },
        unread: [],
        metadata: { total_count: 1 },
      });
      await settle();

      // REST baseline replaced the thread map wholesale through the bridge.
      expect(getThreads).toHaveBeenCalledTimes(1);
      expect(getThreads).toHaveBeenCalledWith('', 100, 1);
      expect(h.accessors.setThreads).toHaveBeenCalledWith(
        { [THREAD]: expect.objectContaining({ body: 'Baseline' }) },
        { total_count: 1 }
      );
      expect(getContactMessages).toHaveBeenCalledWith(CONTACT, 50, 1);

      // The queued event flushed once on top of the baseline (dedupe on flush).
      expect(h.router.isReconciling).toBe(false);
      expect(h.accessors.state.conversation.map((m) => m.message_id)).toEqual([
        'msg-base',
        'msg-reconnect',
      ]);
      expect(
        h.accessors.state.conversation.filter(
          (m) => m.message_id === 'msg-reconnect'
        )
      ).toHaveLength(1);
      expect(h.accessors.state.threads[THREAD].body).toBe(
        'While you were away'
      );
      expect(conversationIdIndex.get(CONV)).toBe(THREAD);
      expect(h.client.isSubscribed).toBe(true);
    });
  });

  describe('scenario 3: duplicate event_id', () => {
    it('mutates state only once when the same frame is redelivered', async () => {
      const h = harness();
      const ws = await connectAndSubscribe(h);
      const frame = messageReceivedFrame('evt-dup-1');

      ws.emitMessage(frame);
      ws.emitMessage(frame);

      expect(h.accessors.setThreads).toHaveBeenCalledTimes(1);
      expect(h.accessors.setConversation).toHaveBeenCalledTimes(1);
      expect(
        h.accessors.state.conversation.filter((m) => m.message_id === 'msg-1')
      ).toHaveLength(1);
    });
  });

  describe('scenario 4: out-of-order message.status_updated', () => {
    it('holds the final status when a regressive update arrives late', async () => {
      const h = harness();
      const ws = await connectAndSubscribe(h);
      const deliveryAt = '2026-07-30T11:07:30.000Z';

      // Live WS contract: nested `data` with `message_status` + `delivery_datetime`.
      ws.emitMessage({
        type: 'message.status_updated',
        event_id: 'evt-st-1',
        occurred_at: EVENT_AT,
        data: {
          conversation_id: CONV,
          message_id: 'msg-0',
          message_status: 'delivered',
          delivery_datetime: deliveryAt,
        },
      });
      expect(h.accessors.state.conversation[0].status).toBe('delivered');
      const deliveredAt = h.accessors.state.conversation[0].delivered_at;
      expect(deliveredAt).toBe(deliveryAt);

      // Older `sent` event arrives after `delivered`: the guard must hold.
      ws.emitMessage({
        type: 'message.status_updated',
        event_id: 'evt-st-0',
        occurred_at: OLDER_AT,
        data: {
          conversation_id: CONV,
          message_id: 'msg-0',
          message_status: 'sent',
          delivery_datetime: OLDER_AT,
        },
      });

      const message = h.accessors.state.conversation[0];
      expect(message.status).toBe('delivered');
      expect(message.delivered_at).toBe(deliveredAt);
      expect(message.failed_at).toBeNull();
    });
  });

  describe('scenario 5: multi-tab conversation.read_updated', () => {
    it('applies the current user’s other-tab read and a teammate’s read', async () => {
      const thread = {
        to: THREAD,
        contact_id: CONTACT,
        conversation_id: CONV,
        body: 'Earlier',
        created_at: OLDER_AT,
        unread: true,
      };
      const h = harness({
        accessorState: {
          threads: { [THREAD]: thread },
          unreadKeys: [THREAD],
          unreadThreads: { [THREAD]: thread },
          activeThread: null,
        },
      });
      // Seed the session index as earlier pipeline activity would have.
      conversationIdIndex.set(CONV, THREAD);
      const ws = await connectAndSubscribe(h);

      // Same user, other tab: must clear unread (not self-suppress).
      ws.emitMessage(
        fanoutFrame('conversation.read_updated', 'evt-read-self', {
          conversation_id: CONV,
          // WS delivers actor ids as strings; the numeric User.id must match.
          actor_user_id: String(CURRENT_USER_ID),
          is_read: true,
          read_at: EVENT_AT,
        })
      );

      expect(h.accessors.setUnreadKeys).toHaveBeenCalledWith([]);
      expect(h.accessors.setUnreadThreads).toHaveBeenCalledWith({});
      expect(h.accessors.state.threads[THREAD].unread).toBe(false);
      expect(h.accessors.refetchThreads).not.toHaveBeenCalled();

      // Remark unread, then a teammate's read clears it again.
      h.accessors.state.threads[THREAD] = {
        ...h.accessors.state.threads[THREAD],
        unread: true,
      };
      h.accessors.state.unreadKeys = [THREAD];
      h.accessors.state.unreadThreads = { [THREAD]: h.accessors.state.threads[THREAD] };
      h.accessors.setUnreadKeys.mockClear();
      h.accessors.setUnreadThreads.mockClear();

      ws.emitMessage(
        fanoutFrame('conversation.read_updated', 'evt-read-peer', {
          conversation_id: CONV,
          actor_user_id: 'user-teammate',
          is_read: true,
          read_at: EVENT_AT,
        })
      );

      expect(h.accessors.setUnreadKeys).toHaveBeenCalledWith([]);
      expect(h.accessors.setUnreadThreads).toHaveBeenCalledWith({});
      expect(h.accessors.state.threads[THREAD].unread).toBe(false);
    });
  });

  describe('scenario 6: conversation.read_updated with unknown conversation_id', () => {
    it('triggers a thread-list refetch', async () => {
      const h = harness();
      const ws = await connectAndSubscribe(h);

      ws.emitMessage(
        fanoutFrame('conversation.read_updated', 'evt-read-unknown', {
          conversation_id: 'conv-ghost',
          actor_user_id: 'user-teammate',
          read: true,
        })
      );

      expect(h.accessors.refetchThreads).toHaveBeenCalledTimes(1);
      expect(h.accessors.setThreads).not.toHaveBeenCalled();
      expect(h.accessors.setUnreadKeys).not.toHaveBeenCalled();
    });
  });

  describe('scenario 6b: unresolved message.created with an open thread', () => {
    // BTQ1-473: a live phone-free `message.created` whose conversation_id is
    // not yet indexed cannot resolve a thread. With a thread open, Tab B must
    // refetch the open conversation (not just the list) so the new bubble
    // appears without a reload.
    it('refetches the list AND the open conversation', async () => {
      const h = harness();
      const ws = await connectAndSubscribe(h);

      // Tab A's send lands in the open thread's messages page.
      getContactMessages.mockResolvedValue({
        conversation: [
          {
            message_id: 'msg-0',
            body: 'Earlier',
            created_at: OLDER_AT,
            status: 'sent',
            sid: 'SM0',
          },
          {
            message_id: 'msg-out-live',
            body: 'Live outbound',
            created_at: SEND_AT,
            status: 'sent',
          },
        ],
      });

      // Phone-free frame: conversation_id + body_preview only, index empty.
      ws.emitMessage(
        fanoutFrame('message.created', 'evt-created-orphan', {
          conversation_id: CONV,
          message_id: 'msg-out-live',
          body_preview: 'Live outbound',
          created_at: SEND_AT,
        })
      );
      await settle();

      // Left list preview still refreshed.
      expect(h.accessors.refetchThreads).toHaveBeenCalledTimes(1);
      // Open thread refetched and the new bubble merged in — no reload.
      expect(h.accessors.refetchOpenConversation).toHaveBeenCalledTimes(1);
      expect(h.accessors.state.conversation.map((m) => m.message_id)).toEqual([
        'msg-0',
        'msg-out-live',
      ]);
    });
  });

  describe('scenario 7: flag-off parity', () => {
    it.each([
      ['null', null],
      ['false', false],
      ['truthy string', 'true'],
    ])(
      'never connects and never mutates state when inboxRealtimeEnabled is %s',
      async (_label, flagValue) => {
        const h = harness({ flag: flagValue });
        const connection = useInboxRealtime({
          store: h.store,
          client: h.client,
          logger: createLogger(),
          isDev: false,
        });
        teardowns.push(connection.teardown);
        await connection.restart();

        // The gated composable never opens a socket or fetches a token.
        expect(generateCognitoIdToken).not.toHaveBeenCalled();
        expect(h.webSocketFactory).not.toHaveBeenCalled();

        // Even frames reaching an out-of-band client mutate nothing: the
        // state composable never wired its listener/router/reconcile bridge.
        await h.client.start(ACCOUNT_UUID, false);
        const ws = FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
        ws.emitOpen();
        ws.emitMessage({ type: 'subscribed', reconcile_required: true });
        ws.emitMessage(messageReceivedFrame('evt-off-1'));
        await settle();

        expect(h.accessors.setThreads).not.toHaveBeenCalled();
        expect(h.accessors.setConversation).not.toHaveBeenCalled();
        expect(h.accessors.setUnreadKeys).not.toHaveBeenCalled();
        expect(h.accessors.setUnreadThreads).not.toHaveBeenCalled();
        expect(h.accessors.refetchThreads).not.toHaveBeenCalled();
        expect(getThreads).not.toHaveBeenCalled();
      }
    );

    it('resumes full pipeline behavior when the flag turns on', async () => {
      const h = harness({ flag: false });
      const connection = useInboxRealtime({
        store: h.store,
        client: h.client,
        logger: createLogger(),
        isDev: false,
      });
      teardowns.push(connection.teardown);
      await connection.restart();
      expect(h.webSocketFactory).not.toHaveBeenCalled();

      h.store.commit('setFlag', true);
      await nextTick();
      await settle(); // flag watch -> restart -> token -> socket

      const ws = FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      ws.emitOpen();
      ws.emitMessage({ type: 'subscribed' });
      ws.emitMessage(messageReceivedFrame('evt-on-1'));

      expect(h.accessors.setConversation).toHaveBeenCalledTimes(1);
      expect(h.accessors.state.conversation.map((m) => m.message_id)).toEqual([
        'msg-0',
        'msg-1',
      ]);
      expect(h.client.isSubscribed).toBe(true);
    });
  });

  describe('fanout coverage (realtime fanout event types)', () => {
    const FANOUT_SCENARIOS = {
      'message.received': () =>
        messageReceivedFrame('evt-t-received', { message_id: 'msg-t-1' }),
      'message.created': () =>
        fanoutFrame('message.created', 'evt-t-created-msg', {
          conversation_id: CONV,
          contact_id: CONTACT,
          message_id: 'msg-t-created',
          body: 'Outbound created',
          to: THREAD,
          created_at: NEWER_AT,
        }),
      'message.sent': () =>
        fanoutFrame('message.sent', 'evt-t-sent-msg', {
          conversation_id: CONV,
          message_id: 'msg-0',
          sid: 'SM-test',
          provider_sid: 'SM-test',
          status: 'sent',
          sent_at: NEWER_AT,
        }),
      'conversation.read_updated': () =>
        fanoutFrame('conversation.read_updated', 'evt-t-read', {
          conversation_id: CONV,
          actor_user_id: 'user-teammate',
          read: true,
        }),
      'conversation.unread_count_updated': () => ({
        type: 'conversation.unread_count_updated',
        event_id: 'evt-t-unread-count',
        occurred_at: EVENT_AT,
        data: {
          conversation_id: CONV,
          unread_count: 2,
          unread_membership_delta: 1,
        },
      }),
      'conversation.subscription_updated': () => ({
        type: 'conversation.subscription_updated',
        event_id: 'evt-t-subscription',
        occurred_at: EVENT_AT,
        data: {
          conversation_id: CONV,
          status: 'open',
          trigger: 'START',
        },
      }),
      'conversation.assigned': () =>
        fanoutFrame('conversation.assigned', 'evt-t-assigned', {
          conversation_id: CONV,
          assignee_id: 'user-teammate',
        }),
      'conversation.status_updated': () =>
        fanoutFrame('conversation.status_updated', 'evt-t-conv-status', {
          conversation_id: CONV,
          status: 'open',
        }),
      'message.status_updated': () => ({
        type: 'message.status_updated',
        event_id: 'evt-t-msg-status',
        occurred_at: EVENT_AT,
        data: {
          conversation_id: CONV,
          message_id: 'msg-0',
          message_status: 'delivered',
          delivery_datetime: EVENT_AT,
        },
      }),
      'conversation.created': () =>
        fanoutFrame('conversation.created', 'evt-t-created', {
          conversation_id: 'conv-new',
          contact_id: 202,
        }),
      'conversation.deleted': () =>
        fanoutFrame('conversation.deleted', 'evt-t-deleted', {
          conversation_id: 'conv-gone',
        }),
    };

    it.each(Object.keys(FANOUT_SCENARIOS))(
      'carries a %s frame from the socket through the router to the mapper, deduped',
      async (type) => {
        const mapEvent = jest.fn(mapInboxEvent);
        const h = harness({ mapEvent });
        const ws = await connectAndSubscribe(h);
        const frame = FANOUT_SCENARIOS[type]();

        ws.emitMessage(frame);

        expect(mapEvent).toHaveBeenCalledTimes(1);
        expect(mapEvent).toHaveBeenCalledWith(
          expect.objectContaining({ threads: expect.any(Object) }),
          frame,
          expect.objectContaining({ resolveThreadKey: getThreadKey })
        );

        // Redelivery is deduped before the mapper ever runs again.
        ws.emitMessage(frame);
        expect(mapEvent).toHaveBeenCalledTimes(1);
      }
    );
  });

  describe('envelope normalizer (plan §8)', () => {
    it('maps a payload-wrapped frame to the same state mutation as the flat contract', async () => {
      const h = harness();
      const ws = await connectAndSubscribe(h);

      ws.emitMessage({
        type: 'message.received',
        event_id: 'evt-wrapped-1',
        timestamp: EVENT_AT,
        payload: {
          conversation_id: CONV,
          contact_id: CONTACT,
          message_id: 'msg-wrapped',
          body: 'Wrapped hello',
          to: THREAD,
          created_at: NEWER_AT,
        },
      });

      expect(conversationIdIndex.get(CONV)).toBe(THREAD);
      expect(h.accessors.state.threads[THREAD].body).toBe('Wrapped hello');
      expect(h.accessors.state.conversation.map((m) => m.message_id)).toEqual([
        'msg-0',
        'msg-wrapped',
      ]);
    });

    it('normalizes a live data-envelope message.created into an open conversation', async () => {
      const h = harness();
      // Index learned at reconcile — live frames may only carry conversation_id.
      conversationIdIndex.set(CONV, THREAD);
      const ws = await connectAndSubscribe(h);

      ws.emitMessage({
        type: 'message.created',
        event_id: 'evt-data-created-1',
        version: 1,
        account_id: ACCOUNT_UUID,
        occurred_at: EVENT_AT,
        data: {
          conversation_id: CONV,
          message_id: 'msg-live-out',
          body_preview: 'Live outbound',
          provider_message_id: 'SM-live-1',
          message_status: 'created',
        },
      });

      expect(h.accessors.state.threads[THREAD].body).toBe('Live outbound');
      expect(h.accessors.state.conversation).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            message_id: 'msg-live-out',
            body: 'Live outbound',
            sid: 'SM-live-1',
            provider_sid: 'SM-live-1',
            status: 'message-created',
            created_at: EVENT_AT,
          }),
        ])
      );
    });
  });

  describe('outbound lifecycle (T6 optimistic send)', () => {
    describe('scenario: sender tab happy path', () => {
      it('send → placeholder → POST → created → sent yields one bubble and no REST refetch', async () => {
        const h = harness({ withOptimisticSend: true });
        const ws = await connectAndSubscribe(h);
        const post = deferred();
        h.sendContactMessage.mockReturnValue(post.promise);

        const sendPromise = startOptimisticSend(h);

        expect(h.accessors.state.conversation).toHaveLength(2);
        expect(byMessageId(h, 'pending-uuid-1')).toMatchObject({
          body: OUTBOUND_BODY,
          pending: true,
          sent_user: expect.objectContaining({
            first_name: CURRENT_USER.first_name,
            uuid: CURRENT_USER.uuid,
          }),
        });
        expect(byMessageId(h, 'pending-uuid-1')).not.toHaveProperty('from');
        expect(h.accessors.state.composerBody).toBe('');

        post.resolve({ message_id: 'msg-out-1', message: 'Queued' });
        await sendPromise;

        expect(h.accessors.state.conversation).toHaveLength(2);
        expect(byMessageId(h, 'msg-out-1')).toMatchObject({
          status: 'created',
          pending: true,
          body: OUTBOUND_BODY,
        });
        expect(byMessageId(h, 'pending-uuid-1')).toBeUndefined();
        expect(h.optimisticTimers).toHaveLength(1);
        expect(h.optimisticTimers[0].ms).toBe(OPTIMISTIC_SEND_ECHO_TIMEOUT_MS);

        getContactMessages.mockClear();
        getThreads.mockClear();
        h.accessors.refetchThreads.mockClear();
        h.accessors.refetchOpenConversation.mockClear();

        ws.emitMessage(messageCreatedFrame('evt-out-created-1'));
        expect(byMessageId(h, 'msg-out-1')).not.toHaveProperty('pending');
        expect(byMessageId(h, 'msg-out-1')).toMatchObject({
          status: 'message-created',
          body: OUTBOUND_BODY,
        });

        ws.emitMessage(messageSentFrame('evt-out-sent-1'));

        const outbound = h.accessors.state.conversation.filter(
          (m) => m.message_id === 'msg-out-1'
        );
        expect(outbound).toHaveLength(1);
        expect(outbound[0]).toMatchObject({
          status: 'sent',
          sid: 'SM-out-1',
          provider_sid: 'SM-out-1',
          sent_user: expect.objectContaining({
            first_name: CURRENT_USER.first_name,
            uuid: CURRENT_USER.uuid,
          }),
        });
        expect(outbound[0]).not.toHaveProperty('pending');
        // Happy path settles via fanout — never a conversation or list refetch.
        expect(getContactMessages).not.toHaveBeenCalled();
        expect(getThreads).not.toHaveBeenCalled();
        expect(h.accessors.refetchThreads).not.toHaveBeenCalled();
        expect(h.accessors.refetchOpenConversation).not.toHaveBeenCalled();
        expect(h.optimisticTimers[0].cleared).toBe(true);
      });
    });

    describe('scenario: ordering race (created before POST)', () => {
      it('adopts the placeholder into a single bubble with the correct final merge', async () => {
        const h = harness({ withOptimisticSend: true });
        const ws = await connectAndSubscribe(h);
        const post = deferred();
        h.sendContactMessage.mockReturnValue(post.promise);

        const sendPromise = startOptimisticSend(h);
        expect(byMessageId(h, 'pending-uuid-1')).toBeDefined();

        // Echo lands before the POST re-keys the placeholder.
        ws.emitMessage(messageCreatedFrame('evt-race-created-1'));

        expect(h.accessors.state.conversation).toHaveLength(2);
        expect(byMessageId(h, 'msg-out-1')).toMatchObject({
          body: OUTBOUND_BODY,
          status: 'message-created',
        });
        expect(byMessageId(h, 'msg-out-1')).not.toHaveProperty('pending');
        expect(byMessageId(h, 'pending-uuid-1')).toBeUndefined();
        expect(h.accessors.onOutboundEcho).toHaveBeenCalledWith(
          expect.objectContaining({
            type: 'created',
            messageId: 'msg-out-1',
            adoptedPendingId: 'pending-uuid-1',
          })
        );

        getContactMessages.mockClear();
        post.resolve({ message_id: 'msg-out-1', message: 'Queued' });
        await sendPromise;
        await settle();

        ws.emitMessage(messageSentFrame('evt-race-sent-1'));

        expect(
          h.accessors.state.conversation.filter(
            (m) => m.message_id === 'msg-out-1'
          )
        ).toHaveLength(1);
        expect(byMessageId(h, 'msg-out-1')).toMatchObject({ status: 'sent' });
        expect(getContactMessages).not.toHaveBeenCalled();
      });
    });

    describe('scenario: duplicate delivery', () => {
      it('dedupes the same event_id and keeps a single bubble for the same message_id', async () => {
        const h = harness({ withOptimisticSend: true });
        const ws = await connectAndSubscribe(h);
        h.sendContactMessage.mockResolvedValue({
          message_id: 'msg-out-1',
          message: 'Queued',
        });

        await startOptimisticSend(h);
        getContactMessages.mockClear();

        const created = messageCreatedFrame('evt-dup-created-1');
        ws.emitMessage(created);
        ws.emitMessage(created); // same event_id — dedupe store drops it

        // Distinct event_id, same message_id — upsert, not a second bubble.
        ws.emitMessage(
          messageCreatedFrame('evt-dup-created-2', {
            body: 'Outbound hello (redelivered)',
          })
        );

        expect(
          h.accessors.state.conversation.filter(
            (m) => m.message_id === 'msg-out-1'
          )
        ).toHaveLength(1);

        const sent = messageSentFrame('evt-dup-sent-1');
        ws.emitMessage(sent);
        ws.emitMessage(sent);

        expect(
          h.accessors.state.conversation.filter(
            (m) => m.message_id === 'msg-out-1'
          )
        ).toHaveLength(1);
        expect(byMessageId(h, 'msg-out-1')).toMatchObject({ status: 'sent' });
        expect(getContactMessages).not.toHaveBeenCalled();
      });
    });

    describe('scenario: other tab (non-pending outbound)', () => {
      it('inserts message.created with full body and merges Sent By via one getContactMessages on message.sent', async () => {
        const h = harness();
        conversationIdIndex.set(CONV, THREAD);
        const ws = await connectAndSubscribe(h);

        getContactMessages.mockResolvedValue({
          conversation: [
            {
              message_id: 'msg-other-1',
              body: 'Hello from the other tab',
              created_at: SEND_AT,
              status: 'sent',
              sid: 'SM-other-1',
              sent_user: {
                first_name: 'Teammate',
                last_name: 'User',
                email: 'teammate@example.com',
                uuid: 'user-uuid-teammate',
              },
            },
          ],
        });

        ws.emitMessage(
          messageCreatedFrame('evt-other-created-1', {
            message_id: 'msg-other-1',
            body: 'Hello from the other tab',
          })
        );

        expect(h.accessors.state.conversation).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              message_id: 'msg-other-1',
              body: 'Hello from the other tab',
              status: 'message-created',
            }),
          ])
        );
        expect(byMessageId(h, 'msg-other-1')).not.toHaveProperty('pending');
        expect(byMessageId(h, 'msg-other-1')).not.toHaveProperty('from');
        expect(h.accessors.state.threads[THREAD].body).toBe(
          'Hello from the other tab'
        );
        // Other-tab insert must scroll so the new bubble is visible.
        expect(h.accessors.scrollToBottom).toHaveBeenCalledWith(THREAD);
        expect(getContactMessages).not.toHaveBeenCalled();

        ws.emitMessage(
          messageSentFrame('evt-other-sent-1', {
            message_id: 'msg-other-1',
            sid: 'SM-other-1',
            provider_sid: 'SM-other-1',
          })
        );
        await settle();

        expect(h.accessors.refetchOpenConversation).toHaveBeenCalledTimes(1);
        expect(getContactMessages).toHaveBeenCalledTimes(1);
        expect(getContactMessages).toHaveBeenCalledWith(CONTACT, 50, 1);
        expect(getThreads).not.toHaveBeenCalled();
        expect(h.accessors.refetchThreads).not.toHaveBeenCalled();
        expect(byMessageId(h, 'msg-other-1')).toMatchObject({
          status: 'sent',
          sid: 'SM-other-1',
          sent_user: {
            first_name: 'Teammate',
            last_name: 'User',
            email: 'teammate@example.com',
            uuid: 'user-uuid-teammate',
          },
        });
      });
    });

    describe('scenario: missed-event safety timeout', () => {
      it('fires one targeted conversation refetch and clears pending when no echo arrives', async () => {
        const h = harness({ withOptimisticSend: true });
        await connectAndSubscribe(h);
        h.sendContactMessage.mockResolvedValue({
          message_id: 'msg-out-1',
          message: 'Queued',
        });
        getContactMessages.mockResolvedValue({
          conversation: [
            {
              message_id: 'msg-out-1',
              body: OUTBOUND_BODY,
              created_at: SEND_AT,
              status: 'sent',
              sid: 'SM-out-1',
              sent_user: {
                first_name: CURRENT_USER.first_name,
                last_name: CURRENT_USER.last_name,
                email: CURRENT_USER.email,
                uuid: CURRENT_USER.uuid,
              },
            },
          ],
        });

        await startOptimisticSend(h);
        expect(byMessageId(h, 'msg-out-1')).toMatchObject({ pending: true });
        expect(h.optimisticTimers).toHaveLength(1);
        expect(h.optimisticTimers[0].ms).toBe(OPTIMISTIC_SEND_ECHO_TIMEOUT_MS);

        getContactMessages.mockClear();
        getThreads.mockClear();
        h.accessors.refetchThreads.mockClear();

        // No created/sent frames — the missed-event safety window expires.
        h.optimisticTimers[0].fn();
        await settle();

        expect(getContactMessages).toHaveBeenCalledTimes(1);
        expect(getContactMessages).toHaveBeenCalledWith(CONTACT, 50, 1);
        expect(getThreads).not.toHaveBeenCalled();
        expect(h.accessors.refetchThreads).not.toHaveBeenCalled();
        expect(byMessageId(h, 'msg-out-1')).toMatchObject({
          status: 'sent',
          body: OUTBOUND_BODY,
        });
        expect(byMessageId(h, 'msg-out-1')).not.toHaveProperty('pending');
      });
    });
  });
});
