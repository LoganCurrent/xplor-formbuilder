import {
  REALTIME_FOCUS_STALE_THRESHOLD_MS,
  REALTIME_RECONCILE_INTERVAL_MS,
} from '@/utils/inbox-realtime/inboxRealtimeConstants';

/** Debounce window shared by `visibilitychange` and `window` `focus` (plan §4). */
export const FOCUS_VISIBILITY_DEBOUNCE_MS = 1000;

/**
 * Standalone reconcile scheduler for inbox realtime (plan §4 / §9 T3.1).
 *
 * Owns the 5-minute periodic interval, visibility/focus listeners, last-success
 * tracking, and degraded→resubscribe recovery. No Vue imports — `reconcileFn`
 * and context are injected. Interval is not scheduled while `document.hidden`
 * and is reset only after a successful reconcile (plan §8).
 *
 * @param {{
 *   clock?: { setInterval: Function, clearInterval: Function },
 *   now?: () => number,
 *   getDocument?: () => Document,
 *   getWindow?: () => Window,
 * }} [deps]
 */
export function createInboxReconcileScheduler(deps = {}) {
  const clock = deps.clock ?? {
    setInterval: (...args) => setInterval(...args),
    clearInterval: (...args) => clearInterval(...args),
  };
  const now = deps.now ?? (() => Date.now());
  const getDocument = deps.getDocument ?? (() => document);
  const getWindow = deps.getWindow ?? (() => window);

  let options = null;
  let intervalId = null;
  let lastSuccessAt = null;
  let lastFocusTriggerAt = null;
  let pendingDisconnectedRecovery = false;
  let visibilityHandler = null;
  let focusHandler = null;
  let unsubscribeDegraded = null;
  /** Bumped on stop()/start() so in-flight reconciles cannot poison a new session. */
  let runGeneration = 0;

  const isEnabled = () => options?.isEnabled?.() === true;
  const isHidden = () => getDocument()?.hidden === true;

  function clearPeriodic() {
    if (intervalId != null) {
      clock.clearInterval(intervalId);
      intervalId = null;
    }
  }

  function schedulePeriodic() {
    clearPeriodic();
    if (!options || !isEnabled() || isHidden()) return;
    intervalId = clock.setInterval(() => {
      void runReconcile('periodic');
    }, REALTIME_RECONCILE_INTERVAL_MS);
  }

  async function runReconcile(reason) {
    if (!options || !isEnabled()) return;
    if (reason === 'periodic' && isHidden()) return;

    const generation = runGeneration;
    const reconcileFn = options.reconcileFn;
    const context =
      typeof options.getContext === 'function' ? options.getContext() : {};
    const payload = {
      ...(context && typeof context === 'object' ? context : {}),
      reason,
    };

    try {
      await reconcileFn(payload);
      // Ignore completions from a superseded start()/stop() session.
      if (generation !== runGeneration || !options) return;
      lastSuccessAt = now();
      schedulePeriodic();
    } catch {
      if (generation !== runGeneration || !options) return;
      // Hide clears the interval; a failed focus/recovery reconcile must still
      // resume periodic scheduling while the tab is visible (plan §8).
      if (intervalId == null) {
        schedulePeriodic();
      }
    }
  }

  function maybeFocusReconcile() {
    if (!options || !isEnabled() || isHidden()) return;

    const t = now();
    if (
      lastFocusTriggerAt != null &&
      t - lastFocusTriggerAt < FOCUS_VISIBILITY_DEBOUNCE_MS
    ) {
      return;
    }

    const context =
      typeof options.getContext === 'function' ? options.getContext() : {};
    const unhealthy =
      context?.degraded === true || context?.disconnected === true;
    const stale =
      lastSuccessAt == null ||
      t - lastSuccessAt > REALTIME_FOCUS_STALE_THRESHOLD_MS;

    if (unhealthy || stale) {
      lastFocusTriggerAt = t;
      void runReconcile('focus');
      return;
    }

    schedulePeriodic();
  }

  function onVisibilityChange() {
    if (isHidden()) {
      clearPeriodic();
      return;
    }
    maybeFocusReconcile();
  }

  function handleConnectionSnapshot(snapshot) {
    if (!options || !isEnabled()) return;

    if (snapshot?.degraded === true) {
      pendingDisconnectedRecovery = true;
      return;
    }

    if (
      pendingDisconnectedRecovery &&
      snapshot?.degraded === false &&
      snapshot?.state === 'subscribed'
    ) {
      pendingDisconnectedRecovery = false;
      void runReconcile('disconnected_recovery');
    }
  }

  /**
   * @param {{
   *   reconcileFn: (payload: object) => (void|Promise<void>),
   *   getContext: () => object,
   *   isEnabled: () => boolean,
   *   onDegradedChange?: (
   *     listener: (snapshot: { degraded: boolean, state?: string }) => void
   *   ) => (() => void),
   * }} startOptions
   */
  function start(startOptions = {}) {
    stop();

    const {
      reconcileFn,
      getContext,
      isEnabled: isEnabledFn,
      onDegradedChange,
    } = startOptions;

    options = { reconcileFn, getContext, isEnabled: isEnabledFn };

    visibilityHandler = onVisibilityChange;
    focusHandler = maybeFocusReconcile;

    getDocument()?.addEventListener?.('visibilitychange', visibilityHandler);
    getWindow()?.addEventListener?.('focus', focusHandler);

    if (typeof onDegradedChange === 'function') {
      unsubscribeDegraded = onDegradedChange(handleConnectionSnapshot) ?? null;
    }

    schedulePeriodic();
  }

  function stop() {
    runGeneration += 1;
    clearPeriodic();

    if (visibilityHandler) {
      getDocument()?.removeEventListener?.(
        'visibilitychange',
        visibilityHandler
      );
      visibilityHandler = null;
    }
    if (focusHandler) {
      getWindow()?.removeEventListener?.('focus', focusHandler);
      focusHandler = null;
    }
    if (typeof unsubscribeDegraded === 'function') {
      unsubscribeDegraded();
      unsubscribeDegraded = null;
    }

    options = null;
    lastSuccessAt = null;
    lastFocusTriggerAt = null;
    pendingDisconnectedRecovery = false;
  }

  return { start, stop };
}

const defaultScheduler = createInboxReconcileScheduler();

/** Start the shared inbox reconcile scheduler. */
export function start(options) {
  defaultScheduler.start(options);
}

/** Stop the shared inbox reconcile scheduler and clear listeners. */
export function stop() {
  defaultScheduler.stop();
}
