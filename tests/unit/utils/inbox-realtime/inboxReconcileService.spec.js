import {
  getContactMessages,
  getThreads,
  getUnreadThreads,
} from '@/api/messages.api';
import { getThreadKey } from '@/utils/inboxThread';
import {
  clear,
  get,
  rebuildFromThreadsAndEvents,
} from '@/utils/inbox-realtime/conversationIdIndex';
import {
  INBOX_RECONCILE_REASONS,
  INBOX_TABS,
  createInboxReconcileService,
  hasSelectedThreadAffinity,
  normalizeReconcileReason,
  resolveReconcileErrorClass,
} from '@/utils/inbox-realtime/inboxReconcileService';

jest.mock('@/api/messages.api', () => ({
  getThreads: jest.fn(),
  getUnreadThreads: jest.fn(),
  getContactMessages: jest.fn(),
}));

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeTelemetry() {
  return {
    reconcileStarted: jest.fn(),
    reconcileCompleted: jest.fn(),
    reconcile: jest.fn(),
  };
}

describe('inboxReconcileService', () => {
  let bridge;
  let service;
  let telemetry;
  let nowMs;

  beforeEach(() => {
    jest.clearAllMocks();
    clear();

    bridge = {
      setThreads: jest.fn(),
      setUnreadThreads: jest.fn(),
      setUnreadKeys: jest.fn(),
      setConversation: jest.fn(),
    };

    telemetry = makeTelemetry();
    nowMs = 1000000;

    service = createInboxReconcileService({
      rebuildIndex: rebuildFromThreadsAndEvents,
      resolveThreadKey: getThreadKey,
      telemetry,
      now: () => nowMs,
    });
    service.setBridge(bridge);
  });

  it('uses getThreads for the ALL tab and passes search, limit, and offset unchanged', async () => {
    getThreads.mockResolvedValue({
      threads: {
        '+15551110001': {
          conversation_id: 'conv-all-1',
          to: '+15551110001',
          contact_id: 101,
        },
      },
      unread: ['+15551110001'],
      metadata: { total_count: 1 },
    });

    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: 'alice',
      limit: 100,
      offset: 2,
    });

    expect(getThreads).toHaveBeenCalledWith('alice', 100, 2);
    expect(getUnreadThreads).not.toHaveBeenCalled();
    expect(bridge.setThreads).toHaveBeenCalledWith(
      {
        '+15551110001': expect.objectContaining({
          conversation_id: 'conv-all-1',
        }),
      },
      { total_count: 1 }
    );
    expect(bridge.setUnreadKeys).toHaveBeenCalledWith(['+15551110001']);
    // F4: unread page keys are mirrored with a single-arg setUnreadThreads.
    expect(bridge.setUnreadThreads).toHaveBeenCalledWith({
      '+15551110001': expect.objectContaining({ unread: true }),
    });
    expect(bridge.setUnreadThreads.mock.calls[0]).toHaveLength(1);
  });

  it('uses getUnreadThreads for the UNREAD tab and passes search, limit, and offset unchanged', async () => {
    getUnreadThreads.mockResolvedValue({
      threads: {
        '+15552220002': {
          conversation_id: 'conv-unread-1',
          from: '+15552220002',
          contact_id: 202,
        },
      },
    });

    await service.startReconciliation({
      activeTab: INBOX_TABS.UNREAD,
      searchQuery: 'bob',
      limit: 50,
      offset: 3,
    });

    expect(getUnreadThreads).toHaveBeenCalledWith({
      limit: 50,
      offset: 3,
      is_read: false,
      search: 'bob',
    });
    expect(getThreads).not.toHaveBeenCalled();
    expect(bridge.setUnreadThreads).toHaveBeenCalledWith(
      {
        '+15552220002': expect.objectContaining({
          conversation_id: 'conv-unread-1',
        }),
      },
      ['+15552220002']
    );
    expect(bridge.setUnreadKeys).toHaveBeenCalledWith(['+15552220002']);
    expect(bridge.setThreads).not.toHaveBeenCalled();
  });

  it('keeps unreadThreads coherent after All-tab reconcile (F4)', async () => {
    getThreads.mockResolvedValue({
      threads: {
        a: { to: 'a', body: 'fresh', created_at: '2026-08-06T12:00:00Z' },
        b: { to: 'b', body: 'now read', created_at: '2026-08-06T11:00:00Z' },
      },
      unread: ['a'],
    });

    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      unreadThreads: {
        a: { to: 'a', body: 'stale', unread: true },
        b: { to: 'b', body: 'was unread', unread: true },
        c: { to: 'c', body: 'off-page', unread: true },
      },
    });

    // Single-arg: update a, drop b, leave off-page c — no Unread cursor reset.
    expect(bridge.setUnreadThreads).toHaveBeenCalledWith({
      a: expect.objectContaining({ body: 'fresh', unread: true }),
      c: expect.objectContaining({ body: 'off-page', unread: true }),
    });
    expect(bridge.setUnreadThreads.mock.calls[0]).toHaveLength(1);
  });

  it('F4 All sync uses live unreadThreads (preserves mid-flight non-overlap)', async () => {
    const pending = deferred();
    getThreads.mockReturnValue(pending.promise);
    let liveUnread = {
      a: { to: 'a', body: 'stale', unread: true },
      c: { to: 'c', body: 'off-page', unread: true },
    };
    bridge.getUnreadThreads = jest.fn(() => liveUnread);

    const started = service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      unreadThreads: { ...liveUnread },
    });

    liveUnread = {
      a: { to: 'a', body: 'stale', unread: true },
      c: { to: 'c', body: 'live mid-flight', unread: true },
    };
    pending.resolve({
      threads: {
        a: { to: 'a', body: 'fresh', created_at: '2026-08-06T12:00:00Z' },
      },
      unread: ['a'],
    });
    await started;

    expect(bridge.setUnreadThreads).toHaveBeenCalledWith({
      a: expect.objectContaining({ body: 'fresh', unread: true }),
      c: expect.objectContaining({ body: 'live mid-flight', unread: true }),
    });
  });

  it('indexes live unread-only threads when F4 sync is a no-op (F7)', async () => {
    const pending = deferred();
    getThreads.mockReturnValue(pending.promise);
    // Live map already matches the All page → sync returns null.
    let liveUnread = {
      a: {
        to: 'a',
        body: 'fresh',
        created_at: '2026-08-06T12:00:00Z',
        unread: true,
        conversation_id: 'conv-a',
      },
    };
    bridge.getUnreadThreads = jest.fn(() => liveUnread);

    const started = service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      unreadThreads: {},
    });

    // Mid-flight unread-only row must still be indexed even if sync no-ops.
    liveUnread = {
      ...liveUnread,
      z: {
        to: 'z',
        body: 'unread only',
        unread: true,
        conversation_id: 'conv-z',
      },
    };
    pending.resolve({
      threads: {
        a: {
          to: 'a',
          body: 'fresh',
          created_at: '2026-08-06T12:00:00Z',
          unread: true,
          conversation_id: 'conv-a',
        },
      },
      unread: ['a'],
    });
    await started;

    expect(bridge.setUnreadThreads).not.toHaveBeenCalled();
    expect(get('conv-a')).toBe('a');
    expect(get('conv-z')).toBe('z');
  });

  it('keeps All previews coherent after Unread-tab reconcile (F4)', async () => {
    getUnreadThreads.mockResolvedValue({
      threads: {
        a: {
          to: 'a',
          body: 'fresh unread',
          created_at: '2026-08-06T12:00:00Z',
        },
        z: { to: 'z', body: 'unread only' },
      },
    });

    await service.startReconciliation({
      activeTab: INBOX_TABS.UNREAD,
      threads: {
        a: { to: 'a', body: 'stale all', created_at: '2026-08-06T10:00:00Z' },
        b: { to: 'b', body: 'all only' },
      },
    });

    // Single-arg: overlap a updated, b untouched — no All cursor reset.
    expect(bridge.setThreads).toHaveBeenCalledWith({
      a: expect.objectContaining({ body: 'fresh unread', unread: true }),
      b: expect.objectContaining({ body: 'all only' }),
    });
    expect(bridge.setThreads.mock.calls[0]).toHaveLength(1);
  });

  it('refetches open thread messages via contact_id for known contacts', async () => {
    getThreads.mockResolvedValue({ threads: {} });
    getContactMessages.mockResolvedValue({
      conversation: [{ id: 1, body: 'hello' }],
    });

    const activeThread = {
      contact_id: 42,
      to: '+15553334444',
    };

    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
      activeThread,
      conversationLimit: 50,
      conversationOffset: 1,
    });

    expect(getContactMessages).toHaveBeenCalledWith(42, 50, 1);
    expect(bridge.setConversation).toHaveBeenCalledWith(
      [{ id: 1, body: 'hello' }],
      '+15553334444'
    );
  });

  it('refetches open thread messages via phone path for unknown contacts', async () => {
    getThreads.mockResolvedValue({ threads: {} });
    getContactMessages.mockResolvedValue({
      conversation: [{ id: 2, body: 'orphan' }],
    });

    const activeThread = {
      contact_id: 999,
      to: '+15556667777',
      is_unknown_contact: true,
    };

    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
      activeThread,
      conversationLimit: 25,
      conversationOffset: 2,
      isInboxUnknownContactThreadsEnabled: true,
    });

    expect(getContactMessages).toHaveBeenCalledWith(
      '+15556667777',
      25,
      2,
      '+15556667777'
    );
    expect(bridge.setConversation).toHaveBeenCalledWith(
      [{ id: 2, body: 'orphan' }],
      '+15556667777'
    );
  });

  it('does not refetch messages for the new-message draft thread', async () => {
    getThreads.mockResolvedValue({ threads: {} });

    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
      activeThread: { contact_id: 'new-message', isNewMessage: true },
    });

    expect(getContactMessages).not.toHaveBeenCalled();
    expect(bridge.setConversation).not.toHaveBeenCalled();
  });

  it('serializes concurrent startReconciliation calls to a single in-flight request', async () => {
    const pending = deferred();
    getThreads.mockReturnValue(pending.promise);

    const first = service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: 'one',
      limit: 100,
      offset: 1,
    });
    const second = service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: 'two',
      limit: 100,
      offset: 1,
    });

    expect(service.isReconciliationInFlight()).toBe(true);
    expect(second).toBe(first);

    pending.resolve({ threads: {} });
    await first;

    expect(getThreads).toHaveBeenCalledTimes(1);
    expect(service.isReconciliationInFlight()).toBe(false);
  });

  it('skips application and index rebuild when the bridge is swapped mid-flight', async () => {
    getThreads.mockResolvedValue({
      threads: {
        '+15551110001': {
          conversation_id: 'conv-captured',
          to: '+15551110001',
        },
      },
    });

    const started = service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
    });
    const lateBridge = {
      setThreads: jest.fn(),
      setUnreadThreads: jest.fn(),
      setUnreadKeys: jest.fn(),
      setConversation: jest.fn(),
    };
    // Swapped in mid-flight (unwire/re-wire): the superseded run must not
    // apply through either bridge or rebuild the shared index.
    service.setBridge(lateBridge);

    await started;

    expect(bridge.setThreads).not.toHaveBeenCalled();
    expect(bridge.setUnreadKeys).not.toHaveBeenCalled();
    expect(lateBridge.setThreads).not.toHaveBeenCalled();
    expect(lateBridge.setUnreadKeys).not.toHaveBeenCalled();
    expect(get('conv-captured')).toBeUndefined();
  });

  it('skips setConversation when the selected thread changes mid-flight on the same bridge', async () => {
    getThreads.mockResolvedValue({
      threads: {
        '+15551110001': {
          conversation_id: 'conv-a',
          to: '+15551110001',
          contact_id: 101,
        },
      },
      unread: [],
    });

    const pendingMessages = deferred();
    getContactMessages.mockReturnValue(pendingMessages.promise);

    let selectedThreadKey = '+15551110001';
    const activeThread = {
      contact_id: 101,
      to: '+15551110001',
    };

    const started = service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
      activeThread,
      selectedThreadKey,
      getSelectedThreadKey: () => selectedThreadKey,
      conversationLimit: 50,
      conversationOffset: 1,
    });

    // Let the thread-list fetch settle while open-thread messages stay pending.
    for (let i = 0; i < 10 && getContactMessages.mock.calls.length === 0; i++) {
      await Promise.resolve();
    }
    expect(getContactMessages).toHaveBeenCalled();
    expect(bridge.setThreads).toHaveBeenCalled();

    // Same bridge, different selection: A's in-flight response must not land
    // under B (plan §8 F3 selected-thread affinity).
    selectedThreadKey = '+15552220002';

    pendingMessages.resolve({
      conversation: [{ id: 1, body: 'from A' }],
    });
    await started;

    expect(bridge.setConversation).not.toHaveBeenCalled();
    expect(get('conv-a')).toBe('+15551110001');
  });

  it('passes the captured selectedThreadKey into setConversation when affinity holds', async () => {
    getThreads.mockResolvedValue({ threads: {} });
    getContactMessages.mockResolvedValue({
      conversation: [{ id: 9, body: 'still open' }],
    });

    const activeThread = {
      contact_id: 42,
      to: '+15553334444',
    };

    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
      activeThread,
      selectedThreadKey: '+15553334444',
      getSelectedThreadKey: () => '+15553334444',
      conversationLimit: 50,
      conversationOffset: 1,
    });

    expect(bridge.setConversation).toHaveBeenCalledWith(
      [{ id: 9, body: 'still open' }],
      '+15553334444'
    );
  });

  it('rebuilds conversationIdIndex from baseline threads and queued events', async () => {
    getThreads.mockResolvedValue({
      threads: {
        '+15551110001': {
          conversation_id: 'conv-baseline',
          to: '+15551110001',
        },
      },
    });

    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
      queuedEvents: [
        {
          type: 'message.received',
          payload: {
            conversation_id: 'conv-queued',
            to: '+15559998888',
          },
        },
      ],
    });

    expect(get('conv-baseline')).toBe('+15551110001');
    expect(get('conv-queued')).toBe('+15559998888');
  });

  it('indexes unread-only conversations from context.unreadThreads on All-tab reconcile (F7)', async () => {
    getThreads.mockResolvedValue({
      threads: {
        '+15551110001': {
          conversation_id: 'conv-all-page',
          to: '+15551110001',
        },
      },
    });

    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
      unreadThreads: {
        '+15552220002': {
          conversation_id: 'conv-unread-only',
          to: '+15552220002',
          unread: true,
        },
      },
    });

    expect(get('conv-all-page')).toBe('+15551110001');
    expect(get('conv-unread-only')).toBe('+15552220002');
  });

  it('merges index entries across reconciles instead of clearing prior mappings (F7)', async () => {
    getUnreadThreads.mockResolvedValue({
      threads: {
        '+15552220002': {
          conversation_id: 'conv-unread-1',
          to: '+15552220002',
        },
      },
    });
    getThreads.mockResolvedValue({
      threads: {
        '+15551110001': {
          conversation_id: 'conv-all-1',
          to: '+15551110001',
        },
      },
    });

    await service.startReconciliation({
      activeTab: INBOX_TABS.UNREAD,
      searchQuery: '',
      limit: 50,
      offset: 1,
    });
    expect(get('conv-unread-1')).toBe('+15552220002');

    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
    });

    expect(get('conv-unread-1')).toBe('+15552220002');
    expect(get('conv-all-1')).toBe('+15551110001');
  });

  it('notifies reconciliation completion listeners after success', async () => {
    getThreads.mockResolvedValue({ threads: {} });
    const onComplete = jest.fn();

    service.onReconciliationComplete(onComplete);
    await service.startReconciliation({
      activeTab: INBOX_TABS.ALL,
      searchQuery: '',
      limit: 100,
      offset: 1,
    });

    expect(onComplete).toHaveBeenCalledWith();
  });

  it('rebuilds conversationIdIndex even when active thread message refetch fails', async () => {
    getThreads.mockResolvedValue({
      threads: {
        '+15551110001': {
          conversation_id: 'conv-baseline',
          to: '+15551110001',
        },
      },
    });
    getContactMessages.mockRejectedValue(new Error('message fetch failed'));

    const activeThread = {
      contact_id: 42,
      to: '+15551110001',
    };

    await expect(
      service.startReconciliation({
        activeTab: INBOX_TABS.ALL,
        searchQuery: '',
        limit: 100,
        offset: 1,
        activeThread,
        conversationLimit: 50,
        conversationOffset: 1,
      })
    ).rejects.toThrow('message fetch failed');

    expect(get('conv-baseline')).toBe('+15551110001');
    expect(bridge.setThreads).toHaveBeenCalled();
    expect(bridge.setConversation).not.toHaveBeenCalled();
  });

  it('notifies reconciliation completion listeners with errors', async () => {
    const error = new Error('network failure');
    getThreads.mockRejectedValue(error);
    const onComplete = jest.fn();

    service.onReconciliationComplete(onComplete);

    await expect(
      service.startReconciliation({
        activeTab: INBOX_TABS.ALL,
        searchQuery: '',
        limit: 100,
        offset: 1,
      })
    ).rejects.toThrow('network failure');

    expect(onComplete).toHaveBeenCalledWith(error);
  });

  describe('start({ reason, context }) telemetry', () => {
    const reasons = Object.values(INBOX_RECONCILE_REASONS);

    it.each(reasons)(
      'passes reason %s through to reconcile_started and reconcile_completed',
      async (reason) => {
        getThreads.mockResolvedValue({ threads: {} });
        nowMs = 5000;
        const started = service.start({
          reason,
          context: {
            activeTab: INBOX_TABS.ALL,
            searchQuery: '',
            limit: 100,
            offset: 1,
          },
        });
        nowMs = 5042;
        await started;

        expect(telemetry.reconcileStarted).toHaveBeenCalledTimes(1);
        expect(telemetry.reconcileStarted).toHaveBeenCalledWith({ reason });
        expect(telemetry.reconcileCompleted).toHaveBeenCalledTimes(1);
        expect(telemetry.reconcileCompleted).toHaveBeenCalledWith({
          reason,
          duration_ms: 42,
        });
        expect(telemetry.reconcile).not.toHaveBeenCalled();
      }
    );

    it('emits threads_added / threads_updated when list length changes', async () => {
      getThreads.mockResolvedValue({
        threads: {
          '+15551110001': { conversation_id: 'c1', to: '+15551110001' },
          '+15551110002': { conversation_id: 'c2', to: '+15551110002' },
          '+15551110003': { conversation_id: 'c3', to: '+15551110003' },
        },
      });

      nowMs = 10000;
      const started = service.start({
        reason: INBOX_RECONCILE_REASONS.PERIODIC,
        context: {
          activeTab: INBOX_TABS.ALL,
          searchQuery: '',
          limit: 100,
          offset: 1,
          threadListCount: 1,
        },
      });
      nowMs = 10080;
      await started;

      expect(telemetry.reconcileCompleted).toHaveBeenCalledWith({
        reason: INBOX_RECONCILE_REASONS.PERIODIC,
        duration_ms: 80,
        threads_added: 2,
        threads_updated: 1,
      });
    });

    it('omits delta dimensions when threadListCount is not provided', async () => {
      getThreads.mockResolvedValue({
        threads: {
          '+15551110001': { conversation_id: 'c1', to: '+15551110001' },
        },
      });

      await service.start({
        reason: INBOX_RECONCILE_REASONS.FOCUS,
        context: {
          activeTab: INBOX_TABS.ALL,
          searchQuery: '',
          limit: 100,
          offset: 1,
        },
      });

      expect(telemetry.reconcileCompleted).toHaveBeenCalledWith({
        reason: INBOX_RECONCILE_REASONS.FOCUS,
        duration_ms: 0,
      });
    });

    it('emits failure telemetry with error_class and without message body', async () => {
      const error = new Error('GET /messages leaked +15551234567 body');
      error.name = 'AxiosError';
      error.code = 'ERR_BAD_RESPONSE';
      error.response = { status: 503, data: { detail: 'secret' } };
      getThreads.mockRejectedValue(error);

      nowMs = 20000;
      const started = service.start({
        reason: INBOX_RECONCILE_REASONS.DISCONNECTED_RECOVERY,
        context: {
          activeTab: INBOX_TABS.ALL,
          searchQuery: '',
          limit: 100,
          offset: 1,
        },
      });
      nowMs = 20015;

      await expect(started).rejects.toThrow('leaked');

      expect(telemetry.reconcileStarted).toHaveBeenCalledWith({
        reason: INBOX_RECONCILE_REASONS.DISCONNECTED_RECOVERY,
      });
      expect(telemetry.reconcileCompleted).not.toHaveBeenCalled();
      expect(telemetry.reconcile).toHaveBeenCalledTimes(1);
      expect(telemetry.reconcile).toHaveBeenCalledWith({
        reason: INBOX_RECONCILE_REASONS.DISCONNECTED_RECOVERY,
        outcome: 'failure',
        error_class: 'http_503',
        duration_ms: 15,
      });

      const failurePayload = telemetry.reconcile.mock.calls[0][0];
      expect(JSON.stringify(failurePayload)).not.toMatch(/15551234567/);
      expect(failurePayload).not.toHaveProperty('message');
      expect(Object.keys(failurePayload).sort()).toEqual(
        ['duration_ms', 'error_class', 'outcome', 'reason'].sort()
      );
    });

    it('coalesces concurrent start() calls to a single in-flight reconcile', async () => {
      const pending = deferred();
      getThreads.mockReturnValue(pending.promise);

      const first = service.start({
        reason: INBOX_RECONCILE_REASONS.SUBSCRIBED,
        context: {
          activeTab: INBOX_TABS.ALL,
          searchQuery: 'one',
          limit: 100,
          offset: 1,
        },
      });
      const second = service.start({
        reason: INBOX_RECONCILE_REASONS.PERIODIC,
        context: {
          activeTab: INBOX_TABS.ALL,
          searchQuery: 'two',
          limit: 100,
          offset: 1,
        },
      });

      expect(second).toBe(first);
      expect(service.isReconciliationInFlight()).toBe(true);
      expect(telemetry.reconcileStarted).toHaveBeenCalledTimes(1);
      expect(telemetry.reconcileStarted).toHaveBeenCalledWith({
        reason: INBOX_RECONCILE_REASONS.SUBSCRIBED,
      });

      nowMs = 1000050;
      pending.resolve({ threads: {} });
      await first;

      expect(getThreads).toHaveBeenCalledTimes(1);
      expect(telemetry.reconcileCompleted).toHaveBeenCalledTimes(1);
      expect(telemetry.reconcileCompleted).toHaveBeenCalledWith({
        reason: INBOX_RECONCILE_REASONS.SUBSCRIBED,
        duration_ms: 50,
      });
      expect(service.isReconciliationInFlight()).toBe(false);
    });

    it('startReconciliation defaults reason to subscribed for M2 callers', async () => {
      getThreads.mockResolvedValue({ threads: {} });

      await service.startReconciliation({
        activeTab: INBOX_TABS.ALL,
        searchQuery: '',
        limit: 100,
        offset: 1,
      });

      expect(telemetry.reconcileStarted).toHaveBeenCalledWith({
        reason: INBOX_RECONCILE_REASONS.SUBSCRIBED,
      });
      expect(telemetry.reconcileCompleted).toHaveBeenCalledWith(
        expect.objectContaining({
          reason: INBOX_RECONCILE_REASONS.SUBSCRIBED,
        })
      );
    });
  });

  describe('helpers', () => {
    it('normalizeReconcileReason accepts the §4 enum and defaults otherwise', () => {
      expect(normalizeReconcileReason('focus')).toBe('focus');
      expect(normalizeReconcileReason('periodic')).toBe('periodic');
      expect(normalizeReconcileReason('disconnected_recovery')).toBe(
        'disconnected_recovery'
      );
      expect(normalizeReconcileReason('subscribed')).toBe('subscribed');
      expect(normalizeReconcileReason('nope')).toBe('subscribed');
      expect(normalizeReconcileReason(undefined)).toBe('subscribed');
    });

    it('resolveReconcileErrorClass prefers HTTP status and never uses message', () => {
      expect(
        resolveReconcileErrorClass({
          message: 'phone +15550001111',
          response: { status: 404 },
          code: 'ERR_BAD_REQUEST',
          name: 'AxiosError',
        })
      ).toBe('http_404');
      expect(
        resolveReconcileErrorClass({
          message: 'network down',
          code: 'ERR_NETWORK',
          name: 'AxiosError',
        })
      ).toBe('ERR_NETWORK');
      expect(resolveReconcileErrorClass(new TypeError('boom'))).toBe(
        'TypeError'
      );
      expect(resolveReconcileErrorClass(null)).toBe('unknown');
    });

    it('hasSelectedThreadAffinity compares live selection when a getter exists', () => {
      expect(
        hasSelectedThreadAffinity('+15551110001', {
          getSelectedThreadKey: () => '+15551110001',
        })
      ).toBe(true);
      expect(
        hasSelectedThreadAffinity('+15551110001', {
          getSelectedThreadKey: () => '+15552220002',
        })
      ).toBe(false);
      expect(
        hasSelectedThreadAffinity('+15551110001', {
          getSelectedThreadKey: () => null,
        })
      ).toBe(false);
      // No live getter → allow (backward-compatible M2 callers).
      expect(hasSelectedThreadAffinity('+15551110001', {})).toBe(true);
    });
  });
});
