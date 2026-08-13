import { effectScope, nextTick } from 'vue';
import { createStore } from 'vuex';
import { createEventDedupeStore } from '@/utils/inbox-realtime/eventDedupeStore';
import { createInboxEventRouter } from '@/utils/inbox-realtime/inboxEventRouter';
import {
  REALTIME_STATUS_LIVE_VISIBLE_MS,
  useInboxRealtimeState,
} from '@/utils/inbox-realtime/useInboxRealtimeState';

const THREAD = '+15551110001';
const CONTACT = 101;
const OTHER_THREAD = '+15552220002';

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeStore({
  inboxRealtimeEnabled = null,
  inboxUnknownContactThreadsEnabled = null,
  user = {},
} = {}) {
  return createStore({
    state: {
      featureFlags: {
        inboxRealtimeEnabled,
        inboxUnknownContactThreadsEnabled,
      },
      user,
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

/** Client double that captures registered listeners and replays frames. */
function makeClient() {
  const listeners = new Set();
  const stateListeners = new Set();
  const client = {
    onMessage: jest.fn((listener) => listeners.add(listener)),
    offMessage: jest.fn((listener) => listeners.delete(listener)),
    onStateChange: jest.fn((listener) => stateListeners.add(listener)),
    offStateChange: jest.fn((listener) => stateListeners.delete(listener)),
    start: jest.fn(),
    stop: jest.fn(),
    state: 'idle',
    isDegraded: false,
    disconnectedAt: null,
    emit: (frame) => [...listeners].forEach((listener) => listener(frame)),
    emitState: (snapshot) => {
      if (snapshot?.state != null) client.state = snapshot.state;
      if (typeof snapshot?.degraded === 'boolean') {
        client.isDegraded = snapshot.degraded;
      }
      if ('disconnectedAt' in (snapshot ?? {})) {
        client.disconnectedAt = snapshot.disconnectedAt;
      }
      [...stateListeners].forEach((listener) => listener(snapshot));
    },
    listenerCount: () => listeners.size,
    stateListenerCount: () => stateListeners.size,
  };
  return client;
}

function makeReconcileService() {
  return {
    setBridge: jest.fn(),
    setTelemetry: jest.fn(),
    isReconciliationInFlight: jest.fn(() => false),
    // Prefer M2 `startReconciliation` in legacy cases; T6 scheduler tests add
    // `start({ reason, context })` explicitly when they need the T4 entrypoint.
    startReconciliation: jest.fn().mockResolvedValue(undefined),
  };
}

function makeScheduler() {
  return {
    start: jest.fn(),
    stop: jest.fn(),
  };
}

function makeTelemetry() {
  return {
    dedupeSuppressed: jest.fn(),
    updateLatency: jest.fn(),
    reconcileStarted: jest.fn(),
    reconcileCompleted: jest.fn(),
    reconcile: jest.fn(),
  };
}

function makeClock() {
  const timers = [];
  return {
    setTimeout: jest.fn((fn, ms) => {
      const id = timers.length + 1;
      timers.push({ id, fn, ms });
      return id;
    }),
    clearTimeout: jest.fn((id) => {
      const idx = timers.findIndex((timer) => timer.id === id);
      if (idx >= 0) timers.splice(idx, 1);
    }),
    flush(ms) {
      const due = timers.filter((timer) => timer.ms <= ms);
      for (const timer of due) {
        const idx = timers.indexOf(timer);
        if (idx >= 0) timers.splice(idx, 1);
        timer.fn();
      }
    },
    get timers() {
      return timers;
    },
  };
}

function makeIndex() {
  return { set: jest.fn() };
}

/** Jest-fn accessors backed by a mutable component-state double. */
function makeAccessors(stateOverrides = {}) {
  const state = {
    threads: {
      [THREAD]: {
        to: THREAD,
        contact_id: CONTACT,
        body: 'Earlier',
        created_at: '2026-07-31T10:00:00Z',
      },
    },
    conversation: [],
    unreadKeys: [],
    unreadThreads: {},
    activeTab: 'all',
    searchQuery: '',
    limit: 100,
    offset: 1,
    conversationLimit: 50,
    conversationOffset: 1,
    activeThread: null,
    currentUserId: 42,
    ...stateOverrides,
  };
  return {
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
    getCurrentUser: jest.fn(() => state.currentUser ?? null),
    setAccountUnreadCount: jest.fn(),
    refetchThreads: jest.fn(),
    refetchOpenConversation: jest.fn(),
    scrollToBottom: jest.fn(),
    state,
  };
}

function receivedFrame({ event_id = 'evt-1', ...payloadOverrides } = {}) {
  return {
    type: 'message.received',
    event_id,
    payload: {
      conversation_id: 'conv-1',
      contact_id: CONTACT,
      message_id: 'msg-1',
      body: 'Inbound',
      to: THREAD,
      created_at: '2026-07-31T11:00:00Z',
      ...payloadOverrides,
    },
  };
}

function build({ store, ...deps }) {
  return useInboxRealtimeState({
    store,
    router: createInboxEventRouter({
      dedupeStore: createEventDedupeStore(),
      isDev: false,
    }),
    scheduler: deps.scheduler ?? makeScheduler(),
    telemetry: deps.telemetry ?? makeTelemetry(),
    clock: deps.clock ?? makeClock(),
    ...deps,
  });
}

describe('useInboxRealtimeState', () => {
  it.each([
    ['null', null],
    ['false', false],
    ['truthy string', 'true'],
  ])(
    'is a strict no-op when the flag is %s: no listener, no state access',
    (_label, flagValue) => {
      const client = makeClient();
      const reconcileService = makeReconcileService();
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: flagValue }),
        client,
        reconcileService,
        index: makeIndex(),
      });

      rt.registerStateAccessors(accessors);
      client.emit({ type: 'message.received', event_id: 'evt-off' });

      expect(client.onMessage).not.toHaveBeenCalled();
      expect(reconcileService.setBridge).not.toHaveBeenCalled();
      expect(accessors.getThreads).not.toHaveBeenCalled();
      expect(accessors.setThreads).not.toHaveBeenCalled();
      rt.teardown();
    }
  );

  it('wires a frame through router and mapper to the setters when the flag is on', () => {
    const client = makeClient();
    const index = makeIndex();
    const accessors = makeAccessors();
    const rt = build({
      store: makeStore({ inboxRealtimeEnabled: true }),
      client,
      reconcileService: makeReconcileService(),
      index,
    });

    rt.registerStateAccessors(accessors);
    expect(client.onMessage).toHaveBeenCalledTimes(1);

    client.emit(receivedFrame());

    expect(index.set).toHaveBeenCalledWith('conv-1', THREAD);
    expect(accessors.setThreads).toHaveBeenCalledWith({
      [THREAD]: expect.objectContaining({ body: 'Inbound', unread: true }),
    });
    expect(accessors.setUnreadKeys).toHaveBeenCalledWith([THREAD]);
    expect(accessors.setUnreadThreads).toHaveBeenCalledWith({
      [THREAD]: expect.objectContaining({ unread: true }),
    });
    rt.teardown();
  });

  it('removes the client listener when the owning effect scope is disposed', () => {
    const client = makeClient();
    const scope = effectScope();
    let rt;
    scope.run(() => {
      rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });
    });
    rt.registerStateAccessors(makeAccessors());
    const registered = client.onMessage.mock.calls[0][0];

    scope.stop();

    expect(client.offMessage).toHaveBeenCalledWith(registered);
    expect(client.listenerCount()).toBe(0);
  });

  describe('flag gating', () => {
    it('activates wiring when the flag turns on after registration', async () => {
      const client = makeClient();
      const store = makeStore({ inboxRealtimeEnabled: false });
      const accessors = makeAccessors();
      const rt = build({
        store,
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);
      expect(client.onMessage).not.toHaveBeenCalled();

      store.commit('setFlag', true);
      await nextTick();

      expect(client.onMessage).toHaveBeenCalledTimes(1);
      client.emit(receivedFrame());
      expect(accessors.setThreads).toHaveBeenCalled();
      rt.teardown();
    });

    it('detaches on flip-off and re-attaches on flip-on (rollback), clearing recent frames', async () => {
      const client = makeClient();
      const reconcileService = makeReconcileService();
      const store = makeStore({ inboxRealtimeEnabled: true });
      const accessors = makeAccessors();
      const rt = build({ store, client, reconcileService, index: makeIndex() });
      rt.registerStateAccessors(accessors);
      const firstListener = client.onMessage.mock.calls[0][0];
      client.emit(receivedFrame());
      expect(accessors.setThreads).toHaveBeenCalledTimes(1);

      store.commit('setFlag', false);
      await nextTick();

      expect(client.offMessage).toHaveBeenCalledWith(firstListener);
      expect(client.listenerCount()).toBe(0);
      client.emit(receivedFrame({ event_id: 'evt-off' }));
      expect(accessors.setThreads).toHaveBeenCalledTimes(1);

      store.commit('setFlag', true);
      await nextTick();

      expect(client.onMessage).toHaveBeenCalledTimes(2);
      client.emit(receivedFrame({ event_id: 'evt-2' }));
      expect(accessors.setThreads).toHaveBeenCalledTimes(2);

      // Unwire cleared the recent-frame buffer: only the post-rewire frame
      // (evt-2) is replayed into the reconcile context — evt-1 is gone.
      client.emit({ type: 'subscribed', reconcile_required: true });
      await flushPromises();
      expect(reconcileService.startReconciliation).toHaveBeenCalledWith(
        expect.objectContaining({
          queuedEvents: [expect.objectContaining({ event_id: 'evt-2' })],
        })
      );
      rt.teardown();
    });

    it('never attaches a duplicate listener when accessors are re-registered', () => {
      const client = makeClient();
      const first = makeAccessors();
      const second = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });

      rt.registerStateAccessors(first);
      rt.registerStateAccessors(second);
      client.emit(receivedFrame());

      expect(client.onMessage).toHaveBeenCalledTimes(1);
      expect(client.listenerCount()).toBe(1);
      expect(first.setThreads).not.toHaveBeenCalled();
      expect(second.setThreads).toHaveBeenCalled();
      rt.teardown();
    });

    it('never starts or stops the client (M1 owns the connection lifecycle)', () => {
      const client = makeClient();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });

      rt.registerStateAccessors(makeAccessors());
      client.emit(receivedFrame());
      rt.teardown();

      expect(client.start).not.toHaveBeenCalled();
      expect(client.stop).not.toHaveBeenCalled();
    });
  });

  describe('fanout wiring (real router + mapper)', () => {
    it('appends to the open conversation and clears unread for the open thread', () => {
      const client = makeClient();
      const thread = {
        to: THREAD,
        contact_id: CONTACT,
        body: 'Earlier',
        created_at: '2026-07-31T10:00:00Z',
        unread: true,
      };
      const accessors = makeAccessors({
        threads: { [THREAD]: thread },
        conversation: [
          {
            message_id: 'msg-0',
            body: 'Earlier',
            created_at: '2026-07-31T10:00:00Z',
          },
        ],
        unreadKeys: [THREAD],
        unreadThreads: { [THREAD]: thread },
        activeThread: thread,
      });
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit(receivedFrame({ message_id: 'msg-2' }));

      const conversation = accessors.setConversation.mock.calls[0][0];
      expect(conversation).toHaveLength(2);
      expect(conversation[1]).toEqual(
        expect.objectContaining({ message_id: 'msg-2', body: 'Inbound' })
      );
      expect(accessors.scrollToBottom).toHaveBeenCalledWith(THREAD);
      expect(
        accessors.setThreads.mock.calls[0][0][THREAD].unread
      ).toBeUndefined();
      expect(accessors.setUnreadKeys).toHaveBeenCalledWith([]);
      expect(accessors.setUnreadThreads).toHaveBeenCalledWith({});
      rt.teardown();
    });

    it('scrolls on other-tab message.created insert but not on status-only updates', () => {
      const client = makeClient();
      const thread = {
        to: THREAD,
        contact_id: CONTACT,
        body: 'Earlier',
        created_at: '2026-07-31T10:00:00Z',
      };
      const accessors = makeAccessors({
        threads: { [THREAD]: thread },
        conversation: [
          {
            message_id: 'msg-0',
            body: 'Earlier',
            created_at: '2026-07-31T10:00:00Z',
            status: 'sent',
          },
        ],
        activeThread: thread,
      });
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit({
        type: 'message.created',
        event_id: 'evt-other-created',
        payload: {
          conversation_id: 'conv-1',
          contact_id: CONTACT,
          message_id: 'msg-other',
          body: 'From the other tab',
          to: THREAD,
          created_at: '2026-07-31T11:00:00Z',
        },
      });

      expect(accessors.setConversation.mock.calls[0][0]).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ message_id: 'msg-other' }),
        ])
      );
      expect(accessors.scrollToBottom).toHaveBeenCalledWith(THREAD);

      accessors.scrollToBottom.mockClear();
      accessors.setConversation.mockClear();

      client.emit({
        type: 'message.status_updated',
        event_id: 'evt-status',
        payload: {
          message_id: 'msg-other',
          status: 'delivered',
        },
      });

      expect(accessors.setConversation).toHaveBeenCalled();
      expect(accessors.scrollToBottom).not.toHaveBeenCalled();
      rt.teardown();
    });

    it('requests a list refetch and indexes an event for an unknown thread', () => {
      const client = makeClient();
      const index = makeIndex();
      const accessors = makeAccessors({ threads: {} });
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index,
      });
      rt.registerStateAccessors(accessors);

      client.emit(receivedFrame());

      expect(accessors.refetchThreads).toHaveBeenCalledTimes(1);
      expect(index.set).toHaveBeenCalledWith('conv-1', THREAD);
      expect(accessors.setThreads).not.toHaveBeenCalled();
      rt.teardown();
    });

    it('drops a duplicate event_id (mapper runs once)', () => {
      const client = makeClient();
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit(receivedFrame());
      client.emit(receivedFrame());

      expect(accessors.setThreads).toHaveBeenCalledTimes(1);
      rt.teardown();
    });

    it('ignores frames with an unknown type', () => {
      const client = makeClient();
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit({ type: 'totally.unknown', event_id: 'evt-u' });

      expect(accessors.getThreads).not.toHaveBeenCalled();
      expect(accessors.setThreads).not.toHaveBeenCalled();
      rt.teardown();
    });

    it('does not reconcile on subscribed without reconcile_required', async () => {
      const client = makeClient();
      const reconcileService = makeReconcileService();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(makeAccessors());

      client.emit({ type: 'subscribed' });
      await flushPromises();

      expect(reconcileService.startReconciliation).not.toHaveBeenCalled();
      rt.teardown();
    });
  });

  describe('reconciliation', () => {
    it('starts reconciliation with an accessor-derived context', async () => {
      const client = makeClient();
      const reconcileService = makeReconcileService();
      const router = createInboxEventRouter({
        dedupeStore: createEventDedupeStore(),
        isDev: false,
      });
      const activeThread = { to: THREAD, contact_id: CONTACT };
      const accessors = makeAccessors({
        searchQuery: 'alice',
        limit: 100,
        offset: 2,
        conversationLimit: 50,
        conversationOffset: 3,
        activeThread,
      });
      const rt = build({
        store: makeStore({
          inboxRealtimeEnabled: true,
          inboxUnknownContactThreadsEnabled: true,
        }),
        client,
        router,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit({ type: 'subscribed', reconcile_required: true });
      await flushPromises();

      expect(reconcileService.startReconciliation).toHaveBeenCalledWith({
        activeTab: 'all',
        searchQuery: 'alice',
        limit: 100,
        offset: 2,
        activeThread,
        selectedThreadKey: THREAD,
        getSelectedThreadKey: expect.any(Function),
        conversationLimit: 50,
        conversationOffset: 3,
        isInboxUnknownContactThreadsEnabled: true,
        unreadThreads: {},
        threads: expect.any(Object),
        threadListCount: 1,
        queuedEvents: [],
      });
      const reconcileContext =
        reconcileService.startReconciliation.mock.calls[0][0];
      expect(reconcileContext.getSelectedThreadKey()).toBe(THREAD);
      expect(router.isReconciling).toBe(false);
      rt.teardown();
    });

    it('buffers fanout during reconcile and flushes on completion', async () => {
      const client = makeClient();
      const pending = deferred();
      const reconcileService = makeReconcileService();
      reconcileService.startReconciliation.mockReturnValue(pending.promise);
      const router = createInboxEventRouter({
        dedupeStore: createEventDedupeStore(),
        isDev: false,
      });
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        router,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit({ type: 'subscribed', reconcile_required: true });
      expect(router.isReconciling).toBe(true);

      client.emit(receivedFrame());
      expect(router.queueLength).toBe(1);
      expect(accessors.setThreads).not.toHaveBeenCalled();

      pending.resolve();
      await flushPromises();

      expect(router.isReconciling).toBe(false);
      expect(accessors.setThreads).toHaveBeenCalledTimes(1);
      rt.teardown();
    });

    it('flushes the buffer even when reconciliation fails', async () => {
      const client = makeClient();
      const pending = deferred();
      const reconcileService = makeReconcileService();
      reconcileService.startReconciliation.mockReturnValue(pending.promise);
      const router = createInboxEventRouter({
        dedupeStore: createEventDedupeStore(),
        isDev: false,
      });
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        router,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit({ type: 'subscribed', reconcile_required: true });
      client.emit(receivedFrame());
      expect(router.queueLength).toBe(1);

      pending.reject(new Error('boom'));
      await flushPromises();

      expect(router.isReconciling).toBe(false);
      expect(accessors.setThreads).toHaveBeenCalledTimes(1);
      rt.teardown();
    });

    it('passes recently dispatched fanout frames as queuedEvents', async () => {
      const client = makeClient();
      const reconcileService = makeReconcileService();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(makeAccessors());

      const frame = receivedFrame();
      client.emit(frame);
      client.emit({ type: 'subscribed', reconcile_required: true });
      await flushPromises();

      expect(reconcileService.startReconciliation).toHaveBeenCalledWith(
        expect.objectContaining({ queuedEvents: [frame] })
      );
      rt.teardown();
    });

    it('chains a follow-up reconcile when an intent arrives mid-flight', async () => {
      const client = makeClient();
      const first = deferred();
      const followUp = deferred();
      const reconcileService = makeReconcileService();
      reconcileService.isReconciliationInFlight
        .mockReturnValueOnce(false) // first intent starts the run
        .mockReturnValueOnce(true); // second intent arrives mid-flight
      reconcileService.startReconciliation
        .mockReturnValueOnce(first.promise) // first run
        .mockReturnValueOnce(first.promise) // second intent coalesced
        .mockReturnValueOnce(followUp.promise); // chained follow-up run
      const router = createInboxEventRouter({
        dedupeStore: createEventDedupeStore(),
        isDev: false,
      });
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        router,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit({ type: 'subscribed', reconcile_required: true });
      client.emit({ type: 'subscribed', reconcile_required: true });
      client.emit(receivedFrame());

      expect(reconcileService.startReconciliation).toHaveBeenCalledTimes(2);

      first.resolve();
      await flushPromises();

      // The superseded generation must not flush: the buffer waits for the
      // follow-up run's fresh baseline.
      expect(reconcileService.startReconciliation).toHaveBeenCalledTimes(3);
      expect(router.isReconciling).toBe(true);
      expect(accessors.setThreads).not.toHaveBeenCalled();

      followUp.resolve();
      await flushPromises();

      expect(router.isReconciling).toBe(false);
      expect(accessors.setThreads).toHaveBeenCalledTimes(1);
      rt.teardown();
    });

    it('does not start a follow-up reconcile after teardown', async () => {
      const client = makeClient();
      const first = deferred();
      const reconcileService = makeReconcileService();
      reconcileService.isReconciliationInFlight
        .mockReturnValueOnce(false) // first intent starts the run
        .mockReturnValueOnce(true); // second intent arrives mid-flight
      reconcileService.startReconciliation
        .mockReturnValueOnce(first.promise) // first run
        .mockReturnValueOnce(first.promise); // second intent coalesced
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(makeAccessors());

      client.emit({ type: 'subscribed', reconcile_required: true });
      client.emit({ type: 'subscribed', reconcile_required: true });
      expect(reconcileService.startReconciliation).toHaveBeenCalledTimes(2);

      rt.teardown();
      first.resolve();
      await flushPromises();

      // No zombie follow-up run is launched after teardown.
      expect(reconcileService.startReconciliation).toHaveBeenCalledTimes(2);
    });

    it('does not flush when the reconcile settles after teardown', async () => {
      const client = makeClient();
      const pending = deferred();
      const reconcileService = makeReconcileService();
      reconcileService.startReconciliation.mockReturnValue(pending.promise);
      const router = createInboxEventRouter({
        dedupeStore: createEventDedupeStore(),
        isDev: false,
      });
      const completeSpy = jest.spyOn(router, 'completeReconciliation');
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        router,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit({ type: 'subscribed', reconcile_required: true });
      client.emit(receivedFrame());
      rt.teardown();
      pending.resolve();
      await flushPromises();

      expect(completeSpy).not.toHaveBeenCalled();
      expect(accessors.setThreads).not.toHaveBeenCalled();
    });
  });

  describe('teardown', () => {
    it('removes the listener and clears router handlers, buffer, and bridge', () => {
      const client = makeClient();
      const reconcileService = makeReconcileService();
      const router = createInboxEventRouter({
        dedupeStore: createEventDedupeStore(),
        isDev: false,
      });
      const setFanoutSpy = jest.spyOn(router, 'setFanoutHandler');
      const setReconcileSpy = jest.spyOn(router, 'setReconcileStartHandler');
      const resetSpy = jest.spyOn(router, 'reset');
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        router,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);
      const registered = client.onMessage.mock.calls[0][0];
      expect(setFanoutSpy).toHaveBeenLastCalledWith(expect.any(Function));
      expect(setReconcileSpy).toHaveBeenLastCalledWith(expect.any(Function));

      rt.teardown();

      expect(client.offMessage).toHaveBeenCalledWith(registered);
      expect(setFanoutSpy).toHaveBeenLastCalledWith(null);
      expect(setReconcileSpy).toHaveBeenLastCalledWith(null);
      expect(resetSpy).toHaveBeenCalled();
      expect(reconcileService.setBridge).toHaveBeenLastCalledWith(null);

      client.emit(receivedFrame());
      expect(accessors.setThreads).not.toHaveBeenCalled();
    });
  });

  describe('patch application (injected mapEvent)', () => {
    function buildWithMapEvent(patchOrFn, { state = {}, user = {} } = {}) {
      const client = makeClient();
      const mapEvent = jest.fn(
        typeof patchOrFn === 'function' ? patchOrFn : () => patchOrFn
      );
      const index = makeIndex();
      const accessors = makeAccessors(state);
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true, user }),
        client,
        mapEvent,
        reconcileService: makeReconcileService(),
        index,
      });
      rt.registerStateAccessors(accessors);
      return { client, mapEvent, index, accessors, rt };
    }

    it('merges a partial threads patch into the current map', () => {
      const { client, accessors, rt } = buildWithMapEvent({
        threads: { [OTHER_THREAD]: { to: OTHER_THREAD, contact_id: 202 } },
      });

      client.emit(receivedFrame());

      expect(accessors.setThreads).toHaveBeenCalledWith({
        [THREAD]: expect.objectContaining({ to: THREAD }),
        [OTHER_THREAD]: { to: OTHER_THREAD, contact_id: 202 },
      });
      rt.teardown();
    });

    it('forwards isSuperUser and currentUserId to the mapper context', () => {
      const { client, mapEvent, rt } = buildWithMapEvent(
        {},
        { user: { is_super: true } }
      );

      client.emit(receivedFrame());

      expect(mapEvent).toHaveBeenCalledWith(
        {
          threads: expect.any(Object),
          conversation: expect.any(Array),
          unreadKeys: expect.any(Array),
          unreadThreads: expect.any(Object),
        },
        receivedFrame(),
        expect.objectContaining({ isSuperUser: true, currentUserId: 42 })
      );
      rt.teardown();
    });

    it('derives openThreadKey from the active thread accessor', () => {
      const activeThread = { to: THREAD, contact_id: CONTACT };
      const { client, mapEvent, rt } = buildWithMapEvent(
        {},
        { state: { activeThread } }
      );

      client.emit(receivedFrame());

      expect(mapEvent).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Object),
        expect.objectContaining({ openThreadKey: THREAD })
      );
      rt.teardown();
    });

    it('applies conversationIdIndex entries through the injected index', () => {
      const { client, index, rt } = buildWithMapEvent({
        conversationIdIndex: [{ conversationId: 'c9', threadKey: 'k9' }],
      });

      client.emit(receivedFrame());

      expect(index.set).toHaveBeenCalledWith('c9', 'k9');
      rt.teardown();
    });

    it('forwards accountUnreadCount to the optional badge setter', () => {
      const { client, accessors, rt } = buildWithMapEvent({
        accountUnreadCount: 7,
      });

      client.emit(receivedFrame());

      expect(accessors.setAccountUnreadCount).toHaveBeenCalledWith(7);
      rt.teardown();
    });

    it('invokes refetchThreads on a refetch: list patch', () => {
      const { client, accessors, rt } = buildWithMapEvent({ refetch: 'list' });

      client.emit(receivedFrame());

      expect(accessors.refetchThreads).toHaveBeenCalledTimes(1);
      expect(accessors.refetchOpenConversation).not.toHaveBeenCalled();
      rt.teardown();
    });

    it('invokes refetchOpenConversation on a refetch: conversation patch', () => {
      const { client, accessors, rt } = buildWithMapEvent({
        refetch: 'conversation',
      });

      client.emit(receivedFrame());

      expect(accessors.refetchOpenConversation).toHaveBeenCalledTimes(1);
      expect(accessors.refetchThreads).not.toHaveBeenCalled();
      rt.teardown();
    });

    it('invokes both refetchers on a refetch: [list, conversation] patch', () => {
      const { client, accessors, rt } = buildWithMapEvent({
        refetch: ['list', 'conversation'],
      });

      client.emit(receivedFrame());

      expect(accessors.refetchThreads).toHaveBeenCalledTimes(1);
      expect(accessors.refetchOpenConversation).toHaveBeenCalledTimes(1);
      rt.teardown();
    });

    it('forwards outboundEcho metadata to the optional echo accessor', () => {
      const outboundEcho = {
        type: 'created',
        threadKey: THREAD,
        messageId: 'msg-1',
        body: 'Outbound',
        createdAt: '2026-07-31T11:00:00Z',
      };
      const { client, accessors, rt } = buildWithMapEvent({ outboundEcho });
      accessors.onOutboundEcho = jest.fn();

      client.emit(receivedFrame());

      expect(accessors.onOutboundEcho).toHaveBeenCalledWith(outboundEcho);
      rt.teardown();
    });

    it('tolerates an outboundEcho patch when no echo accessor is registered', () => {
      const { client, rt } = buildWithMapEvent({
        outboundEcho: { type: 'sent', messageId: 'msg-1' },
      });

      expect(() => client.emit(receivedFrame())).not.toThrow();
      rt.teardown();
    });

    it('mutates nothing for an empty patch', () => {
      const { client, index, accessors, rt } = buildWithMapEvent({});

      client.emit(receivedFrame());

      expect(accessors.setThreads).not.toHaveBeenCalled();
      expect(accessors.setConversation).not.toHaveBeenCalled();
      expect(accessors.setUnreadKeys).not.toHaveBeenCalled();
      expect(accessors.setUnreadThreads).not.toHaveBeenCalled();
      expect(accessors.setAccountUnreadCount).not.toHaveBeenCalled();
      expect(accessors.refetchThreads).not.toHaveBeenCalled();
      expect(accessors.refetchOpenConversation).not.toHaveBeenCalled();
      expect(index.set).not.toHaveBeenCalled();
      rt.teardown();
    });

    it('forwards currentUser into the mapper context for Sent By attribution', () => {
      const mapEvent = jest.fn(() => ({}));
      const client = makeClient();
      const accessors = makeAccessors({
        currentUser: {
          uuid: 'user-uuid-1',
          first_name: 'Testman',
          last_name: 'Jones',
          email: 'tj@test.com',
        },
      });
      const rt = useInboxRealtimeState({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        router: createInboxEventRouter({
          dedupeStore: createEventDedupeStore(),
          isDev: false,
        }),
        mapEvent,
        reconcileService: makeReconcileService(),
        scheduler: makeScheduler(),
        telemetry: makeTelemetry(),
        clock: makeClock(),
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);

      client.emit(receivedFrame());

      expect(mapEvent).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(Object),
        expect.objectContaining({
          currentUser: {
            uuid: 'user-uuid-1',
            first_name: 'Testman',
            last_name: 'Jones',
            email: 'tj@test.com',
          },
          telemetry: expect.any(Object),
        })
      );
      rt.teardown();
    });
  });

  describe('reconcile bridge', () => {
    it('forwards baseline replacements from the service to the accessors', () => {
      const client = makeClient();
      const reconcileService = makeReconcileService();
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);
      const bridge = reconcileService.setBridge.mock.calls[0][0];

      const threads = { [THREAD]: { to: THREAD } };
      const metadata = { total_count: 1 };
      const unread = { [THREAD]: { to: THREAD, unread: true } };
      const keys = [THREAD];
      const conversation = [{ message_id: 'msg-1' }];
      bridge.setThreads(threads, metadata);
      bridge.setUnreadThreads(unread, keys);
      bridge.setUnreadKeys(keys);
      bridge.setConversation(conversation);

      expect(accessors.setThreads).toHaveBeenCalledWith(threads, metadata);
      expect(accessors.setUnreadThreads).toHaveBeenCalledWith(unread, keys);
      expect(accessors.setUnreadKeys).toHaveBeenCalledWith(keys);
      expect(accessors.setConversation).toHaveBeenCalledWith(
        conversation,
        undefined
      );
      rt.teardown();
    });

    it('preserves single-arg setThreads/setUnreadThreads arity for F4 patches', () => {
      const reconcileService = makeReconcileService();
      const accessors = makeAccessors();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client: makeClient(),
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);
      const bridge = reconcileService.setBridge.mock.calls[0][0];

      bridge.setThreads({ [THREAD]: { to: THREAD } });
      bridge.setUnreadThreads({ [THREAD]: { to: THREAD, unread: true } });

      expect(accessors.setThreads.mock.calls[0]).toHaveLength(1);
      expect(accessors.setUnreadThreads.mock.calls[0]).toHaveLength(1);
      expect(bridge.getThreads()).toEqual(accessors.getThreads());
      expect(bridge.getUnreadThreads()).toEqual(accessors.getUnreadThreads());
      rt.teardown();
    });

    it('ignores setConversation when forThreadKey no longer matches selection', () => {
      const reconcileService = makeReconcileService();
      const accessors = makeAccessors({
        activeThread: { to: THREAD, contact_id: CONTACT },
      });
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client: makeClient(),
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);
      const bridge = reconcileService.setBridge.mock.calls[0][0];

      bridge.setConversation([{ message_id: 'stale-a' }], '+15550009999');

      expect(accessors.setConversation).not.toHaveBeenCalled();

      bridge.setConversation([{ message_id: 'fresh' }], THREAD);
      expect(accessors.setConversation).toHaveBeenCalledWith(
        [{ message_id: 'fresh' }],
        THREAD
      );
      rt.teardown();
    });

    it('ignores baseline writes from a superseded wiring’s bridge', async () => {
      const client = makeClient();
      const reconcileService = makeReconcileService();
      const store = makeStore({ inboxRealtimeEnabled: true });
      const accessors = makeAccessors();
      const rt = build({
        store,
        client,
        reconcileService,
        index: makeIndex(),
      });
      rt.registerStateAccessors(accessors);
      const staleBridge = reconcileService.setBridge.mock.calls[0][0];

      // Rewire (flag off → on): the service gets a fresh bridge stamped with
      // the new wiring generation; the captured stale bridge goes inert.
      store.commit('setFlag', false);
      await nextTick();
      store.commit('setFlag', true);
      await nextTick();
      const liveBridge = reconcileService.setBridge.mock.calls.at(-1)[0];

      staleBridge.setThreads({ stale: {} });
      staleBridge.setUnreadThreads({ stale: {} }, ['stale']);
      staleBridge.setUnreadKeys(['stale']);
      staleBridge.setConversation([{ stale: true }]);

      expect(accessors.setThreads).not.toHaveBeenCalled();
      expect(accessors.setUnreadThreads).not.toHaveBeenCalled();
      expect(accessors.setUnreadKeys).not.toHaveBeenCalled();
      expect(accessors.setConversation).not.toHaveBeenCalled();

      liveBridge.setThreads({ fresh: {} });
      // Single-arg call must stay single-arg (F4 pagination guard).
      expect(accessors.setThreads).toHaveBeenCalledWith({ fresh: {} });
      expect(accessors.setThreads.mock.calls[0]).toHaveLength(1);
      rt.teardown();
    });
  });

  describe('scheduler wiring (T6)', () => {
    it('starts the scheduler when the flag is on and accessors are registered', () => {
      const scheduler = makeScheduler();
      const reconcileService = makeReconcileService();
      reconcileService.start = jest.fn().mockResolvedValue(undefined);
      const accessors = makeAccessors({
        searchQuery: 'alice',
        activeThread: { to: THREAD, contact_id: CONTACT },
      });
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client: makeClient(),
        reconcileService,
        scheduler,
        index: makeIndex(),
      });

      rt.registerStateAccessors(accessors);

      expect(scheduler.start).toHaveBeenCalledTimes(1);
      const startOpts = scheduler.start.mock.calls[0][0];
      expect(startOpts.isEnabled()).toBe(true);
      expect(startOpts.getContext()).toEqual(
        expect.objectContaining({
          activeTab: 'all',
          searchQuery: 'alice',
          activeThread: { to: THREAD, contact_id: CONTACT },
          selectedThreadKey: THREAD,
          getSelectedThreadKey: expect.any(Function),
        })
      );
      expect(startOpts.getContext().getSelectedThreadKey()).toBe(THREAD);

      startOpts.reconcileFn({ reason: 'periodic' });
      expect(reconcileService.start).toHaveBeenCalledWith({
        reason: 'periodic',
        context: expect.objectContaining({
          searchQuery: 'alice',
          activeThread: { to: THREAD, contact_id: CONTACT },
          selectedThreadKey: THREAD,
          getSelectedThreadKey: expect.any(Function),
        }),
      });
      rt.teardown();
      expect(scheduler.stop).toHaveBeenCalled();
    });

    it('stops the scheduler when the flag turns off', async () => {
      const scheduler = makeScheduler();
      const store = makeStore({ inboxRealtimeEnabled: true });
      const rt = build({
        store,
        client: makeClient(),
        reconcileService: makeReconcileService(),
        scheduler,
        index: makeIndex(),
      });
      rt.registerStateAccessors(makeAccessors());
      expect(scheduler.start).toHaveBeenCalledTimes(1);

      store.commit('setFlag', false);
      await nextTick();

      expect(scheduler.stop).toHaveBeenCalled();
      rt.teardown();
    });
  });

  describe('connectionStatus (T6)', () => {
    it('maps client degraded (backoff after grace) to reconnecting', () => {
      const client = makeClient();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });
      rt.registerStateAccessors(makeAccessors());

      client.emitState({
        state: 'backoff',
        degraded: true,
        disconnectedAt: 1,
      });

      expect(rt.connectionStatus.value).toBe('reconnecting');
      rt.teardown();
    });

    it('maps subscribed to live then hidden after 3s when SHOW_LIVE is true', () => {
      const client = makeClient();
      const clock = makeClock();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        clock,
        showLiveStatus: true,
        index: makeIndex(),
      });
      rt.registerStateAccessors(makeAccessors());

      client.emitState({
        state: 'subscribed',
        degraded: false,
        disconnectedAt: null,
      });
      expect(rt.connectionStatus.value).toBe('live');

      clock.flush(REALTIME_STATUS_LIVE_VISIBLE_MS);
      expect(rt.connectionStatus.value).toBe('hidden');
      rt.teardown();
    });

    it('keeps subscribed status hidden when SHOW_LIVE is false', () => {
      const client = makeClient();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        showLiveStatus: false,
        index: makeIndex(),
      });
      rt.registerStateAccessors(makeAccessors());

      client.emitState({
        state: 'subscribed',
        degraded: false,
        disconnectedAt: null,
      });
      expect(rt.connectionStatus.value).toBe('hidden');
      rt.teardown();
    });

    it('hides status for backoff before grace (not yet degraded)', () => {
      const client = makeClient();
      const rt = build({
        store: makeStore({ inboxRealtimeEnabled: true }),
        client,
        reconcileService: makeReconcileService(),
        index: makeIndex(),
      });
      rt.registerStateAccessors(makeAccessors());

      client.emitState({
        state: 'backoff',
        degraded: false,
        disconnectedAt: 1,
      });
      expect(rt.connectionStatus.value).toBe('hidden');
      rt.teardown();
    });
  });

  describe('flag toggle mid-session teardown (T6)', () => {
    it('stops scheduler, drops state subscriptions, and emits no telemetry', async () => {
      const client = makeClient();
      const scheduler = makeScheduler();
      const telemetry = makeTelemetry();
      const store = makeStore({ inboxRealtimeEnabled: true });
      const rt = build({
        store,
        client,
        reconcileService: makeReconcileService(),
        scheduler,
        telemetry,
        index: makeIndex(),
      });
      rt.registerStateAccessors(makeAccessors());

      expect(client.onStateChange).toHaveBeenCalled();
      const statusListener = client.onStateChange.mock.calls[0][0];
      expect(scheduler.start).toHaveBeenCalledTimes(1);

      store.commit('setFlag', false);
      await nextTick();

      expect(scheduler.stop).toHaveBeenCalled();
      expect(client.offStateChange).toHaveBeenCalledWith(statusListener);
      expect(rt.connectionStatus.value).toBe('hidden');

      // After unwire, status snapshots and fanout must not reach telemetry.
      telemetry.dedupeSuppressed.mockClear();
      telemetry.updateLatency.mockClear();
      telemetry.reconcileStarted.mockClear();
      client.emitState({
        state: 'subscribed',
        degraded: false,
        disconnectedAt: null,
      });
      client.emit(receivedFrame({ event_id: 'evt-after-off' }));
      expect(telemetry.dedupeSuppressed).not.toHaveBeenCalled();
      expect(telemetry.updateLatency).not.toHaveBeenCalled();
      expect(telemetry.reconcileStarted).not.toHaveBeenCalled();
      expect(rt.connectionStatus.value).toBe('hidden');

      rt.teardown();
    });
  });
});
