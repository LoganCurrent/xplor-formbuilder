jest.mock('@sentry/vue', () => ({
  __esModule: true,
  addBreadcrumb: jest.fn(),
  captureMessage: jest.fn(),
  startSpan: jest.fn((options, callback) =>
    typeof callback === 'function' ? callback() : undefined
  ),
}));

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

import { nextTick } from 'vue';
import { createStore } from 'vuex';
import * as Sentry from '@sentry/vue';
import { generateCognitoIdToken } from '@/api/auth.api';
import {
  getContactMessages,
  getThreads,
  getUnreadThreads,
} from '@/api/messages.api';
import * as conversationIdIndex from '@/utils/inbox-realtime/conversationIdIndex';
import { createEventDedupeStore } from '@/utils/inbox-realtime/eventDedupeStore';
import { createInboxEventRouter } from '@/utils/inbox-realtime/inboxEventRouter';
import {
  InboxRealtimeClient,
  InboxRealtimeState,
} from '@/utils/inbox-realtime/inboxRealtimeClient';
import {
  REALTIME_DISCONNECT_GRACE_MS,
  REALTIME_FOCUS_STALE_THRESHOLD_MS,
  REALTIME_RECONCILE_INTERVAL_MS,
} from '@/utils/inbox-realtime/inboxRealtimeConstants';
import { createInboxReconcileScheduler } from '@/utils/inbox-realtime/inboxReconcileScheduler';
import { createInboxReconcileService } from '@/utils/inbox-realtime/inboxReconcileService';
import {
  INBOX_REALTIME_BREADCRUMB_CATEGORY,
  INBOX_REALTIME_BREADCRUMB_MESSAGES,
  createInboxRealtimeTelemetry,
} from '@/utils/inbox-realtime/inboxRealtimeTelemetry';
import { useInboxRealtimeState } from '@/utils/inbox-realtime/useInboxRealtimeState';

/**
 * Hardening integration specs (plan §9 Phase 7 / T9). Real client → router →
 * scheduler → reconcile service → bridge. Seams: FakeWebSocket, injectable
 * clock, mocked @/api, mocked Sentry. No live network I/O.
 */

