import { generateCognitoIdToken } from '@/api/auth.api';
import { buildConnectUrl } from '@/utils/inbox-realtime/buildConnectUrl';
import {
  PONG_DEADLINE_MS,
  REALTIME_DISCONNECT_GRACE_MS,
} from '@/utils/inbox-realtime/inboxRealtimeConstants';
import { inboxRealtimeTelemetry as defaultTelemetry } from '@/utils/inbox-realtime/inboxRealtimeTelemetry';

/**
 * Connection state machine states.
 *
 * @readonly
 * @enum {string}
 */
export const InboxRealtimeState = Object.freeze({
  IDLE: 'idle',
  CONNECTING: 'connecting',
  SUBSCRIBED: 'subscribed',
  REFRESHING: 'refreshing',
  BACKOFF: 'backoff',
});

/** Application-level keepalive interval (mitigates API Gateway idle timeout). */
export const PING_INTERVAL_MS = 30000;

/** Re-export for callers that already import keepalive timing from this module. */
export { PONG_DEADLINE_MS };

/** First reconnect backoff delay (doubles each attempt up to the max). */
export const RECONNECT_BASE_DELAY_MS = 1000;

/** Ceiling for the exponential reconnect backoff. */
export const RECONNECT_MAX_DELAY_MS = 30000;

const SUBSCRIBE_ACTION = 'subscribe';
const PING_ACTION = 'ping';

/** Native WebSocket `readyState` for an open connection. */
const WEBSOCKET_OPEN = 1;

/**
 * `error` frame code that indicates the server rejected the subscription.
 * This enters the exponential backoff reconnect path.
 */
const SUBSCRIPTION_DENIED = 'SUBSCRIPTION_DENIED';

/** Frame type signalling the server-side token is about to expire. */
const AUTH_EXPIRING = 'auth_expiring';

/**
 * Frame type asking the client to reconnect (Phase 13 / F6 API half).
 * Unknown until the API milestone ships; handled when present.
 */
const RECONNECT_REQUIRED = 'reconnect_required';

function defaultWebSocketFactory(url) {
  return new WebSocket(url);
}

function defaultGetBaseUrl() {
  return process.env.VUE_APP_INBOX_WEBSOCKET_BASE_URL;
}

function defaultNow() {
  return Date.now();
}

/**
 * Singleton WebSocket client for the realtime inbox.
 *
 * Milestone 1 scope: connect -> subscribe -> `subscribed`, 30s ping/pong
 * keepalive, exponential-backoff reconnect (1s -> 30s + jitter), and
 * `auth_expiring` make-before-break token refresh. A pong-deadline health
 * check ({@link PONG_DEADLINE_MS}) forces reconnect when the socket is
 * half-open / silent. M1-owned frame types (`subscribed`, `pong`,
 * `auth_expiring`, `error`, `reconnect_required`) keep their lifecycle
 * handling; the M2 fanout event types (`message.received`,
 * `message.created`, `message.sent`, `conversation.read_updated`,
 * `conversation.unread_count_updated`, `conversation.subscription_updated`,
 * `conversation.assigned`, `conversation.status_updated`,
 * `message.status_updated`, `conversation.created`, `conversation.deleted`)
 * and unknown types perform no lifecycle handling here.
 *
 * Beyond that lifecycle handling, every parsed inbound frame is fanned out to
 * listeners registered via {@link InboxRealtimeClient#onMessage} (removed with
 * {@link InboxRealtimeClient#offMessage}). Event routing and inbox state
 * mutation are intentionally deferred to later milestones; this client only
 * delivers frames. Registering no listeners preserves the exact M1 behavior.
 *
 * Connection status consumers may register via
 * {@link InboxRealtimeClient#onStateChange} / {@link InboxRealtimeClient#offStateChange}.
 * Listeners receive `{ state, degraded, disconnectedAt }` on every state
 * transition. Unexpected disconnect paths (`backoff` / reconnect `connecting`)
 * record `disconnectedAt` and, after {@link REALTIME_DISCONNECT_GRACE_MS},
 * notify again with `degraded: true` (plan §4 / §8 flicker mitigation).
 * Make-before-break `refreshing` keeps the prior socket live, so it does not
 * start disconnect grace. Returning to `subscribed` (or intentional `idle`)
 * clears degraded and `disconnectedAt`.
 *
 * Auth refresh is intentionally reactive-only: there is no proactive
 * client-side JWT expiry timer. The client refreshes solely in response to the
 * server's `auth_expiring` frame (per plan §3 and the PRD Decision Log).
 */
