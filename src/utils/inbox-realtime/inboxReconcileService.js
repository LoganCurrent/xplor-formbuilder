import {
  getContactMessages,
  getThreads,
  getUnreadThreads,
} from '@/api/messages.api';
import { getThreadKey } from '@/utils/inboxThread';
import { rebuildFromThreadsAndEvents } from '@/utils/inbox-realtime/conversationIdIndex';
import {
  syncThreadsFromUnreadPage,
  syncUnreadThreadsFromAllPage,
} from '@/utils/inbox-realtime/inboxListCoherence';
import { inboxRealtimeTelemetry as defaultTelemetry } from '@/utils/inbox-realtime/inboxRealtimeTelemetry';

/** Tab identifiers mirroring `Conversations.vue`. */
export const INBOX_TABS = Object.freeze({
  ALL: 'all',
  UNREAD: 'unread',
});

/**
 * Reconcile trigger reasons (plan §4 / §5.2).
 *
 * @readonly
 * @enum {string}
 */
export const INBOX_RECONCILE_REASONS = Object.freeze({
  SUBSCRIBED: 'subscribed',
  FOCUS: 'focus',
  PERIODIC: 'periodic',
  DISCONNECTED_RECOVERY: 'disconnected_recovery',
});

const RECONCILE_REASON_SET = new Set(Object.values(INBOX_RECONCILE_REASONS));

const NEW_MESSAGE_THREAD_ID = 'new-message';

/**
 * Normalize a reconcile reason to the §4 enum. Unknown / missing values fall
 * back to `subscribed` (M2 subscribe reconciliation).
 *
 * @param {unknown} reason
 * @returns {string}
 */
export function normalizeReconcileReason(reason) {
  return RECONCILE_REASON_SET.has(reason)
    ? reason
    : INBOX_RECONCILE_REASONS.SUBSCRIBED;
}

/**
 * Derive a non-PII REST error class for failure telemetry.
 * Never forwards `message` / response bodies (plan §5.2).
 *
 * @param {unknown} error
 * @returns {string}
 */
export function resolveReconcileErrorClass(error) {
  if (error == null || typeof error !== 'object') {
    return 'unknown';
  }

  const status = /** @type {{ response?: { status?: unknown } }} */ (error)
    .response?.status;
  if (typeof status === 'number' && Number.isFinite(status)) {
    return `http_${status}`;
  }

  const code = /** @type {{ code?: unknown }} */ (error).code;
  if (typeof code === 'string' && code.length > 0) {
    return code;
  }

  const name = /** @type {{ name?: unknown }} */ (error).name;
  if (typeof name === 'string' && name.length > 0 && name !== 'Error') {
    return name;
  }

  return 'Error';
}

/**
 * Count-based delta dimensions from optional pre/post thread-list snapshots.
 *
 * @param {number|undefined} preCount
 * @param {number} postCount
 * @returns {{ threads_added: number, threads_updated: number } | undefined}
 */
function buildThreadDeltaDimensions(preCount, postCount) {
  if (
    typeof preCount !== 'number' ||
    !Number.isFinite(preCount) ||
    preCount < 0
  ) {
    return undefined;
  }

  const safePost = Number.isFinite(postCount) && postCount >= 0 ? postCount : 0;
  return {
    threads_added: Math.max(0, safePost - preCount),
    threads_updated: Math.min(preCount, safePost),
  };
}

/**
 * Selected-thread affinity (plan §8 F3): when a live getter is available,
 * open-thread message results apply only while the UI is still on the thread
 * that was selected when the reconcile started. Missing getter → allow
 * (backward-compatible with callers that only pass `activeThread`).
 *
 * @param {string|number|null|undefined} capturedKey
 * @param {{ getSelectedThreadKey?: () => (string|number|null|undefined) }} context
 * @returns {boolean}
 */
export function hasSelectedThreadAffinity(capturedKey, context) {
  if (typeof context?.getSelectedThreadKey !== 'function') {
    return true;
  }

  const currentKey = context.getSelectedThreadKey();
  if (capturedKey == null || currentKey == null) {
    return false;
  }

  return String(capturedKey) === String(currentKey);
}