const BASE_URL = 'wss://inbox.example.com/connect';
const ID_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.payload.sig';
const ACCOUNT_UUID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const THREAD = '+15551110001';
const CONTACT = 101;
const CONV = 'conv-1';

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));
const settle = async () => {
  for (let i = 0; i < 5; i += 1) await flushPromises();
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

class FakeWebSocket {
  constructor(url) {
    this.url = url;
    this.readyState = 1;
    this.sent = [];
    this.onopen = null;
    this.onmessage = null;
    this.onerror = null;
    this.onclose = null;
    FakeWebSocket.instances.push(this);
  }
  send(data) {
    this.sent.push(data);
    // Auto-pong keepalive so long clock advances do not trip the pong deadline
    // health check (plan §8 / F6) while the socket is still notionally open.
    let frame;
    try {
      frame = JSON.parse(data);
    } catch {
      return;
    }
    if (frame?.action === 'ping' && this.onmessage) {
      this.emitMessage({
        type: 'pong',
        timestamp: '2026-07-31T10:00:00Z',
      });
    }
  }
  close() {}
  emitOpen() {
    this.onopen?.({});
  }
  emitMessage(frame) {
    this.onmessage?.({
      data: typeof frame === 'string' ? frame : JSON.stringify(frame),
    });
  }
  emitClose(event = {}) {
    this.onclose?.(event);
  }
}
FakeWebSocket.instances = [];

function createSharedClock(startMs = 1_700_000_000_000) {
  let nowMs = startMs;
  let nextId = 1;
  const timeouts = new Map();
  const intervals = new Map();

  return {
    now: () => nowMs,
    setTimeout: jest.fn((cb, delay = 0) => {
      const id = nextId++;
      timeouts.set(id, { cb, due: nowMs + delay });
      return id;
    }),
    clearTimeout: jest.fn((id) => timeouts.delete(id)),
    setInterval: jest.fn((cb, delay) => {
      const id = nextId++;
      intervals.set(id, { cb, delay, nextDue: nowMs + delay });
      return id;
    }),
    clearInterval: jest.fn((id) => intervals.delete(id)),
    async advance(ms) {
      const end = nowMs + ms;
      // eslint-disable-next-line no-constant-condition
      while (true) {
        let next = null;
        for (const [id, entry] of timeouts) {
          if (entry.due <= end && (!next || entry.due < next.due)) {
            next = { kind: 'timeout', id, due: entry.due, cb: entry.cb };
          }
        }
        for (const [id, entry] of intervals) {
          if (entry.nextDue <= end && (!next || entry.nextDue < next.due)) {
            next = { kind: 'interval', id, due: entry.nextDue, cb: entry.cb };
          }
        }
        if (!next) {
          nowMs = end;
          break;
        }
        nowMs = next.due;
        if (next.kind === 'timeout') {
          timeouts.delete(next.id);
          next.cb();
        } else {
          const interval = intervals.get(next.id);
          if (interval) {
            interval.nextDue = nowMs + interval.delay;
            next.cb();
          }
        }
        await settle();
      }
      await settle();
    },
  };
}

function seedThread(overrides = {}) {
  return {
    to: THREAD,
    contact_id: CONTACT,
    conversation_id: CONV,
    body: 'Baseline',
    created_at: '2026-07-31T10:00:00Z',
    ...overrides,
  };
}

function threadsResponse(threads) {
  return {
    threads,
    unread: [],
    metadata: { total_count: Object.keys(threads).length },
  };
}

function makeStore(flag = true) {
  return createStore({
    state: {
      featureFlags: { inboxRealtimeEnabled: flag },
      user: {
        id: 42,
        is_super: false,
        current_account: { id: 7, uuid: ACCOUNT_UUID },
      },
    },
    getters: {
      featureFlags: (state) => state.featureFlags,
    },
    mutations: {
      setFlag: (state, value) => {
        state.featureFlags.inboxRealtimeEnabled = value;
      },
    },
  });
}

function makeAccessors() {
  const state = {
    threads: { [THREAD]: seedThread({ body: 'Earlier' }) },
    conversation: [],
    unreadKeys: [],
    unreadThreads: {},
    activeTab: 'all',
    searchQuery: '',
    limit: 100,
    offset: 1,
    conversationLimit: 50,
    conversationOffset: 1,
    activeThread: seedThread({ body: 'Earlier' }),
    currentUserId: 42,
  };
  const bind = (key) => jest.fn(() => state[key]);
  const set = (key) =>
    jest.fn((value) => {
      state[key] = value;
    });
  return {
    getThreads: bind('threads'),
    setThreads: set('threads'),
    getConversation: bind('conversation'),
    setConversation: set('conversation'),
    getUnreadKeys: bind('unreadKeys'),
    setUnreadKeys: set('unreadKeys'),
    getUnreadThreads: bind('unreadThreads'),
    setUnreadThreads: set('unreadThreads'),
    getActiveTab: bind('activeTab'),
    getSearchQuery: bind('searchQuery'),
    getLimit: bind('limit'),
    getOffset: bind('offset'),
    getConversationLimit: bind('conversationLimit'),
    getConversationOffset: bind('conversationOffset'),
    getActiveThread: bind('activeThread'),
    getCurrentUserId: bind('currentUserId'),
    getCurrentUser: jest.fn(() => null),
    setAccountUnreadCount: jest.fn(),
    refetchThreads: jest.fn(),
    refetchOpenConversation: jest.fn(),
    scrollToBottom: jest.fn(),
    state,
  };
}

function createHarness({ flag = true, hidden = false } = {}) {
  const store = makeStore(flag);
  const clock = createSharedClock();
  const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
  const doc = {
    hidden,
    addEventListener: jest.fn((type, handler) => {
      doc._h = { ...(doc._h ?? {}), [type]: handler };
    }),
    removeEventListener: jest.fn((type, handler) => {
      if (doc._h?.[type] === handler) delete doc._h[type];
    }),
    dispatchVisibility() {
      doc._h?.visibilitychange?.();
    },
  };
  const win = {
    addEventListener: jest.fn((type, handler) => {
      win._h = { ...(win._h ?? {}), [type]: handler };
    }),
    removeEventListener: jest.fn((type, handler) => {
      if (win._h?.[type] === handler) delete win._h[type];
    }),
    dispatchFocus() {
      win._h?.focus?.();
    },
  };

  const client = new InboxRealtimeClient({
    clock,
    now: () => clock.now(),
    logger,
    webSocketFactory: jest.fn((url) => new FakeWebSocket(url)),
    getBaseUrl: () => BASE_URL,
    random: () => 1,
  });
  const router = createInboxEventRouter({
    dedupeStore: createEventDedupeStore(),
    logger,
    isDev: false,
    now: () => clock.now(),
  });
  const reconcileService = createInboxReconcileService({
    now: () => clock.now(),
  });
  const scheduler = createInboxReconcileScheduler({
    clock,
    now: () => clock.now(),
    getDocument: () => doc,
    getWindow: () => win,
  });
  const telemetry = createInboxRealtimeTelemetry({
    inboxRealtimeEnabled: () =>
      store.getters.featureFlags?.inboxRealtimeEnabled === true,
    sentry: Sentry,
  });

  // M3 path mock: Conversations.vue restores idle poll when the flag flips off.
  const startAutoRefresh = jest.fn();
  const unwatchFlag = store.watch(
    (state) => state.featureFlags.inboxRealtimeEnabled,
    (enabled, previous) => {
      if (enabled === false && previous === true) startAutoRefresh();
    }
  );

  const rt = useInboxRealtimeState({
    store,
    client,
    router,
    reconcileService,
    scheduler,
    telemetry,
    clock,
    showLiveStatus: true,
  });
  rt.registerStateAccessors(makeAccessors());

  return {
    store,
    clock,
    client,
    reconcileService,
    rt,
    doc,
    win,
    startAutoRefresh,
    teardown: () => {
      unwatchFlag();
      rt.teardown();
      client.stop();
    },
  };
}

async function connectAndSubscribe(h, frame = { type: 'subscribed' }) {
  await h.client.start(ACCOUNT_UUID, false);
  const ws = FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
  ws.emitOpen();
  ws.emitMessage(frame);
  await settle();
  return ws;
}

/** After subscribe, fire one periodic reconcile to seed lastSuccessAt. */
async function seedLastSuccess(h) {
  await h.clock.advance(REALTIME_RECONCILE_INTERVAL_MS);
  getThreads.mockClear();
  Sentry.addBreadcrumb.mockClear();
}

function startedReasons() {
  return Sentry.addBreadcrumb.mock.calls
    .filter(
      ([c]) =>
        c?.category === INBOX_REALTIME_BREADCRUMB_CATEGORY &&
        c?.message === INBOX_REALTIME_BREADCRUMB_MESSAGES.RECONCILE_STARTED
    )
    .map(([c]) => c.data?.reason);
}

function completedData() {
  return Sentry.addBreadcrumb.mock.calls
    .filter(
      ([c]) =>
        c?.category === INBOX_REALTIME_BREADCRUMB_CATEGORY &&
        c?.message === INBOX_REALTIME_BREADCRUMB_MESSAGES.RECONCILE_COMPLETED
    )
    .map(([c]) => c.data);
}

function expectCompletedReason(reason) {
  expect(completedData()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        reason,
        duration_ms: expect.any(Number),
      }),
    ])
  );
}

