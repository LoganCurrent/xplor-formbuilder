import { getFanoutReceivedAt } from '@/utils/inbox-realtime/fanoutReceiveTime';
import {
  createInboxEventRouter,
  inboxEventRouter,
  InboxEventRouter,
  FANOUT_EVENT_TYPES,
  LIFECYCLE_FRAME_TYPES,
  RECONCILE_REASON_SUBSCRIBED,
  RouteOutcome,
} from '@/utils/inbox-realtime/inboxEventRouter';

/**
 * Fixture payloads follow the flat frame contract from plan §5.2 and
 * `xcs-inbox-api/docs/realtime-websocket-api.md`: a top-level `type`,
 * `event_id`, and `timestamp` alongside the event-specific fields.
 */
const TIMESTAMP = '2026-07-30T08:42:00Z';
const ACCOUNT_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

const fanoutFrame = (type, eventId, extra = {}) => ({
  type,
  event_id: eventId,
  account_id: ACCOUNT_ID,
  timestamp: TIMESTAMP,
  ...extra,
});

const FANOUT_FIXTURES = {
  'message.received': fanoutFrame('message.received', 'evt-message-received', {
    conversation_id: 'c-1',
    message_id: 'm-1',
  }),
  'message.created': fanoutFrame('message.created', 'evt-message-created', {
    conversation_id: 'c-1',
    message_id: 'm-2',
  }),
  'message.sent': fanoutFrame('message.sent', 'evt-message-sent', {
    conversation_id: 'c-1',
    message_id: 'm-2',
  }),
  'conversation.read_updated': fanoutFrame(
    'conversation.read_updated',
    'evt-read-updated',
    { conversation_id: 'c-1', read: true }
  ),
  'conversation.unread_count_updated': fanoutFrame(
    'conversation.unread_count_updated',
    'evt-unread-count',
    { conversation_id: 'c-1', unread_count: 3, unread_membership_delta: 1 }
  ),
  'conversation.subscription_updated': fanoutFrame(
    'conversation.subscription_updated',
    'evt-subscription',
    { conversation_id: 'c-1', status: 'closed', trigger: 'STOP' }
  ),
  'conversation.assigned': fanoutFrame(
    'conversation.assigned',
    'evt-assigned',
    { conversation_id: 'c-1', assignee_id: 'u-1' }
  ),
  'conversation.status_updated': fanoutFrame(
    'conversation.status_updated',
    'evt-conv-status',
    { conversation_id: 'c-1', status: 'open' }
  ),
  'message.status_updated': fanoutFrame(
    'message.status_updated',
    'evt-msg-status',
    { conversation_id: 'c-1', message_id: 'm-1', status: 'delivered' }
  ),
  'conversation.created': fanoutFrame('conversation.created', 'evt-created', {
    conversation_id: 'c-2',
  }),
  'conversation.deleted': fanoutFrame('conversation.deleted', 'evt-deleted', {
    conversation_id: 'c-2',
  }),
};

/** Minimal in-memory dedupe store matching the eventDedupeStore contract. */
const createFakeDedupeStore = () => {
  const seen = new Set();
  return {
    has: jest.fn((id) => seen.has(id)),
    add: jest.fn((id) => {
      if (id != null && id !== '') {
        seen.add(id);
      }
    }),
    seen,
  };
};

const makeTelemetry = () => ({
  dedupeSuppressed: jest.fn(),
  updateLatency: jest.fn(),
});

const buildRouter = (overrides = {}) => {
  const dedupeStore = overrides.dedupeStore ?? createFakeDedupeStore();
  const onFanout = overrides.onFanout ?? jest.fn();
  const onReconcileStart = overrides.onReconcileStart ?? jest.fn();
  const telemetry = overrides.telemetry ?? makeTelemetry();
  const now = overrides.now ?? (() => 1_700_000_000_000);
  const logger = overrides.logger ?? { warn: jest.fn() };
  const router = createInboxEventRouter({
    dedupeStore,
    onFanout,
    onReconcileStart,
    telemetry,
    now,
    logger,
    isDev: overrides.isDev ?? true,
  });
  return {
    router,
    dedupeStore,
    onFanout,
    onReconcileStart,
    telemetry,
    logger,
  };
};