export class InboxRealtimeClient {
  /**
   * @param {{
   *   webSocketFactory?: (url: string) => WebSocket,
   *   generateIdToken?: () => Promise<string>,
   *   getBaseUrl?: () => (string | undefined),
   *   clock?: {
   *     setInterval: Function,
   *     clearInterval: Function,
   *     setTimeout: Function,
   *     clearTimeout: Function,
   *   },
   *   now?: () => number,
   *   random?: () => number,
   *   logger?: { info: Function, warn: Function, error: Function },
   *   onSubscribed?: (frame: object) => void,
   *   telemetry?: {
   *     connectAttempt?: Function,
   *     connectSuccess?: Function,
   *     connectFailure?: Function,
   *     subscribeSuccess?: Function,
   *     disconnect?: Function,
   *     reconnectAttempt?: Function,
   *     authExpiringHandled?: Function,
   *   },
   * }} [deps]
   */
  constructor(deps = {}) {
    this._webSocketFactory = deps.webSocketFactory ?? defaultWebSocketFactory;
    this._generateIdToken = deps.generateIdToken ?? generateCognitoIdToken;
    this._getBaseUrl = deps.getBaseUrl ?? defaultGetBaseUrl;
    this._clock = deps.clock ?? {
      setInterval: (...args) => setInterval(...args),
      clearInterval: (...args) => clearInterval(...args),
      setTimeout: (...args) => setTimeout(...args),
      clearTimeout: (...args) => clearTimeout(...args),
    };
    this._now = deps.now ?? defaultNow;
    this._random = deps.random ?? Math.random;
    this._logger = deps.logger ?? console;
    this._telemetry = deps.telemetry ?? defaultTelemetry;
    /**
     * Optional listener invoked with the frame each time a `subscribed` frame
     * is accepted on the active socket. Consumers (T5 `useInboxRealtime`) use
     * this for dev-only structured logging; defaults to no listener.
     */
    this._onSubscribed =
      typeof deps.onSubscribed === 'function' ? deps.onSubscribed : null;

    /**
     * Multicast listeners invoked with every parsed inbound frame after M1
     * lifecycle handling. Event routing / state mutation is intentionally NOT
     * done here (deferred to later milestones); this is a fanout hook only.
     */
    this._messageListeners = new Set();

    /**
     * Multicast listeners invoked on every connection state transition (and
     * when the disconnect-grace timer flips `degraded` to true).
     */
    this._stateChangeListeners = new Set();

    this._state = InboxRealtimeState.IDLE;
    /** Whether the client should keep (re)connecting; the composable owns this in T5. */
    this._enabled = false;
    /** Active socket (subscribed or connecting). */
    this._ws = null;
    /** Second socket opened during a make-before-break auth refresh. */
    this._refreshWs = null;
    this._pingTimer = null;
    this._backoffTimer = null;
    /** Timer that flips `degraded` after {@link REALTIME_DISCONNECT_GRACE_MS}. */
    this._degradedTimer = null;
    /** Number of consecutive reconnect attempts; drives the backoff delay. */
    this._backoffAttempt = 0;
    /** Monotonic guard so an in-flight connect aborts if `stop()`/reconnect runs. */
    this._connectSeq = 0;

    /** Single in-flight refresh promise; serializes make-before-break refresh. */
    this._refreshInFlight = null;
    this._resolveRefresh = null;

    this._reconcileAcknowledged = false;
    this._lastPongTimestamp = null;
    /**
     * Local epoch-ms of the last accepted `pong` (or when the ping timer
     * started after subscribe). Used by the pong-deadline health check.
     *
     * @type {number|null}
     */
    this._lastPongAtMs = null;

    /**
     * Epoch-ms when the client last left a live session (`subscribed` or
     * `refreshing`), or `null` while live / never subscribed / stopped.
     *
     * @type {number|null}
     */
    this._disconnectedAt = null;
    /** True after disconnect grace elapses while still not subscribed. */
    this._degraded = false;

    this._accountUuid = null;
    this._isSuperUser = false;
  }