describe('inbox-realtime hardening integration (T9)', () => {
  const teardowns = [];

  beforeEach(() => {
    FakeWebSocket.instances = [];
    jest.clearAllMocks();
    generateCognitoIdToken.mockResolvedValue(ID_TOKEN);
    getThreads.mockResolvedValue(threadsResponse({ [THREAD]: seedThread() }));
    getUnreadThreads.mockResolvedValue({ threads: {} });
    getContactMessages.mockResolvedValue({ conversation: [] });
    conversationIdIndex.clear();
  });

  afterEach(() => {
    while (teardowns.length) teardowns.pop()();
    conversationIdIndex.clear();
    FakeWebSocket.instances = [];
  });

  function harness(options) {
    const h = createHarness(options);
    teardowns.push(h.teardown);
    return h;
  }

  describe('periodic reconcile', () => {
    it('fires at 5 min with reason periodic and duration_ms', async () => {
      const h = harness();
      await connectAndSubscribe(h);
      Sentry.addBreadcrumb.mockClear();

      await h.clock.advance(REALTIME_RECONCILE_INTERVAL_MS);

      expect(getThreads).toHaveBeenCalled();
      expect(startedReasons()).toContain('periodic');
      expectCompletedReason('periodic');
    });

    it('is suppressed while document.hidden', async () => {
      const h = harness({ hidden: true });
      await connectAndSubscribe(h);
      getThreads.mockClear();
      Sentry.addBreadcrumb.mockClear();

      await h.clock.advance(REALTIME_RECONCILE_INTERVAL_MS * 2);

      expect(getThreads).not.toHaveBeenCalled();
      expect(startedReasons()).not.toContain('periodic');
    });
  });

  describe('focus / visibility reconcile', () => {
    it('reconciles with reason focus when last success is stale (> 60s)', async () => {
      const h = harness();
      await connectAndSubscribe(h);
      await seedLastSuccess(h);

      await h.clock.advance(REALTIME_FOCUS_STALE_THRESHOLD_MS + 1);
      h.doc.hidden = true;
      h.doc.dispatchVisibility();
      h.doc.hidden = false;
      h.doc.dispatchVisibility();
      await settle();

      expect(getThreads).toHaveBeenCalledTimes(1);
      expect(startedReasons()).toEqual(['focus']);
      expectCompletedReason('focus');
    });

    it('reconciles on focus when connection is degraded', async () => {
      const h = harness();
      const ws = await connectAndSubscribe(h);
      await h.clock.advance(REALTIME_RECONCILE_INTERVAL_MS);
      getThreads.mockClear();
      Sentry.addBreadcrumb.mockClear();

      ws.emitClose();
      await h.clock.advance(REALTIME_DISCONNECT_GRACE_MS);
      expect(h.client.isDegraded).toBe(true);
      expect(h.rt.connectionStatus.value).toBe('reconnecting');

      h.win.dispatchFocus();
      await settle();

      expect(startedReasons()).toContain('focus');
    });

    it('healthy focus (< 60s, subscribed) does not reconcile and restarts interval', async () => {
      const h = harness();
      await connectAndSubscribe(h);
      await seedLastSuccess(h);

      await h.clock.advance(REALTIME_FOCUS_STALE_THRESHOLD_MS - 5_000);
      h.doc.hidden = true;
      h.doc.dispatchVisibility();
      h.doc.hidden = false;
      h.doc.dispatchVisibility();
      await settle();

      expect(getThreads).not.toHaveBeenCalled();
      expect(startedReasons()).not.toContain('focus');

      await h.clock.advance(REALTIME_RECONCILE_INTERVAL_MS);
      expect(startedReasons()).toContain('periodic');
    });
  });

  describe('disconnect grace recovery', () => {
    it('sets connectionStatus reconnecting after 15s grace', async () => {
      const h = harness();
      const ws = await connectAndSubscribe(h);

      ws.emitClose();
      expect(h.client.state).toBe(InboxRealtimeState.BACKOFF);
      expect(h.rt.connectionStatus.value).toBe('hidden');

      await h.clock.advance(REALTIME_DISCONNECT_GRACE_MS);

      expect(h.client.isDegraded).toBe(true);
      expect(h.rt.connectionStatus.value).toBe('reconnecting');
    });

    it('reconciles once with disconnected_recovery on resubscribe', async () => {
      const h = harness();
      const ws1 = await connectAndSubscribe(h);
      await seedLastSuccess(h);

      ws1.emitClose();
      await h.clock.advance(REALTIME_DISCONNECT_GRACE_MS);
      const ws2 = FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      expect(ws2).not.toBe(ws1);

      Sentry.addBreadcrumb.mockClear();
      getThreads.mockClear();
      ws2.emitOpen();
      ws2.emitMessage({ type: 'subscribed' });
      await settle();

      expect(h.client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(
        startedReasons().filter((r) => r === 'disconnected_recovery')
      ).toEqual(['disconnected_recovery']);
      expectCompletedReason('disconnected_recovery');
    });

    it('does not re-fire disconnected_recovery on a later subscribed frame', async () => {
      const h = harness();
      const ws1 = await connectAndSubscribe(h);
      await h.clock.advance(REALTIME_RECONCILE_INTERVAL_MS);

      ws1.emitClose();
      await h.clock.advance(REALTIME_DISCONNECT_GRACE_MS);
      const ws2 = FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      ws2.emitOpen();
      ws2.emitMessage({ type: 'subscribed' });
      await settle();

      Sentry.addBreadcrumb.mockClear();
      getThreads.mockClear();
      ws2.emitMessage({ type: 'subscribed' });
      await settle();

      expect(startedReasons()).not.toContain('disconnected_recovery');
      expect(getThreads).not.toHaveBeenCalled();
    });
  });

  describe('subscribed reconcile reason', () => {
    it('emits subscribed telemetry when reconcile_required is true', async () => {
      const h = harness();
      Sentry.addBreadcrumb.mockClear();

      await connectAndSubscribe(h, {
        type: 'subscribed',
        reconcile_required: true,
      });

      expect(startedReasons()).toContain('subscribed');
      expectCompletedReason('subscribed');
    });
  });

  describe('concurrent periodic + focus', () => {
    it('coalesces to a single in-flight reconcile', async () => {
      const h = harness();
      await connectAndSubscribe(h);
      await seedLastSuccess(h);

      const pending = deferred();
      getThreads.mockReturnValue(pending.promise);

      await h.clock.advance(REALTIME_RECONCILE_INTERVAL_MS);
      expect(getThreads).toHaveBeenCalledTimes(1);
      expect(h.reconcileService.isReconciliationInFlight()).toBe(true);

      await h.clock.advance(REALTIME_FOCUS_STALE_THRESHOLD_MS + 1);
      h.win.dispatchFocus();
      await settle();

      expect(getThreads).toHaveBeenCalledTimes(1);
      expect(startedReasons()).toHaveLength(1);

      pending.resolve(
        threadsResponse({ [THREAD]: seedThread({ body: 'Coalesced' }) })
      );
      await settle();

      expect(completedData()).toHaveLength(1);
      expect(h.reconcileService.isReconciliationInFlight()).toBe(false);
    });
  });

  describe('delta telemetry', () => {
    it('emits threads_added / threads_updated when list length grows', async () => {
      const h = harness();
      await connectAndSubscribe(h);
      await seedLastSuccess(h);

      getThreads.mockResolvedValue(
        threadsResponse({
          [THREAD]: seedThread({ body: 'A' }),
          '+15552220002': {
            to: '+15552220002',
            contact_id: 202,
            conversation_id: 'conv-2',
            body: 'B',
            created_at: '2026-07-31T11:00:00Z',
          },
          '+15553330003': {
            to: '+15553330003',
            contact_id: 303,
            conversation_id: 'conv-3',
            body: 'C',
            created_at: '2026-07-31T12:00:00Z',
          },
        })
      );

      await h.clock.advance(REALTIME_RECONCILE_INTERVAL_MS);

      expect(completedData()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            reason: 'periodic',
            threads_added: 2,
            threads_updated: 1,
            duration_ms: expect.any(Number),
          }),
        ])
      );
    });
  });

  describe('flag off mid-session (M3 teardown)', () => {
    it('stops the scheduler and restores idle poll', async () => {
      const h = harness();
      await connectAndSubscribe(h);
      await seedLastSuccess(h);
      expect(h.startAutoRefresh).not.toHaveBeenCalled();

      h.store.commit('setFlag', false);
      await nextTick();
      await settle();

      expect(h.startAutoRefresh).toHaveBeenCalledTimes(1);
      expect(h.rt.connectionStatus.value).toBe('hidden');
    });

    it('emits no further Sentry calls after flag off', async () => {
      const h = harness();
      await connectAndSubscribe(h);
      await seedLastSuccess(h);

      h.store.commit('setFlag', false);
      await nextTick();
      await settle();

      Sentry.addBreadcrumb.mockClear();
      Sentry.captureMessage.mockClear();
      getThreads.mockClear();

      await h.clock.advance(REALTIME_RECONCILE_INTERVAL_MS * 2);
      h.doc.dispatchVisibility();
      h.win.dispatchFocus();
      await settle();

      expect(getThreads).not.toHaveBeenCalled();
      expect(Sentry.addBreadcrumb).not.toHaveBeenCalled();
      expect(Sentry.captureMessage).not.toHaveBeenCalled();
    });
  });
});
