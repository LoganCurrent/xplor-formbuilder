import { eventDedupeStore as defaultDedupeStore } from '@/utils/inbox-realtime/eventDedupeStore';
import { stampFanoutReceivedAt } from '@/utils/inbox-realtime/fanoutReceiveTime';
import { inboxRealtimeTelemetry as defaultTelemetry } from '@/utils/inbox-realtime/inboxRealtimeTelemetry';

/**
 * Lifecycle frame `type` values. These are M1-owned (connection state machine
 * in {@link InboxRealtimeClient}); the router only reacts to `subscribed` to
 * drive reconciliation and otherwise treats them as passthrough/no-op.
 *
 * @readonly
 * @enum {string}
 */
export const LIFECYCLE_FRAME_TYPES = Object.freeze({
  SUBSCRIBED: 'subscribed',
  AUTH_EXPIRING: 'auth_expiring',
  PONG: 'pong',
  ERROR: 'error',
  RECONNECT_REQUIRED: 'reconnect_required',
});

/**
 * Reconcile reason passed to {@link InboxEventRouter#setReconcileStartHandler}
 * when `subscribed` + `reconcile_required: true` (plan §4 / §5.2).
 *
 * @type {'subscribed'}
 */
export const RECONCILE_REASON_SUBSCRIBED = 'subscribed';

/**
 * Fanout event `type` values delivered over the realtime inbox WebSocket.
 * Each carries a top-level `event_id` used for dedupe. Includes outbound
 * `message.created` / `message.sent` (T3) and inbox state events
 * (`conversation.unread_count_updated`, `conversation.subscription_updated`).
 *
 * @readonly
 * @type {ReadonlyArray<string>}
 */