  /** @returns {string} current state machine state */
  get state() {
    return this._state;
  }

  /** @returns {boolean} */
  get isSubscribed() {
    return this._state === InboxRealtimeState.SUBSCRIBED;
  }

  /**
   * Whether the most recent `subscribed` frame requested reconciliation.
   * In M1 this is recorded only; REST reconciliation lands in M2.
   *
   * @returns {boolean}
   */
  get reconcileAcknowledged() {
    return this._reconcileAcknowledged;
  }

  /** @returns {string | null} timestamp from the most recent `pong` frame */
  get lastPongTimestamp() {
    return this._lastPongTimestamp;
  }

  /**
   * Epoch-ms when the client last left a live session, or `null` while healthy /
   * idle after an intentional stop.
   *
   * @returns {number|null}
   */
  get disconnectedAt() {
    return this._disconnectedAt;
  }

  /**
   * Whether the disconnect-grace window has elapsed while still not subscribed.
   *
   * @returns {boolean}
   */
  get isDegraded() {
    return this._degraded;
  }

  /**
   * Register (or clear) a listener invoked with the `subscribed` frame each
   * time the active socket subscribes. Passing a non-function clears it.
   *
   * @param {((frame: object) => void) | null} listener
   */
  setSubscribedListener(listener) {
    this._onSubscribed = typeof listener === 'function' ? listener : null;
  }

  /**
   * Register a listener invoked with every parsed inbound frame after M1
   * lifecycle handling. Multiple listeners are supported (multicast) and each
   * frame — fanout events as well as lifecycle frames (`subscribed`, etc.) — is
   * delivered to all registered listeners.
   *
   * Listeners are additive: registering none preserves the exact M1 behavior.
   * A listener throwing does not affect other listeners or the client.
   *
   * @param {(frame: object) => void} listener
   */
  onMessage(listener) {
    if (typeof listener !== 'function') {
      return;
    }
    this._messageListeners.add(listener);
  }

  /**
   * Remove a previously registered message listener by reference. Passing a
   * listener that was never registered is a no-op.
   *
   * @param {(frame: object) => void} listener
   */
  offMessage(listener) {
    this._messageListeners.delete(listener);
  }

  /**
   * Register a listener invoked on every connection state transition, and again
   * when the disconnect-grace timer flips `degraded` to `true`. Multiple
   * listeners are supported (multicast). Payload shape:
   * `{ state, degraded, disconnectedAt }`.
   *
   * A listener throwing does not affect other listeners or the client.
   *
   * @param {(snapshot: {
   *   state: string,
   *   degraded: boolean,
   *   disconnectedAt: number|null,
   * }) => void} listener
   */
  onStateChange(listener) {
    if (typeof listener !== 'function') {
      return;
    }
    this._stateChangeListeners.add(listener);
  }

  /**
   * Remove a previously registered state-change listener by reference. Passing
   * a listener that was never registered is a no-op.
   *
   * @param {(snapshot: {
   *   state: string,
   *   degraded: boolean,
   *   disconnectedAt: number|null,
   * }) => void} listener
   */
  offStateChange(listener) {
    this._stateChangeListeners.delete(listener);
  }

  /**
   * Begin the connect -> subscribe flow.
   *
   * Fails closed (stays `idle`) when the WebSocket base URL is not configured.
   *
   * @param {string} accountUuid
   * @param {boolean} [isSuperUser=false]
   * @returns {Promise<void>}
   */
  async start(accountUuid, isSuperUser = false) {
    if (this._state !== InboxRealtimeState.IDLE) {
      return;
    }

    const baseUrl = this._getBaseUrl();
    if (!baseUrl) {
      this._logger.error(
        '[InboxRealtimeClient] VUE_APP_INBOX_WEBSOCKET_BASE_URL is not configured; refusing to connect.'
      );
      return;
    }

    this._accountUuid = accountUuid;
    this._isSuperUser = isSuperUser === true;
    this._reconcileAcknowledged = false;
    this._lastPongTimestamp = null;
    this._lastPongAtMs = null;
    this._backoffAttempt = 0;
    this._enabled = true;

    await this._openConnection(false);
  }

