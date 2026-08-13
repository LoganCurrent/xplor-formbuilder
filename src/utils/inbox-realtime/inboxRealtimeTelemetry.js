import * as Sentry from '@sentry/vue';

/**
 * Flag-gated Sentry telemetry for inbox realtime (plan §5.2).
 *
 * Privacy: never forward message body, contact phone, or user name. Opaque
 * `account_id` (UUID), `event_id`, and `event_type` are allowed, plus a small
 * set of non-PII metric/reason keys used by the §5.2 helpers.
 *
 * All public methods no-op when `inboxRealtimeEnabled !== true`.
 */

/** Breadcrumb category for every inbox-realtime crumb. */
export const INBOX_REALTIME_BREADCRUMB_CATEGORY = 'inbox.realtime';

/** Breadcrumb `message` values (plan §5.2). */
export const INBOX_REALTIME_BREADCRUMB_MESSAGES = Object.freeze({
  CONNECT_ATTEMPT: 'connect_attempt',
  CONNECT_SUCCESS: 'connect_success',
  CONNECT_FAILURE: 'connect_failure',
  SUBSCRIBE_SUCCESS: 'subscribe_success',
  DISCONNECT: 'disconnect',
  RECONNECT_ATTEMPT: 'reconnect_attempt',
  AUTH_EXPIRING_HANDLED: 'auth_expiring_handled',
  RECONCILE_STARTED: 'reconcile_started',
  RECONCILE_COMPLETED: 'reconcile_completed',
  DEDUPE_SUPPRESSED: 'dedupe_suppressed',
});

/** Custom Sentry message / event names (plan §5.2). */
export const INBOX_REALTIME_MESSAGES = Object.freeze({
  UPDATE_LATENCY: 'inbox.realtime.update_latency',
  RECONCILE: 'inbox.realtime.reconcile',
});

/** Optional span names (plan §5.2). */
export const INBOX_REALTIME_SPANS = Object.freeze({
  RECONCILE: 'inbox.realtime.reconcile',
  AUTH_REFRESH: 'inbox.realtime.auth_refresh',
});

/**
 * Allowlisted §5.2 data keys. Anything else (body, phone, name, …) is dropped.
 *
 * @type {ReadonlySet<string>}
 */
export const INBOX_REALTIME_ALLOWED_DATA_KEYS = Object.freeze(
  new Set([
    'account_id',
    'event_id',
    'event_type',
    'latency_ms',
    'duration_ms',
    'reason',
    'attempt',
    'outcome',
    'code',
    'threads_added',
    'threads_updated',
    'error_class',
  ])
);

/**
 * @param {object|null|undefined} data
 * @returns {object|undefined}
 */
export function sanitizeInboxRealtimeTelemetryData(data) {
  if (data == null || typeof data !== 'object') {
    return undefined;
  }

  /** @type {Record<string, unknown>} */
  const sanitized = {};
  for (const key of INBOX_REALTIME_ALLOWED_DATA_KEYS) {
    if (
      Object.prototype.hasOwnProperty.call(data, key) &&
      data[key] !== undefined
    ) {
      sanitized[key] = data[key];
    }
  }

  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
}

/**
 * Resolve the flag gate. Strict equality to `true` only.
 *
 * @param {boolean|(() => boolean)|undefined} inboxRealtimeEnabled
 * @returns {boolean}
 */
function resolveEnabled(inboxRealtimeEnabled) {
  const flag =
    typeof inboxRealtimeEnabled === 'function'
      ? inboxRealtimeEnabled()
      : inboxRealtimeEnabled;
  return flag === true;
}

/**
 * Create a flag-gated inbox realtime telemetry facade around `@sentry/vue`.
 *
 * @param {{
 *   inboxRealtimeEnabled?: boolean | (() => boolean),
 *   sentry?: {
 *     addBreadcrumb?: Function,
 *     captureMessage?: Function,
 *     startSpan?: Function,
 *   },
 * }} [options]
 * @returns {{
 *   connectAttempt: (data?: object) => void,
 *   connectSuccess: (data?: object) => void,
 *   connectFailure: (data?: object) => void,
 *   subscribeSuccess: (data?: object) => void,
 *   disconnect: (data?: object) => void,
 *   reconnectAttempt: (data?: object) => void,
 *   authExpiringHandled: (data?: object) => void,
 *   reconcileStarted: (data?: object) => void,
 *   reconcileCompleted: (data?: object) => void,
 *   dedupeSuppressed: (data?: object) => void,
 *   updateLatency: (data?: object) => void,
 *   reconcile: (data?: object) => void,
 *   startReconcileSpan: (callback?: Function, data?: object) => unknown,
 *   startAuthRefreshSpan: (callback?: Function, data?: object) => unknown,
 * }}
 */