/**
 * Refetch messages for the open thread, matching `Conversations.vue`
 * `fetchContactMessages()` (including unknown-contact phone path).
 *
 * @param {object} thread
 * @param {number|undefined} limit
 * @param {number|undefined} offset
 * @param {boolean|undefined} isInboxUnknownContactThreadsEnabled
 * @param {{ getContactMessages: typeof getContactMessages }} api
 */
async function fetchActiveThreadMessages(
  thread,
  limit,
  offset,
  isInboxUnknownContactThreadsEnabled,
  api
) {
  if (
    isInboxUnknownContactThreadsEnabled === true &&
    thread?.is_unknown_contact
  ) {
    const phone = getThreadKey(thread);
    return api.getContactMessages(phone, limit, offset, phone);
  }

  return limit
    ? api.getContactMessages(thread.contact_id, limit, offset)
    : api.getContactMessages(thread.contact_id);
}

/**
 * @param {{
 *   api?: {
 *     getThreads: typeof getThreads,
 *     getUnreadThreads: typeof getUnreadThreads,
 *     getContactMessages: typeof getContactMessages,
 *   },
 *   resolveThreadKey?: typeof getThreadKey,
 *   rebuildIndex?: typeof rebuildFromThreadsAndEvents,
 *   telemetry?: {
 *     reconcileStarted?: Function,
 *     reconcileCompleted?: Function,
 *     reconcile?: Function,
 *   },
 *   now?: () => number,
 * }} [deps]
 */