  /**
   * Tear down all sockets and timers and return to `idle`.
   *
   * Clears the ping, backoff, and disconnect-grace timers, cancels any pending
   * reconnect, closes the active and refresh sockets, resolves any in-flight
   * refresh, clears degraded/`disconnectedAt`, and resets state to `idle`.
   */
  stop() {
    this._enabled = false;
    this._connectSeq += 1;
    this._clearPingTimer();
    this._clearBackoffTimer();
    this._clearDegradedTimer();
    this._abortRefresh();
    const active = this._ws;
    this._ws = null;
    this._teardownSocket(active);
    this._lastPongTimestamp = null;
    this._lastPongAtMs = null;
    this._backoffAttempt = 0;
    this._setState(InboxRealtimeState.IDLE);
  }

  /**
   * Open a socket, attach handlers, and (via `onopen`) subscribe.
   *
   * On the initial attempt (`isReconnect === false`) a failure fails closed to
   * `idle`. On a reconnect attempt a failure schedules another backoff attempt.
   *
   * @param {boolean} isReconnect
   * @returns {Promise<void>}
   */
  async _openConnection(isReconnect) {
    this._setState(InboxRealtimeState.CONNECTING);
    const seq = ++this._connectSeq;

    const telemetryData = this._telemetryBase({
      attempt: isReconnect ? this._backoffAttempt : 0,
    });
    if (isReconnect) {
      this._telemetry.reconnectAttempt?.(telemetryData);
    } else {
      this._telemetry.connectAttempt?.(telemetryData);
    }

    let idToken;
    try {
      idToken = await this._generateIdToken();
    } catch (error) {
      this._logger.error(
        '[InboxRealtimeClient] Failed to generate Cognito id token.',
        error
      );
      this._onConnectFailure(seq, isReconnect, 'token_error');
      return;
    }

    // A stop()/reconnect may have superseded this attempt while awaiting the token.
    if (seq !== this._connectSeq || !this._enabled) {
      return;
    }

    let ws;
    try {
      const url = buildConnectUrl({
        baseUrl: this._getBaseUrl(),
        idToken,
        accountUuid: this._accountUuid,
        isSuperUser: this._isSuperUser,
      });
      ws = this._webSocketFactory(url);
    } catch (error) {
      this._logger.error(
        '[InboxRealtimeClient] Failed to open WebSocket.',
        error
      );
      this._onConnectFailure(seq, isReconnect, 'socket_open_error');
      return;
    }

    this._ws = ws;
    this._attachSocketHandlers(ws);
  }

  _onConnectFailure(seq, isReconnect, reason) {
    if (seq !== this._connectSeq) {
      return;
    }
    this._telemetry.connectFailure?.(
      this._telemetryBase({
        reason,
        attempt: isReconnect ? this._backoffAttempt : 0,
      })
    );
    if (isReconnect) {
      this._scheduleReconnect();
    } else {
      this._enabled = false;
      this._setState(InboxRealtimeState.IDLE);
    }
  }

  _attachSocketHandlers(ws) {
    ws.onopen = () => this._handleOpen(ws);
    ws.onmessage = (event) => this._handleMessage(ws, event);
    ws.onerror = (event) => this._handleSocketError(ws, event);
    ws.onclose = (event) => this._handleClose(ws, event);
  }

  _handleOpen(ws) {
    if (ws !== this._ws && ws !== this._refreshWs) {
      return;
    }
    if (ws === this._ws) {
      this._telemetry.connectSuccess?.(this._telemetryBase());
    }
    // xcs-inbox-api subscribe requires account_id in the frame body (same UUID
    // used at $connect); omitting it returns SUBSCRIPTION_DENIED.
    this._sendTo(ws, {
      action: SUBSCRIBE_ACTION,
      account_id: this._accountUuid,
    });
  }