export function createInboxRealtimeTelemetry(options = {}) {
  const sentry = options.sentry ?? Sentry;

  const isEnabled = () => resolveEnabled(options.inboxRealtimeEnabled);

  /**
   * @param {string} message
   * @param {object} [data]
   */
  function addRealtimeBreadcrumb(message, data) {
    if (!isEnabled()) {
      return;
    }

    sentry.addBreadcrumb?.({
      category: INBOX_REALTIME_BREADCRUMB_CATEGORY,
      message,
      level: 'info',
      data: sanitizeInboxRealtimeTelemetryData(data),
    });
  }

  /**
   * @param {string} message
   * @param {object} [data]
   */
  function captureRealtimeMessage(message, data) {
    if (!isEnabled()) {
      return;
    }

    sentry.captureMessage?.(message, {
      level: 'info',
      extra: sanitizeInboxRealtimeTelemetryData(data) ?? {},
    });
  }

  /**
   * Optional span wrapper — try/catch so missing/broken Sentry never breaks
   * the realtime path. When the flag is off (or Sentry unavailable), still
   * invokes `callback` so callers can wrap work safely.
   *
   * If `startSpan` rethrows a callback failure, that error is rethrown and
   * `callback` is not invoked a second time.
   *
   * @param {string} name
   * @param {Function|undefined} callback
   * @param {object} [data]
   * @returns {unknown}
   */
  function startOptionalSpan(name, callback, data) {
    const run = typeof callback === 'function' ? callback : () => undefined;

    if (!isEnabled()) {
      return run();
    }

    if (typeof sentry.startSpan !== 'function') {
      return run();
    }

    let didRunCallback = false;
    const guardedRun = (...args) => {
      didRunCallback = true;
      return run(...args);
    };

    try {
      const attributes = sanitizeInboxRealtimeTelemetryData(data);
      return sentry.startSpan(
        {
          name,
          op: INBOX_REALTIME_BREADCRUMB_CATEGORY,
          ...(attributes ? { attributes } : {}),
        },
        guardedRun
      );
    } catch (error) {
      // Callback already ran (and likely threw): do not re-execute work.
      if (didRunCallback) {
        throw error;
      }
      // Sentry itself failed before invoking the callback — fail open.
      return run();
    }
  }

  return {
    connectAttempt(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.CONNECT_ATTEMPT,
        data
      );
    },
    connectSuccess(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.CONNECT_SUCCESS,
        data
      );
    },
    connectFailure(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.CONNECT_FAILURE,
        data
      );
    },
    subscribeSuccess(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.SUBSCRIBE_SUCCESS,
        data
      );
    },
    disconnect(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.DISCONNECT,
        data
      );
    },
    reconnectAttempt(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.RECONNECT_ATTEMPT,
        data
      );
    },
    authExpiringHandled(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.AUTH_EXPIRING_HANDLED,
        data
      );
    },
    reconcileStarted(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.RECONCILE_STARTED,
        data
      );
    },
    reconcileCompleted(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.RECONCILE_COMPLETED,
        data
      );
    },
    dedupeSuppressed(data) {
      addRealtimeBreadcrumb(
        INBOX_REALTIME_BREADCRUMB_MESSAGES.DEDUPE_SUPPRESSED,
        data
      );
    },

    updateLatency(data) {
      captureRealtimeMessage(INBOX_REALTIME_MESSAGES.UPDATE_LATENCY, data);
    },
    reconcile(data) {
      captureRealtimeMessage(INBOX_REALTIME_MESSAGES.RECONCILE, data);
    },

    startReconcileSpan(callback, data) {
      return startOptionalSpan(INBOX_REALTIME_SPANS.RECONCILE, callback, data);
    },
    startAuthRefreshSpan(callback, data) {
      return startOptionalSpan(
        INBOX_REALTIME_SPANS.AUTH_REFRESH,
        callback,
        data
      );
    },
  };
}

/**
 * Default singleton — disabled until a caller builds one with the flag gate.
 * Safe to import; every method no-ops while `inboxRealtimeEnabled` is unset.
 */
export const inboxRealtimeTelemetry = createInboxRealtimeTelemetry({
  inboxRealtimeEnabled: false,
});