export const FANOUT_EVENT_TYPES = Object.freeze([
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

const FANOUT_EVENT_TYPE_SET = new Set(FANOUT_EVENT_TYPES);

/**
 * Classification result returned by {@link InboxEventRouter#route}. Exposed so
 * callers (and tests) can assert routing decisions without inspecting mocks.
 *
 * @readonly
 * @enum {string}
 */
export const RouteOutcome = Object.freeze({
  /** Frame was not a usable object. */
  INVALID_FRAME: 'invalid-frame',
  /** `subscribed` + `reconcile_required: true`; reconciliation intent emitted. */
  RECONCILE_START: 'reconcile-start',
  /** `subscribed` without reconcile; fanout path proceeds immediately. */
  SUBSCRIBED_READY: 'subscribed-ready',
  /** `auth_expiring` / `pong` / `error`; M1-owned, no router action. */
  LIFECYCLE_PASSTHROUGH: 'lifecycle-passthrough',
  /** New fanout event dispatched to the mapper callback. */
  FANOUT_DISPATCHED: 'fanout-dispatched',
  /** Fanout event dropped because its `event_id` was already seen. */
  FANOUT_DROPPED_DUPLICATE: 'fanout-dropped-duplicate',
  /** Fanout event dropped because it was missing a usable `event_id`. */
  FANOUT_DROPPED_INVALID: 'fanout-dropped-invalid',
  /** Fanout event buffered while reconciliation is in progress. */
  FANOUT_QUEUED: 'fanout-queued',
  /** Unrecognized `type`; dev-only warning, no state mutation. */
  UNKNOWN_TYPE: 'unknown-type',
});

/**
 * Router that classifies inbound realtime inbox WebSocket frames and drives the
 * M2 event pipeline (plan §4). It is deliberately free of Vue and API
 * dependencies: it never mutates view state directly and only invokes the
 * injected callbacks.
 *
 * Behavior:
 *   - Lifecycle frames: `subscribed` + `reconcile_required: true` emits a
 *     reconciliation start intent (with a generation token) and begins buffering
 *     fanout events; a later `subscribed` without reconcile does **not** cancel
 *     an in-flight reconcile or drop the buffer (e.g. make-before-break refresh).
 *     A later `subscribed` + `reconcile_required: true` starts a new generation
 *     so only that generation's {@link InboxEventRouter#completeReconciliation}
 *     ends buffering. `auth_expiring` / `pong` / `error` are passthrough/no-op.
 *   - Fanout frames: validated for a top-level `event_id`, deduped via the
 *     injected {@link eventDedupeStore}, then dispatched to the mapper
 *     callback. Duplicates are dropped (with dedupe-suppression telemetry).
 *   - While reconciliation is in progress, fanout frames are queued and flushed
 *     (in arrival order, dedupe still applied) once
 *     {@link InboxEventRouter#completeReconciliation} is called for the active
 *     generation (plan §8).
 *   - Unknown types are logged in development only and never mutate state.
 */
export class InboxEventRouter {
  /**
   * @param {{
   *   dedupeStore?: { has: (eventId: string) => boolean, add: (eventId: string) => void },
   *   onFanout?: (frame: object) => void,
   *   onReconcileStart?: (frame: object, generation: number, meta?: { reason: string }) => void,
   *   telemetry?: { dedupeSuppressed?: Function },
   *   now?: () => number,
   *   logger?: { warn: Function },
   *   isDev?: boolean,
   * }} [deps]
   */
  constructor(deps = {}) {
    this._dedupeStore = deps.dedupeStore ?? defaultDedupeStore;
    this._onFanout = typeof deps.onFanout === 'function' ? deps.onFanout : null;
    this._onReconcileStart =
      typeof deps.onReconcileStart === 'function'
        ? deps.onReconcileStart
        : null;
    this._telemetry = deps.telemetry ?? defaultTelemetry;
    this._now = deps.now ?? (() => Date.now());
    this._logger = deps.logger ?? console;
    this._isDev = deps.isDev ?? process.env.NODE_ENV !== 'production';

    /** Whether reconciliation is currently in progress (queues fanout events). */
    this._isReconciling = false;
    /**
     * Monotonic generation for in-flight reconciles. `completeReconciliation`
     * only ends buffering when called with the current generation, so a stale
     * completion from a superseded reconcile cannot flush early.
     */
    this._reconcileGeneration = 0;
    /** @type {object[]} FIFO buffer of fanout frames captured during reconcile. */
    this._queue = [];
  }

  /** @returns {boolean} whether fanout events are currently being buffered */
  get isReconciling() {
    return this._isReconciling;
  }

  /**
   * Generation of the active (or most recent) reconcile start. Pass this value
   * to {@link InboxEventRouter#completeReconciliation}.
   *
   * @returns {number}
   */
  get reconcileGeneration() {
    return this._reconcileGeneration;
  }

  /** @returns {number} number of fanout frames buffered during reconciliation */
  get queueLength() {
    return this._queue.length;
  }

  /**
   * Register (or clear) the mapper callback invoked with each new fanout frame.
   * Passing a non-function clears it.
   *
   * @param {((frame: object) => void) | null} callback
   */
  setFanoutHandler(callback) {
    this._onFanout = typeof callback === 'function' ? callback : null;
  }

  /**
   * Register (or clear) the callback invoked when a reconciliation start intent
   * is emitted. The second argument is the generation token that must be passed
   * to {@link InboxEventRouter#completeReconciliation}. The third argument is
   * `{ reason: 'subscribed' }` for subscribe-driven reconcile (plan §5.2).
   * Passing a non-function clears it.
   *
   * @param {((frame: object, generation: number, meta?: { reason: string }) => void) | null} callback
   */
  setReconcileStartHandler(callback) {
    this._onReconcileStart = typeof callback === 'function' ? callback : null;
  }

  /**
   * Replace the telemetry facade used for dedupe-suppression breadcrumbs.
   * Passing a non-object restores the module default (flag-gated no-op).
   *
   * @param {{ dedupeSuppressed?: Function } | null | undefined} next
   */
  setTelemetry(next) {
    this._telemetry =
      next && typeof next === 'object' ? next : defaultTelemetry;
  }

  /**
   * Classify and route a single parsed inbound frame.
   *
   * @param {object} frame
   * @returns {string} one of {@link RouteOutcome}
   */
  route(frame) {
    if (!frame || typeof frame !== 'object') {
      return RouteOutcome.INVALID_FRAME;
    }

    const type = frame.type;

    if (type === LIFECYCLE_FRAME_TYPES.SUBSCRIBED) {
      return this._handleSubscribed(frame);
    }

    if (
      type === LIFECYCLE_FRAME_TYPES.AUTH_EXPIRING ||
      type === LIFECYCLE_FRAME_TYPES.PONG ||
      type === LIFECYCLE_FRAME_TYPES.ERROR ||
      type === LIFECYCLE_FRAME_TYPES.RECONNECT_REQUIRED
    ) {
      // M1-owned lifecycle frames: the router takes no action.
      return RouteOutcome.LIFECYCLE_PASSTHROUGH;
    }

    if (FANOUT_EVENT_TYPE_SET.has(type)) {
      return this._handleFanout(frame);
    }

    this._warnDev('[inboxEventRouter] Ignoring frame with unknown type.', type);
    return RouteOutcome.UNKNOWN_TYPE;
  }

  /**
   * Signal that REST reconciliation has completed: stop buffering and flush the
   * queued fanout frames in arrival order. Dedupe is still applied on flush, so
   * events already covered by the reconciliation snapshot are dropped.
   *
   * @param {number} generation Generation from the matching reconcile-start
   *   (`onReconcileStart` second argument / {@link InboxEventRouter#reconcileGeneration}
   *   at start time). Required — omitting it is a no-op so a superseded async
   *   completion cannot accidentally end a newer in-flight reconcile.
   */
  completeReconciliation(generation) {
    if (
      typeof generation !== 'number' ||
      generation !== this._reconcileGeneration
    ) {
      return;
    }

    this._isReconciling = false;

    if (this._queue.length === 0) {
      return;
    }

    const buffered = this._queue;
    this._queue = [];

    for (const frame of buffered) {
      this._dispatchFanout(frame);
    }
  }

  /**
   * Reset router state (clears the reconcile flag and any buffered frames).
   * Does not touch the dedupe store. Useful on teardown/restart.
   */
  reset() {
    // Bump the generation so any in-flight completeReconciliation for the
    // cleared reconcile becomes a no-op.
    this._reconcileGeneration += 1;
    this._isReconciling = false;
    this._queue = [];
  }

  _handleSubscribed(frame) {
    if (frame.reconcile_required === true) {
      this._reconcileGeneration += 1;
      this._isReconciling = true;
      // Keep any already-buffered frames across superseding reconciles; the
      // newer snapshot + dedupe on flush will collapse overlaps.
      this._invokeReconcileStart(frame, this._reconcileGeneration, {
        reason: RECONCILE_REASON_SUBSCRIBED,
      });
      return RouteOutcome.RECONCILE_START;
    }

    // Do not cancel an in-flight reconcile when a later subscribed frame omits
    // (or clears) reconcile_required — e.g. auth refresh make-before-break.
    // Clearing `_isReconciling` here would strand the buffer or allow an
    // out-of-order flush when the original completeReconciliation still runs.
    return RouteOutcome.SUBSCRIBED_READY;
  }

  _handleFanout(frame) {
    const eventId = frame.event_id;

    if (eventId == null || eventId === '') {
      this._warnDev(
        '[inboxEventRouter] Dropping fanout frame missing event_id.',
        frame.type
      );
      return RouteOutcome.FANOUT_DROPPED_INVALID;
    }

    // Stamp receive time once (before queue/dedupe) so update latency can
    // include reconcile buffering when `timestamp` / `occurred_at` are absent.
    stampFanoutReceivedAt(frame, this._now());

    if (this._isReconciling) {
      this._queue.push(frame);
      return RouteOutcome.FANOUT_QUEUED;
    }

    return this._dispatchFanout(frame);
  }

  _dispatchFanout(frame) {
    const eventId = frame.event_id;

    if (this._dedupeStore.has(eventId)) {
      this._telemetry.dedupeSuppressed?.({
        account_id: frame.account_id,
        event_id: eventId,
        event_type: frame.type,
      });
      return RouteOutcome.FANOUT_DROPPED_DUPLICATE;
    }

    this._dedupeStore.add(eventId);
    this._invokeFanout(frame);
    return RouteOutcome.FANOUT_DISPATCHED;
  }

  _invokeFanout(frame) {
    if (!this._onFanout) {
      return;
    }
    try {
      this._onFanout(frame);
    } catch (error) {
      this._logger.warn('[inboxEventRouter] fanout handler threw.', error);
    }
  }

  _invokeReconcileStart(frame, generation, meta) {
    if (!this._onReconcileStart) {
      return;
    }
    try {
      this._onReconcileStart(frame, generation, meta);
    } catch (error) {
      this._logger.warn(
        '[inboxEventRouter] reconcile-start handler threw.',
        error
      );
    }
  }

  _warnDev(message, detail) {
    if (!this._isDev) {
      return;
    }
    this._logger.warn(message, detail);
  }
}

/**
 * Create an inbox event router. Collaborators are injectable so the router can
 * be unit tested without Vue, the API layer, or a live WebSocket.
 *
 * @param {ConstructorParameters<typeof InboxEventRouter>[0]} [deps]
 * @returns {InboxEventRouter}
 */
export function createInboxEventRouter(deps = {}) {
  return new InboxEventRouter(deps);
}

/** Process-wide singleton wired to the shared {@link eventDedupeStore}. */
export const inboxEventRouter = new InboxEventRouter();

export default inboxEventRouter;