  _handleMessage(ws, event) {
    let frame;
    try {
      frame = JSON.parse(event?.data);
    } catch (error) {
      this._logger.warn(
        '[InboxRealtimeClient] Ignoring non-JSON frame.',
        error
      );
      return;
    }

    if (!frame || typeof frame !== 'object') {
      return;
    }

    switch (frame.type) {
      case 'subscribed':
        this._handleSubscribed(ws, frame);
        break;
      case 'pong':
        this._handlePong(ws, frame);
        break;
      case AUTH_EXPIRING:
        this._handleAuthExpiring(ws);
        break;
      case RECONNECT_REQUIRED:
        this._handleReconnectRequired(ws);
        break;
      case 'error':
        this._handleErrorFrame(ws, frame);
        break;
      default:
        // Unknown types and all M2 fanout events are intentionally ignored in M1.
        break;
    }

    this._notifyMessageListeners(frame);
  }

  /**
   * Fan the parsed frame out to every registered message listener, swallowing
   * individual listener errors so one bad listener cannot disrupt the others or
   * the client. Iterates a snapshot so a listener may safely (un)register
   * during delivery.
   */
  _notifyMessageListeners(frame) {
    if (this._messageListeners.size === 0) {
      return;
    }
    for (const listener of [...this._messageListeners]) {
      try {
        listener(frame);
      } catch (error) {
        this._logger.warn(
          '[InboxRealtimeClient] message listener threw.',
          error
        );
      }
    }
  }

  _handleSubscribed(ws, frame) {
    if (ws === this._refreshWs) {
      this._completeRefresh(frame);
      return;
    }

    if (ws !== this._ws) {
      return;
    }

    this._setState(InboxRealtimeState.SUBSCRIBED);
    this._backoffAttempt = 0;
    this._telemetry.subscribeSuccess?.(this._telemetryBase());

    if (frame.reconcile_required === true) {
      this._reconcileAcknowledged = true;
      // M1: acknowledge only. REST reconciliation is implemented in M2.
      this._logger.info(
        '[InboxRealtimeClient] Subscribed with reconcile_required=true; acknowledged (reconciliation deferred to M2).'
      );
    } else {
      this._logger.info('[InboxRealtimeClient] Subscribed.');
    }

    this._startPingTimer();
    this._notifySubscribed(frame);
  }

  _handlePong(ws, frame) {
    if (ws !== this._ws) {
      return;
    }
    this._lastPongTimestamp = frame.timestamp ?? null;
    this._lastPongAtMs = this._now();
  }

  /**
   * Server asked the client to reconnect (Phase 13 / F6 API half). Ignored on
   * the refresh socket so make-before-break is not interrupted.
   */
  _handleReconnectRequired(ws) {
    if (ws !== this._ws || !this._enabled) {
      return;
    }
    this._logger.warn(
      '[InboxRealtimeClient] Server requested reconnect (reconnect_required).'
    );
    this._triggerReconnect('reconnect_required');
  }

  _handleErrorFrame(ws, frame) {
    this._logger.error(
      `[InboxRealtimeClient] Error frame received (code=${frame.code ?? 'unknown'}): ${frame.message ?? ''}`
    );

    if (frame.code !== SUBSCRIPTION_DENIED) {
      return;
    }

    if (ws === this._refreshWs) {
      // The make-before-break socket was denied; keep the existing connection.
      this._abortRefresh();
      if (this._enabled && this._ws) {
        this._setState(InboxRealtimeState.SUBSCRIBED);
      }
      return;
    }

    if (ws === this._ws) {
      this._triggerReconnect('subscription_denied');
    }
  }

  _handleSocketError(ws, event) {
    this._logger.error('[InboxRealtimeClient] WebSocket error.', event);
  }