describe('inboxEventRouter', () => {
  it('exposes the fanout event types including unread-count and subscription', () => {
    expect(FANOUT_EVENT_TYPES).toEqual([
      'message.received',
      'message.created',
      'message.sent',
      'conversation.read_updated',
      'conversation.unread_count_updated',
      'conversation.subscription_updated',
      'conversation.assigned',
      'conversation.status_updated',
      'message.status_updated',
      'conversation.created',
      'conversation.deleted',
    ]);
  });

  it('exports a shared singleton router instance', () => {
    expect(inboxEventRouter).toBeInstanceOf(InboxEventRouter);
    expect(typeof inboxEventRouter.route).toBe('function');
  });

  describe('fanout dispatch', () => {
    it.each(Object.keys(FANOUT_FIXTURES))(
      'dispatches new %s frames to the mapper callback',
      (type) => {
        const { router, onFanout, dedupeStore } = buildRouter();
        const frame = FANOUT_FIXTURES[type];

        const outcome = router.route(frame);

        expect(outcome).toBe(RouteOutcome.FANOUT_DISPATCHED);
        expect(onFanout).toHaveBeenCalledTimes(1);
        expect(onFanout).toHaveBeenCalledWith(frame);
        expect(dedupeStore.add).toHaveBeenCalledWith(frame.event_id);
      }
    );

    it('drops duplicate event ids without dispatching and emits dedupe telemetry', () => {
      const { router, onFanout, telemetry } = buildRouter();
      const frame = FANOUT_FIXTURES['message.received'];

      expect(router.route(frame)).toBe(RouteOutcome.FANOUT_DISPATCHED);
      expect(router.route(frame)).toBe(RouteOutcome.FANOUT_DROPPED_DUPLICATE);

      expect(onFanout).toHaveBeenCalledTimes(1);
      expect(telemetry.dedupeSuppressed).toHaveBeenCalledTimes(1);
      expect(telemetry.dedupeSuppressed).toHaveBeenCalledWith({
        account_id: ACCOUNT_ID,
        event_id: frame.event_id,
        event_type: 'message.received',
      });
      // Dedupe-suppressed events never reach the mapper → no update latency.
      expect(telemetry.updateLatency).not.toHaveBeenCalled();
    });

    it('stamps receive time on fanout frames for update-latency start', () => {
      const nowMs = 1_700_000_123_456;
      const { router, onFanout } = buildRouter({ now: () => nowMs });
      const frame = {
        type: 'message.received',
        event_id: 'evt-stamp',
        account_id: ACCOUNT_ID,
      };

      router.route(frame);

      expect(getFanoutReceivedAt(frame)).toBe(nowMs);
      expect(frame).not.toHaveProperty('_received_at_ms');
      expect(onFanout).toHaveBeenCalledWith(frame);
    });

    it('drops fanout frames missing an event_id and warns in dev', () => {
      const { router, onFanout, dedupeStore, logger } = buildRouter();

      const outcome = router.route({
        type: 'message.received',
        timestamp: TIMESTAMP,
      });

      expect(outcome).toBe(RouteOutcome.FANOUT_DROPPED_INVALID);
      expect(onFanout).not.toHaveBeenCalled();
      expect(dedupeStore.add).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledTimes(1);
    });

    it('does not throw when the fanout handler throws', () => {
      const onFanout = jest.fn(() => {
        throw new Error('boom');
      });
      const logger = { warn: jest.fn() };
      const { router } = buildRouter({ onFanout, logger });

      expect(() =>
        router.route(FANOUT_FIXTURES['message.received'])
      ).not.toThrow();
      expect(logger.warn).toHaveBeenCalled();
    });
  });

  describe('lifecycle routing', () => {
    it('emits a reconciliation start intent on subscribed + reconcile_required', () => {
      const { router, onReconcileStart } = buildRouter();
      const frame = { type: 'subscribed', reconcile_required: true };

      const outcome = router.route(frame);

      expect(outcome).toBe(RouteOutcome.RECONCILE_START);
      expect(onReconcileStart).toHaveBeenCalledTimes(1);
      expect(onReconcileStart).toHaveBeenCalledWith(frame, 1, {
        reason: RECONCILE_REASON_SUBSCRIBED,
      });
      expect(router.isReconciling).toBe(true);
      expect(router.reconcileGeneration).toBe(1);
    });

    it('passes reason: subscribed to reconcile on subscribed + reconcile_required', () => {
      const { router, onReconcileStart } = buildRouter();

      router.route({ type: 'subscribed', reconcile_required: true });

      expect(onReconcileStart).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'subscribed',
          reconcile_required: true,
        }),
        1,
        { reason: 'subscribed' }
      );
    });

    it('proceeds with immediate fanout on subscribed + reconcile_required false', () => {
      const { router, onReconcileStart } = buildRouter();

      const outcome = router.route({
        type: 'subscribed',
        reconcile_required: false,
      });

      expect(outcome).toBe(RouteOutcome.SUBSCRIBED_READY);
      expect(onReconcileStart).not.toHaveBeenCalled();
      expect(router.isReconciling).toBe(false);
    });

    it('treats subscribed without reconcile_required as ready', () => {
      const { router, onReconcileStart } = buildRouter();

      expect(router.route({ type: 'subscribed' })).toBe(
        RouteOutcome.SUBSCRIBED_READY
      );
      expect(onReconcileStart).not.toHaveBeenCalled();
    });

    it.each([
      LIFECYCLE_FRAME_TYPES.AUTH_EXPIRING,
      LIFECYCLE_FRAME_TYPES.PONG,
      LIFECYCLE_FRAME_TYPES.ERROR,
      LIFECYCLE_FRAME_TYPES.RECONNECT_REQUIRED,
    ])('passes through M1-owned %s frames with no action', (type) => {
      const { router, onFanout, onReconcileStart, logger } = buildRouter();

      const outcome = router.route({ type, timestamp: TIMESTAMP });

      expect(outcome).toBe(RouteOutcome.LIFECYCLE_PASSTHROUGH);
      expect(onFanout).not.toHaveBeenCalled();
      expect(onReconcileStart).not.toHaveBeenCalled();
      expect(logger.warn).not.toHaveBeenCalled();
    });
  });

  describe('reconcile queueing and flush', () => {
    it('buffers fanout events during reconciliation without dispatching', () => {
      const { router, onFanout } = buildRouter();

      router.route({ type: 'subscribed', reconcile_required: true });

      expect(router.route(FANOUT_FIXTURES['message.received'])).toBe(
        RouteOutcome.FANOUT_QUEUED
      );
      expect(router.route(FANOUT_FIXTURES['conversation.assigned'])).toBe(
        RouteOutcome.FANOUT_QUEUED
      );

      expect(onFanout).not.toHaveBeenCalled();
      expect(router.queueLength).toBe(2);
    });

    it('flushes queued events once after the completion signal in arrival order', () => {
      const { router, onFanout } = buildRouter();

      router.route({ type: 'subscribed', reconcile_required: true });
      router.route(FANOUT_FIXTURES['message.received']);
      router.route(FANOUT_FIXTURES['conversation.assigned']);

      router.completeReconciliation(router.reconcileGeneration);

      expect(router.isReconciling).toBe(false);
      expect(router.queueLength).toBe(0);
      expect(onFanout.mock.calls.map(([f]) => f.type)).toEqual([
        'message.received',
        'conversation.assigned',
      ]);
    });

    it('applies dedupe when flushing the queue', () => {
      const { router, onFanout } = buildRouter();

      router.route({ type: 'subscribed', reconcile_required: true });
      router.route(FANOUT_FIXTURES['message.received']);
      // Same event_id arriving again while reconciling is still queued...
      router.route(FANOUT_FIXTURES['message.received']);

      router.completeReconciliation(router.reconcileGeneration);

      // ...but dedupe collapses it to a single dispatch on flush.
      expect(onFanout).toHaveBeenCalledTimes(1);
    });

    it('drops queued events already covered by the reconciliation snapshot', () => {
      const dedupeStore = createFakeDedupeStore();
      const { router, onFanout } = buildRouter({ dedupeStore });

      router.route({ type: 'subscribed', reconcile_required: true });
      router.route(FANOUT_FIXTURES['message.received']);

      // Reconciliation snapshot marks this event_id as already applied.
      dedupeStore.add('evt-message-received');

      router.completeReconciliation(router.reconcileGeneration);

      expect(onFanout).not.toHaveBeenCalled();
    });

    it('resumes immediate dispatch after reconciliation completes', () => {
      const { router, onFanout } = buildRouter();

      router.route({ type: 'subscribed', reconcile_required: true });
      router.completeReconciliation(router.reconcileGeneration);

      expect(router.route(FANOUT_FIXTURES['conversation.created'])).toBe(
        RouteOutcome.FANOUT_DISPATCHED
      );
      expect(onFanout).toHaveBeenCalledTimes(1);
    });

    it('completeReconciliation is a no-op when nothing is queued', () => {
      const { router, onFanout } = buildRouter();

      expect(() =>
        router.completeReconciliation(router.reconcileGeneration)
      ).not.toThrow();
      expect(onFanout).not.toHaveBeenCalled();
      expect(router.isReconciling).toBe(false);
    });
  });

  describe('unknown and invalid frames', () => {
    it('warns in dev on unknown types and does not dispatch', () => {
      const { router, onFanout, logger, dedupeStore } = buildRouter();

      const outcome = router.route({ type: 'totally.unknown', event_id: 'x' });

      expect(outcome).toBe(RouteOutcome.UNKNOWN_TYPE);
      expect(onFanout).not.toHaveBeenCalled();
      expect(dedupeStore.add).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledTimes(1);
    });

    it('does not warn on unknown types outside development', () => {
      const logger = { warn: jest.fn() };
      const { router } = buildRouter({ logger, isDev: false });

      router.route({ type: 'totally.unknown' });

      expect(logger.warn).not.toHaveBeenCalled();
    });

    it.each([null, undefined, 'string', 42])(
      'returns INVALID_FRAME for non-object frame %p',
      (frame) => {
        const { router, onFanout } = buildRouter();

        expect(router.route(frame)).toBe(RouteOutcome.INVALID_FRAME);
        expect(onFanout).not.toHaveBeenCalled();
      }
    );
  });

  describe('handler (re)wiring and reset', () => {
    it('supports late-binding the fanout and reconcile handlers', () => {
      const { router } = buildRouter({
        onFanout: null,
        onReconcileStart: null,
      });
      const onFanout = jest.fn();
      const onReconcileStart = jest.fn();

      router.setFanoutHandler(onFanout);
      router.setReconcileStartHandler(onReconcileStart);

      router.route({ type: 'subscribed', reconcile_required: true });
      router.completeReconciliation(router.reconcileGeneration);
      router.route(FANOUT_FIXTURES['message.received']);

      expect(onReconcileStart).toHaveBeenCalledTimes(1);
      expect(onFanout).toHaveBeenCalledTimes(1);
    });

    it('reset clears the reconcile flag and buffered queue', () => {
      const { router, onFanout } = buildRouter();

      router.route({ type: 'subscribed', reconcile_required: true });
      const generationBeforeReset = router.reconcileGeneration;
      router.route(FANOUT_FIXTURES['message.received']);

      router.reset();

      expect(router.isReconciling).toBe(false);
      expect(router.queueLength).toBe(0);
      expect(onFanout).not.toHaveBeenCalled();

      // A completion for the cleared reconcile must not resurrect buffering state.
      router.completeReconciliation(generationBeforeReset);
      expect(onFanout).not.toHaveBeenCalled();
    });
  });
});