export function createInboxReconcileService(deps = {}) {
  const api = {
    getThreads: deps.api?.getThreads ?? getThreads,
    getUnreadThreads: deps.api?.getUnreadThreads ?? getUnreadThreads,
    getContactMessages: deps.api?.getContactMessages ?? getContactMessages,
  };
  const resolveThreadKey = deps.resolveThreadKey ?? getThreadKey;
  const rebuildIndex = deps.rebuildIndex ?? rebuildFromThreadsAndEvents;
  let telemetry = deps.telemetry ?? defaultTelemetry;
  const now = deps.now ?? (() => Date.now());

  /** @type {object|null} */
  let bridge = null;
  /** @type {Promise<void>|null} */
  let inFlight = null;
  /** @type {Set<(error?: unknown) => void>} */
  const completionListeners = new Set();

  /**
   * Register bridge callbacks that replace inbox baseline state in the UI layer.
   *
   * @param {{
   *   getThreads?: () => Record<string, object>,
   *   getUnreadThreads?: () => Record<string, object>,
   *   setThreads?: (threads: object, metadata?: object) => void,
   *   setUnreadThreads?: (threads: object, unreadKeys?: string[]) => void,
   *   setUnreadKeys?: (unreadKeys: string[]) => void,
   *   setConversation?: (conversation: object[]) => void,
   * } | null} nextBridge
   */
  function setBridge(nextBridge) {
    bridge = nextBridge && typeof nextBridge === 'object' ? nextBridge : null;
  }

  /**
   * Replace the telemetry facade used for reconcile breadcrumbs/messages.
   * Passing a non-object restores the module default (flag-gated no-op).
   *
   * @param {{
   *   reconcileStarted?: Function,
   *   reconcileCompleted?: Function,
   *   reconcile?: Function,
   * } | null | undefined} next
   */
  function setTelemetry(next) {
    telemetry = next && typeof next === 'object' ? next : defaultTelemetry;
  }

  /**
   * Subscribe to reconciliation completion (success or failure).
   * Returns an unsubscribe function.
   *
   * @param {(error?: unknown) => void} listener
   * @returns {() => void}
   */
  function onReconciliationComplete(listener) {
    if (typeof listener !== 'function') {
      return () => {};
    }

    completionListeners.add(listener);
    return () => {
      completionListeners.delete(listener);
    };
  }

  /** @returns {boolean} */
  function isReconciliationInFlight() {
    return inFlight != null;
  }

  function notifyCompletionListeners(error) {
    for (const listener of completionListeners) {
      if (arguments.length === 0) {
        listener();
      } else {
        listener(error);
      }
    }
  }

  /**
   * @param {object} context
   * @param {string} context.activeTab
   * @param {string} [context.searchQuery]
   * @param {number} [context.limit]
   * @param {number} [context.offset]
   * @param {object|null} [context.activeThread]
   * @param {string|number|null} [context.selectedThreadKey] thread key captured
   *   at reconcile start (plan §8 F3 selected-thread affinity)
   * @param {() => (string|number|null|undefined)} [context.getSelectedThreadKey]
   *   live selected-thread key getter for mid-flight affinity checks
   * @param {number} [context.conversationLimit]
   * @param {number} [context.conversationOffset]
   * @param {boolean} [context.isInboxUnknownContactThreadsEnabled]
   * @param {object[]} [context.queuedEvents]
   * @param {Record<string, object>} [context.unreadThreads] Unread map held in
   *   the view; merged into the conversationIdIndex rebuild so unread-only
   *   conversations stay indexed across All-tab page reconciles (plan §8 F7).
   *   Also used as the baseline for All→Unread list coherence (plan §8 F4).
   * @param {Record<string, object>} [context.threads] All map held in the view;
   *   used to keep All previews coherent after an Unread-tab reconcile
   *   (plan §8 F4).
   * @param {number} [context.threadListCount] optional pre-reconcile list length
   * @returns {Promise<{ threadCount: number }>}
   */
  async function runReconciliation(context) {
    // Capture the bridge at run start. A run applies its results — including
    // the shared `conversationIdIndex` rebuild — only while that bridge is
    // still the registered one: once the UI wiring that started it unwires
    // (the bridge is cleared) or a later wiring installs a new bridge, the
    // run is stale and must not clobber state or the index.
    const activeBridge = bridge;
    const isCurrent = () => activeBridge === bridge;
    const {
      activeTab,
      searchQuery = '',
      limit,
      offset,
      activeThread = null,
      conversationLimit,
      conversationOffset,
      isInboxUnknownContactThreadsEnabled = false,
      queuedEvents = [],
      unreadThreads: contextUnreadThreads,
      threads: contextThreads,
    } = context ?? {};

    // Selected-thread affinity (plan §8 F3): capture the open-thread key once
    // so a mid-flight conversation switch cannot apply A's messages under B.
    const selectedThreadKey =
      context?.selectedThreadKey ??
      (activeThread != null ? (resolveThreadKey(activeThread) ?? null) : null);

    let threadList = [];
    // May be refreshed when All reconcile patches unread membership/preview
    // (F4); index rebuild prefers the coherent copy.
    let unreadThreadsForIndex = contextUnreadThreads;

    if (activeTab === INBOX_TABS.UNREAD) {
      const response = await api.getUnreadThreads({
        limit,
        offset,
        is_read: false,
        search: searchQuery,
      });
      const threads = response?.threads ?? {};
      const unreadKeys = Object.keys(threads);

      if (isCurrent()) {
        activeBridge?.setUnreadThreads?.(threads, unreadKeys);

        const responseUnread = response?.unread;
        if (Array.isArray(responseUnread)) {
          activeBridge?.setUnreadKeys?.(responseUnread);
        } else {
          activeBridge?.setUnreadKeys?.(unreadKeys);
        }

        // Keep All-list previews consistent for overlapping keys (plan §8 F4).
        // Read the live All map at apply time so mid-flight patches to
        // non-overlapping keys are preserved. Single-arg setThreads: do not
        // reset All pagination cursors.
        const liveThreads = activeBridge?.getThreads?.() ?? contextThreads;
        const syncedThreads = syncThreadsFromUnreadPage(threads, liveThreads);
        if (syncedThreads) {
          activeBridge?.setThreads?.(syncedThreads);
        }
      }

      threadList = Object.values(threads);
    } else {
      const response = await api.getThreads(searchQuery, limit, offset);
      const threads = response?.threads ?? {};
      const responseUnread = Array.isArray(response?.unread)
        ? response.unread
        : undefined;

      if (isCurrent()) {
        activeBridge?.setThreads?.(threads, response?.metadata);

        if (responseUnread) {
          activeBridge?.setUnreadKeys?.(responseUnread);
        }

        // Keep unreadThreads membership/preview coherent for All-page threads
        // (plan §8 F4). Read the live Unread map at apply time so mid-flight
        // patches to non-overlapping keys are preserved. Single-arg
        // setUnreadThreads: do not reset Unread pagination cursors.
        const liveUnreadThreads =
          activeBridge?.getUnreadThreads?.() ?? contextUnreadThreads;
        const syncedUnreadThreads = syncUnreadThreadsFromAllPage(
          threads,
          liveUnreadThreads,
          responseUnread
        );
        if (syncedUnreadThreads) {
          activeBridge?.setUnreadThreads?.(syncedUnreadThreads);
        }
        // Index from the post-apply Unread map even when sync is a no-op, so
        // mid-flight unread-only rows still reach F7 rebuild.
        unreadThreadsForIndex = syncedUnreadThreads ?? liveUnreadThreads;
      }

      threadList = Object.values(threads);
    }

    if (isCurrent()) {
      // Index unread-only conversations held in the view as well as the
      // active-tab baseline (plan §8 F7). Later entries win on collision.
      const unreadBaseline = Object.values(unreadThreadsForIndex ?? {});
      const indexThreads =
        unreadBaseline.length > 0
          ? [...unreadBaseline, ...threadList]
          : threadList;
      rebuildIndex(indexThreads, queuedEvents, resolveThreadKey);
    }

    if (
      isCurrent() &&
      activeThread &&
      String(activeThread.contact_id) !== NEW_MESSAGE_THREAD_ID
    ) {
      const messagesResponse = await fetchActiveThreadMessages(
        activeThread,
        conversationLimit,
        conversationOffset,
        isInboxUnknownContactThreadsEnabled,
        api
      );
      // Re-check bridge generation AND selected-thread affinity after the
      // await: a conversation switch on the same bridge must discard A's
      // response rather than render it under B.
      if (
        isCurrent() &&
        hasSelectedThreadAffinity(selectedThreadKey, context ?? {})
      ) {
        activeBridge?.setConversation?.(
          messagesResponse?.conversation ?? [],
          selectedThreadKey
        );
      }
    }

    return { threadCount: threadList.length };
  }

  /**
   * Refetch REST baseline for the current inbox view and apply it through the
   * registered bridge. Concurrent calls coalesce onto a single in-flight request.
   *
   * @param {{
   *   reason?: string,
   *   context?: object,
   * }} [options]
   * @returns {Promise<void>}
   */
  function start(options = {}) {
    if (inFlight) {
      return inFlight;
    }

    const reason = normalizeReconcileReason(options?.reason);
    const context =
      options?.context && typeof options.context === 'object'
        ? options.context
        : {};
    const startedAt = now();

    telemetry.reconcileStarted?.({ reason });

    inFlight = runReconciliation(context)
      .then((result) => {
        const duration_ms = Math.max(0, now() - startedAt);
        const delta = buildThreadDeltaDimensions(
          context.threadListCount,
          result?.threadCount ?? 0
        );
        telemetry.reconcileCompleted?.({
          reason,
          duration_ms,
          ...(delta ?? {}),
        });
        notifyCompletionListeners();
      })
      .catch((error) => {
        const duration_ms = Math.max(0, now() - startedAt);
        telemetry.reconcile?.({
          reason,
          outcome: 'failure',
          error_class: resolveReconcileErrorClass(error),
          duration_ms,
        });
        notifyCompletionListeners(error);
        throw error;
      })
      .finally(() => {
        inFlight = null;
      });

    return inFlight;
  }

  /**
   * M2-compatible entry point. Defaults `reason` to `subscribed`.
   *
   * @param {object} context
   * @returns {Promise<void>}
   */
  function startReconciliation(context) {
    return start({ reason: INBOX_RECONCILE_REASONS.SUBSCRIBED, context });
  }

  return {
    INBOX_TABS,
    INBOX_RECONCILE_REASONS,
    setBridge,
    setTelemetry,
    onReconciliationComplete,
    isReconciliationInFlight,
    start,
    startReconciliation,
  };
}

/** Shared reconcile service instance for inbox realtime integration. */
export const inboxReconcileService = createInboxReconcileService();