  _handleClose(ws) {
    if (ws === this._refreshWs) {
      // Refresh socket died before it subscribed; keep the existing connection.
      this._refreshWs = null;
      this._teardownSocket(ws);
      this._logger.warn(
        '[InboxRealtimeClient] Auth-refresh socket closed before subscribing; aborting refresh.'
      );
      this._finishRefresh();
      if (this._enabled && this._state === InboxRealtimeState.REFRESHING) {
        this._setState(InboxRealtimeState.SUBSCRIBED);
      }
      return;
    }

    if (ws !== this._ws) {
      return;
    }

    const wasLiveSession = this._isLiveSession();
    this._clearPingTimer();
    this._lastPongTimestamp = null;
    this._lastPongAtMs = null;
    this._ws = null;
    this._teardownSocket(ws);

    if (this._enabled) {
      if (wasLiveSession) {
        this._telemetry.disconnect?.(
          this._telemetryBase({ reason: 'socket_close' })
        );
      }
      this._abortRefresh();
      this._scheduleReconnect();
    } else {
      this._setState(InboxRealtimeState.IDLE);
    }
  }

  /**
   * Tear down the active socket and enter the exponential backoff reconnect
   * path (used for `SUBSCRIPTION_DENIED`, pong-deadline expiry, and
   * `reconnect_required` on the active connection).
   *
   * @param {string} [reason]
   */
  _triggerReconnect(reason = 'reconnect') {
    const wasLiveSession = this._isLiveSession();
    this._clearPingTimer();
    this._lastPongTimestamp = null;
    this._lastPongAtMs = null;
    const ws = this._ws;
    this._ws = null;
    this._teardownSocket(ws);
    this._abortRefresh();
    if (wasLiveSession) {
      this._telemetry.disconnect?.(this._telemetryBase({ reason }));
    }
    this._scheduleReconnect();
  }

  /**
   * Schedule the next reconnect attempt with exponential backoff + jitter,
   * capped at {@link RECONNECT_MAX_DELAY_MS}. No-op (returns to `idle`) when the
   * client is disabled.
   */
  _scheduleReconnect() {
    this._clearBackoffTimer();

    if (!this._enabled) {
      this._setState(InboxRealtimeState.IDLE);
      return;
    }

    this._setState(InboxRealtimeState.BACKOFF);
    const delay = this._computeBackoffDelay(this._backoffAttempt);
    this._backoffAttempt += 1;

    this._backoffTimer = this._clock.setTimeout(() => {
      this._backoffTimer = null;
      if (!this._enabled) {
        return;
      }
      this._openConnection(true);
    }, delay);
  }

  /**
   * Exponential backoff with equal jitter: the ceiling doubles each attempt
   * (1s, 2s, 4s ... capped at 30s) and the returned delay is uniformly
   * distributed across the top half of that ceiling.
   *
   * @param {number} attempt
   * @returns {number} delay in milliseconds
   */
  _computeBackoffDelay(attempt) {
    const ceiling = Math.min(
      RECONNECT_MAX_DELAY_MS,
      RECONNECT_BASE_DELAY_MS * 2 ** attempt
    );
    const half = ceiling / 2;
    return Math.round(half + this._random() * half);
  }

  /**
   * React to an `auth_expiring` frame with a make-before-break refresh.
   *
   * Serialized via a single in-flight refresh promise: a second `auth_expiring`
   * frame while a refresh is already running is ignored.
   */
  _handleAuthExpiring(ws) {
    if (ws !== this._ws || !this._enabled) {
      return;
    }
    if (this._refreshInFlight) {
      return;
    }

    this._telemetry.authExpiringHandled?.(this._telemetryBase());
    this._refreshInFlight = new Promise((resolve) => {
      this._resolveRefresh = resolve;
    });
    this._beginRefresh();
  }

  /**
   * Generate a fresh token and open a second socket. The prior socket stays
   * open until the new one confirms `subscribed` (make-before-break).
   *
   * @returns {Promise<void>}
   */
  async _beginRefresh() {
    const seq = this._connectSeq;
    this._setState(InboxRealtimeState.REFRESHING);

    let idToken;
    try {
      idToken = await this._generateIdToken();
    } catch (error) {
      this._logger.error(
        '[InboxRealtimeClient] Failed to generate token during auth refresh.',
        error
      );
      this._abortRefresh();
      if (this._enabled && this._ws) {
        this._setState(InboxRealtimeState.SUBSCRIBED);
      }
      return;
    }

    // A stop()/reconnect superseded this refresh while awaiting the token.
    if (seq !== this._connectSeq || !this._enabled || !this._ws) {
      this._abortRefresh();
      return;
    }

    let ws;
    try {
      const url = buildConnectUrl({
        baseUrl: this._getBaseUrl(),
        idToken,
        accountUuid: this._accountUuid,
        isSuperUser: this._isSuperUser,
      });
      ws = this._webSocketFactory(url);
    } catch (error) {
      this._logger.error(
        '[InboxRealtimeClient] Failed to open refresh WebSocket.',
        error
      );
      this._abortRefresh();
      if (this._enabled && this._ws) {
        this._setState(InboxRealtimeState.SUBSCRIBED);
      }
      return;
    }

    this._refreshWs = ws;
    this._attachSocketHandlers(ws);
  }

  /**
   * Promote the refresh socket once it has subscribed, then close the prior
   * socket (make-before-break).
   */
  _completeRefresh(frame) {
    const previous = this._ws;
    this._ws = this._refreshWs;
    this._refreshWs = null;
    this._teardownSocket(previous);

    this._setState(InboxRealtimeState.SUBSCRIBED);
    this._backoffAttempt = 0;
    this._telemetry.subscribeSuccess?.(this._telemetryBase());

    if (frame.reconcile_required === true) {
      this._reconcileAcknowledged = true;
    }

    this._startPingTimer();
    this._finishRefresh();
    this._logger.info(
      '[InboxRealtimeClient] Auth refreshed via make-before-break reconnect.'
    );
    this._notifySubscribed(frame);
  }

  /** Invoke the optional subscribed listener, swallowing listener errors. */
  _notifySubscribed(frame) {
    if (!this._onSubscribed) {
      return;
    }
    try {
      this._onSubscribed(frame);
    } catch (error) {
      this._logger.warn(
        '[InboxRealtimeClient] subscribed listener threw.',
        error
      );
    }
  }

  /** Tear down any pending refresh socket and resolve the refresh promise. */
  _abortRefresh() {
    if (this._refreshWs) {
      const ws = this._refreshWs;
      this._refreshWs = null;
      this._teardownSocket(ws);
    }
    this._finishRefresh();
  }

  /** Resolve and clear the in-flight refresh promise. */
  _finishRefresh() {
    const resolve = this._resolveRefresh;
    this._resolveRefresh = null;
    this._refreshInFlight = null;
    resolve?.();
  }

  _startPingTimer() {
    this._clearPingTimer();
    // Seed the health-check clock so we do not reconnect before the first
    // pong has had a full deadline window after subscribe/refresh.
    this._lastPongAtMs = this._now();
    this._pingTimer = this._clock.setInterval(() => {
      if (this._isPongDeadlineExceeded()) {
        this._logger.warn(
          '[InboxRealtimeClient] Pong deadline exceeded; reconnecting.'
        );
        this._triggerReconnect('pong_deadline');
        return;
      }
      this._send({ action: PING_ACTION });
    }, PING_INTERVAL_MS);
  }

  /**
   * Whether silence since the last pong (or subscribe) has exceeded
   * {@link PONG_DEADLINE_MS}. Half-open / de-registered sockets often stay
   * `readyState === OPEN` without ever firing `onclose`.
   *
   * @returns {boolean}
   */
  _isPongDeadlineExceeded() {
    if (this._lastPongAtMs == null) {
      return false;
    }
    return this._now() - this._lastPongAtMs >= PONG_DEADLINE_MS;
  }

  _clearPingTimer() {
    if (this._pingTimer !== null) {
      this._clock.clearInterval(this._pingTimer);
      this._pingTimer = null;
    }
  }

  _clearBackoffTimer() {
    if (this._backoffTimer !== null) {
      this._clock.clearTimeout(this._backoffTimer);
      this._backoffTimer = null;
    }
  }

  /**
   * Transition the state machine, track disconnect grace, and notify listeners.
   *
   * Disconnect grace starts only when leaving a live session (`subscribed` or
   * make-before-break `refreshing`) for `backoff` / reconnect `connecting`.
   * First-connect failures never subscribed, so they do not set
   * `disconnectedAt`. Entering `subscribed` or `idle` clears
   * degraded/`disconnectedAt`. Same-state assignments are ignored.
   *
   * @param {string} nextState
   */
  _setState(nextState) {
    if (this._state === nextState) {
      return;
    }

    const previousState = this._state;
    this._state = nextState;

    if (
      nextState === InboxRealtimeState.SUBSCRIBED ||
      nextState === InboxRealtimeState.IDLE
    ) {
      this._clearDegradedTimer();
      this._disconnectedAt = null;
      this._degraded = false;
    } else if (
      (nextState === InboxRealtimeState.BACKOFF ||
        nextState === InboxRealtimeState.CONNECTING) &&
      this._isLiveSessionState(previousState) &&
      this._disconnectedAt == null
    ) {
      // Only after a live session. Skip first-connect failures (connecting→
      // backoff before any subscribed) and make-before-break `refreshing`
      // itself (prior socket still live).
      this._disconnectedAt = this._now();
      this._degraded = false;
      this._scheduleDegradedGrace();
    }

    this._notifyStateChangeListeners();
  }

  /**
   * Whether the current (or given) state is a live session: subscribed, or
   * make-before-break refreshing with the prior socket still open.
   *
   * @param {string} [state=this._state]
   * @returns {boolean}
   */
  _isLiveSessionState(state = this._state) {
    return (
      state === InboxRealtimeState.SUBSCRIBED ||
      state === InboxRealtimeState.REFRESHING
    );
  }

  /** @returns {boolean} */
  _isLiveSession() {
    return this._isLiveSessionState(this._state);
  }

  /**
   * After {@link REALTIME_DISCONNECT_GRACE_MS} still not subscribed, flip
   * `degraded` and notify listeners (plan §8 flicker mitigation).
   */
  _scheduleDegradedGrace() {
    this._clearDegradedTimer();
    this._degradedTimer = this._clock.setTimeout(() => {
      this._degradedTimer = null;
      if (
        this._state === InboxRealtimeState.SUBSCRIBED ||
        this._state === InboxRealtimeState.IDLE ||
        this._degraded
      ) {
        return;
      }
      this._degraded = true;
      this._notifyStateChangeListeners();
    }, REALTIME_DISCONNECT_GRACE_MS);
  }

  _clearDegradedTimer() {
    if (this._degradedTimer !== null) {
      this._clock.clearTimeout(this._degradedTimer);
      this._degradedTimer = null;
    }
  }

  /**
   * Fan a connection-status snapshot out to every registered state-change
   * listener. Iterates a snapshot so a listener may safely (un)register during
   * delivery; individual listener errors are swallowed.
   */
  _notifyStateChangeListeners() {
    if (this._stateChangeListeners.size === 0) {
      return;
    }
    const snapshot = {
      state: this._state,
      degraded: this._degraded,
      disconnectedAt: this._disconnectedAt,
    };
    for (const listener of [...this._stateChangeListeners]) {
      try {
        listener(snapshot);
      } catch (error) {
        this._logger.warn(
          '[InboxRealtimeClient] state change listener threw.',
          error
        );
      }
    }
  }

  /**
   * Build the allowlisted telemetry data bag for connection breadcrumbs.
   *
   * @param {object} [extra]
   * @returns {object}
   */
  _telemetryBase(extra = {}) {
    return {
      account_id: this._accountUuid,
      ...extra,
    };
  }

  _send(payload) {
    this._sendTo(this._ws, payload);
  }

  _sendTo(ws, payload) {
    if (!ws || ws.readyState !== WEBSOCKET_OPEN) {
      return;
    }
    ws.send(JSON.stringify(payload));
  }

  /** Detach handlers and close a socket. Safe to call with `null`. */
  _teardownSocket(ws) {
    if (!ws) {
      return;
    }
    ws.onopen = null;
    ws.onmessage = null;
    ws.onerror = null;
    ws.onclose = null;
    try {
      ws.close();
    } catch (error) {
      this._logger.warn(
        '[InboxRealtimeClient] Error while closing WebSocket.',
        error
      );
    }
  }
}

/** Process-wide singleton used by the application. */
export const inboxRealtimeClient = new InboxRealtimeClient();

export default inboxRealtimeClient;
