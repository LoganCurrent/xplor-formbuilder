import { getCurrentScope, onScopeDispose, ref, watch } from 'vue';
import { useStore } from 'vuex';
import { inboxRealtimeClient as defaultClient } from '@/utils/inbox-realtime/inboxRealtimeClient';
import { inboxEventRouter as defaultRouter } from '@/utils/inbox-realtime/inboxEventRouter';
import { mapInboxEvent } from '@/utils/inbox-realtime/inboxStateMapper';
import { inboxReconcileService as defaultReconcileService } from '@/utils/inbox-realtime/inboxReconcileService';
import * as defaultScheduler from '@/utils/inbox-realtime/inboxReconcileScheduler';
import { createInboxRealtimeTelemetry } from '@/utils/inbox-realtime/inboxRealtimeTelemetry';
import { REALTIME_STATUS_SHOW_LIVE } from '@/utils/inbox-realtime/inboxRealtimeConstants';
import * as defaultIndex from '@/utils/inbox-realtime/conversationIdIndex';
import { getThreadKey as defaultResolveThreadKey } from '@/utils/inboxThread';

/**
 * Explicit state-accessor bridge registered by `Conversations.vue` (T7).
 *
 * Getters must be cheap, side-effect-free reads of component-local state;
 * setters must replace the corresponding slice wholesale. The composable only
 * ever touches this interface — it never reads component state directly.
 *
 * @typedef {object} InboxRealtimeStateAccessors
 * @property {() => Record<string, object>} getThreads Thread map keyed by `getThreadKey`.
 * @property {(threads: Record<string, object>, metadata?: object) => void} setThreads Replace the thread map (the composable merges partial patches before calling).
 * @property {() => object[]} getConversation Messages of the open thread.
 * @property {(conversation: object[], forThreadKey?: string|number|null) => void} setConversation Replace the open-thread messages. When `forThreadKey` is provided (reconcile), no-op unless it still matches the selected thread (plan §8 F3).
 * @property {() => Array<string|number>} getUnreadKeys Unread thread keys.
 * @property {(unreadKeys: Array<string|number>) => void} setUnreadKeys Replace unread thread keys.
 * @property {() => string} getActiveTab Active inbox tab (`all` | `unread`).
 * @property {() => string} getSearchQuery Current list search query.
 * @property {() => number} getLimit Thread-list page size.
 * @property {() => number} getOffset Thread-list page offset.
 * @property {() => (object|null)} getActiveThread Currently open thread, or null.
 * @property {() => (string|number|null)} getCurrentUserId Id of the signed-in user (suppresses self-echo badge side effects).
 * @property {() => (object|null)} [getCurrentUser] Signed-in user object (Sent By attribution on self-send `message.sent`).
 * @property {() => Record<string, object>} [getUnreadThreads] Unread thread map (defaults to `{}`).
 * @property {(unreadThreads: Record<string, object>, unreadKeys?: Array<string|number>) => void} [setUnreadThreads] Replace the unread thread map.
 * @property {() => number} [getConversationLimit] Open-thread message page size.
 * @property {() => number} [getConversationOffset] Open-thread message page offset.
 * @property {(count: number) => void} [setAccountUnreadCount] Authoritative account-level unread badge hint.
 * @property {() => void} [refetchThreads] Re-run the REST thread-list fetch (local state deemed stale).
 * @property {() => (void|Promise<void>)} [refetchOpenConversation] Targeted open-conversation GET + merge (sender attribution for other-tab/user sends).
 * @property {(echo: object) => void} [onOutboundEcho] Structured outbound echo metadata (`message.created`/`message.sent`) for the optimistic-send service — includes `adoptedPendingId` when the mapper adopted a placeholder, enabling exact send↔echo correlation.
 * @property {(threadKey: string|number|null|undefined) => void} [scrollToBottom] Scroll the open conversation pane to the latest message (other-tab / inbound inserts).
 */

/**
 * Cap on recently dispatched fanout frames replayed as `queuedEvents` into the
 * reconcile index rebuild (keeps event-learned conversation_id → threadKey
 * mappings without unbounded growth).
 *
 * @type {number}
 */
export const MAX_RECENT_FANOUT_FRAMES = 100;

/**
 * How long the status chip stays on `'live'` after subscribe when
 * {@link REALTIME_STATUS_SHOW_LIVE} is true (plan §3).
 *
 * @type {number}
 */
export const REALTIME_STATUS_LIVE_VISIBLE_MS = 3000;

/**
 * UX connection-status values exposed to the status chip (plan §4 table).
 *
 * @readonly
 * @enum {string}
 */
export const InboxRealtimeConnectionStatus = Object.freeze({
  LIVE: 'live',
  RECONNECTING: 'reconnecting',
  HIDDEN: 'hidden',
});

/**
 * Bridge `Conversations.vue` component-local state to the shared realtime
 * inbox pipeline (plan §4 `useInboxRealtimeState`, §5.1, §9 Phase 4 Task 4.1).
 *
 * Wiring (active only while `featureFlags.inboxRealtimeEnabled === true` and
 * accessors are registered; strictly no-op otherwise — plan §8 rollback):
 *   - Attaches one `onMessage` listener to the shared M1
 *     {@link InboxRealtimeClient} and feeds every frame to
 *     {@link InboxEventRouter#route}. No WebSocket connect logic lives here —
 *     the M1 client/`useInboxRealtime` own the connection lifecycle; this
 *     composable only (un)registers a message listener.
 *   - Starts {@link inboxReconcileScheduler} with M2 view context and wires
 *     it to `inboxReconcileService.start({ reason, context })`.
 *   - Subscribes to `InboxRealtimeClient.onStateChange` and exposes
 *     `connectionStatus` (`'live' | 'reconnecting' | 'hidden'`).
 *   - Passes a flag-gated telemetry instance to router/mapper hooks (T5).
 *   - Router fanout → {@link mapInboxEvent} against an accessor-derived state
 *     snapshot → patches applied via the setters (partial `threads` patches
 *     are merged into the current map first; other slices arrive
 *     replace-complete; `conversationIdIndex` entries update the session
 *     index; `refetch: 'list'` invokes `refetchThreads`;
 *     `refetch: 'conversation'` invokes `refetchOpenConversation`; an array
 *     such as `refetch: ['list', 'conversation']` invokes both).
 *   - Router reconcile intent → `inboxReconcileService.startReconciliation`
 *     with an accessor-derived context, then
 *     `router.completeReconciliation(generation)` on settle — success or
 *     failure, so the router buffer never stalls. The service coalesces
 *     concurrent runs, so an intent that arrives mid-run chains one
 *     follow-up run to guarantee a fresh baseline for its generation.
 *
 * `teardown()` (also bound to `onScopeDispose` when a scope is active)
 * removes the client listener, clears router handlers, resets the router
 * buffer, stops the scheduler, clears state subscriptions / telemetry, and
 * clears the reconcile bridge.
 *
 * All collaborators are injectable so the composable can be unit tested
 * without a live WebSocket, Vuex, or the API layer.
 *
 * @param {{
 *   store?: import('vuex').Store<any>,
 *   client?: import('@/utils/inbox-realtime/inboxRealtimeClient').InboxRealtimeClient,
 *   router?: import('@/utils/inbox-realtime/inboxEventRouter').InboxEventRouter,
 *   mapEvent?: typeof mapInboxEvent,
 *   reconcileService?: Pick<typeof defaultReconcileService, 'setBridge' | 'start' | 'startReconciliation' | 'isReconciliationInFlight' | 'setTelemetry'>,
 *   scheduler?: { start: Function, stop: Function },
 *   telemetry?: object,
 *   showLiveStatus?: boolean,
 *   clock?: { setTimeout: Function, clearTimeout: Function },
 *   index?: { set: (conversationId: any, threadKey: any) => void },
 *   resolveThreadKey?: (record: object) => (string|number|undefined),
 * }} [options]
 * @returns {{
 *   registerStateAccessors: (accessors: InboxRealtimeStateAccessors) => void,
 *   connectionStatus: import('vue').Ref<'live'|'reconnecting'|'hidden'>,
 *   teardown: () => void,
 * }}
 */
export function useInboxRealtimeState(options = {}) {
  const store = options.store ?? useStore();
  const client = options.client ?? defaultClient;
  const router = options.router ?? defaultRouter;
  const mapEvent = options.mapEvent ?? mapInboxEvent;
  const reconcileService = options.reconcileService ?? defaultReconcileService;
  const scheduler = options.scheduler ?? defaultScheduler;
  const index = options.index ?? defaultIndex;
  const resolveThreadKey = options.resolveThreadKey ?? defaultResolveThreadKey;
  const showLiveStatus = options.showLiveStatus ?? REALTIME_STATUS_SHOW_LIVE;
  const clock = options.clock ?? {
    setTimeout: (...args) => setTimeout(...args),
    clearTimeout: (...args) => clearTimeout(...args),
  };

  /** @type {InboxRealtimeStateAccessors|null} */
  let accessors = null;
  /** @type {((frame: object) => void)|null} */
  let messageListener = null;
  /** @type {((snapshot: object) => void)|null} */
  let stateChangeListener = null;
  let wired = false;
  /**
   * Monotonic guard: a reconcile that settles after unwire/teardown (or a flag
   * flip-off) must not flush a superseded router generation.
   */
  let wiringSeq = 0;
  /** @type {object[]} recently dispatched fanout frames (FIFO-bounded). */
  let recentFanoutFrames = [];
  /** @type {ReturnType<typeof setTimeout>|null} */
  let liveHideTimer = null;

  const connectionStatus = ref(InboxRealtimeConnectionStatus.HIDDEN);

  const isEnabled = () =>
    store.getters.featureFlags?.inboxRealtimeEnabled === true;

  const telemetry =
    options.telemetry ??
    createInboxRealtimeTelemetry({
      inboxRealtimeEnabled: isEnabled,
    });

  const isSuperUser = () => store.state.user?.is_super === true;

  function rememberFanoutFrame(frame) {
    recentFanoutFrames.push(frame);
    if (recentFanoutFrames.length > MAX_RECENT_FANOUT_FRAMES) {
      recentFanoutFrames = recentFanoutFrames.slice(-MAX_RECENT_FANOUT_FRAMES);
    }
  }

  function buildStateSnapshot() {
    return {
      threads: accessors?.getThreads?.() ?? {},
      conversation: accessors?.getConversation?.() ?? [],
      unreadKeys: accessors?.getUnreadKeys?.() ?? [],
      unreadThreads: accessors?.getUnreadThreads?.() ?? {},
    };
  }

  function buildMapperContext() {
    const activeThread = accessors?.getActiveThread?.() ?? null;
    return {
      resolveThreadKey,
      openThreadKey:
        activeThread == null ? null : (resolveThreadKey(activeThread) ?? null),
      isSuperUser: isSuperUser(),
      currentUserId: accessors?.getCurrentUserId?.() ?? null,
      currentUser: accessors?.getCurrentUser?.() ?? null,
      telemetry,
    };
  }

  function applyPatch(patch) {
    if (!patch || typeof patch !== 'object' || !accessors) {
      return;
    }

    for (const entry of patch.conversationIdIndex ?? []) {
      index.set(entry?.conversationId, entry?.threadKey);
    }

    if (patch.threads) {
      // Mapper thread patches are partial (only affected keys); merge them
      // into the current map so `setThreads` always receives a complete map.
      accessors.setThreads({
        ...buildStateSnapshot().threads,
        ...patch.threads,
      });
    }
    if (patch.conversation) {
      // New rows (other-tab outbound, inbound) grow the open conversation;
      // status / sent merges keep the same length and must not yank scroll.
      const previousLength = accessors.getConversation?.()?.length ?? 0;
      accessors.setConversation(patch.conversation);
      if (patch.conversation.length > previousLength) {
        const activeThread = accessors.getActiveThread?.() ?? null;
        const threadKey =
          activeThread == null
            ? null
            : (resolveThreadKey(activeThread) ?? null);
        accessors.scrollToBottom?.(threadKey);
      }
    }
    if (patch.unreadKeys) {
      accessors.setUnreadKeys(patch.unreadKeys);
    }
    if (patch.unreadThreads) {
      accessors.setUnreadThreads?.(patch.unreadThreads);
    }
    if (typeof patch.accountUnreadCount === 'number') {
      accessors.setAccountUnreadCount?.(patch.accountUnreadCount);
    }
    // `refetch` is either a single target or an array of targets. An
    // unresolved `message.created`/`message.received` for an open thread asks
    // for both `list` and `conversation` so the open message thread updates
    // without a reload (BTQ1-473), while a `message.sent` attribution refetch
    // stays conversation-only.
    const refetchTargets = Array.isArray(patch.refetch)
      ? patch.refetch
      : patch.refetch != null
        ? [patch.refetch]
        : [];
    if (refetchTargets.includes('list')) {
      accessors.refetchThreads?.();
    }
    if (refetchTargets.includes('conversation')) {
      // Sender-attribution path for other-tab/user outbound sends (T5) and the
      // open-thread mitigation (BTQ1-473): one conversation-scoped GET.
      accessors.refetchOpenConversation?.();
    }
    if (patch.outboundEcho) {
      accessors.onOutboundEcho?.(patch.outboundEcho);
    }
  }

  function handleFanout(frame) {
    if (!accessors) {
      return;
    }
    rememberFanoutFrame(frame);
    applyPatch(mapEvent(buildStateSnapshot(), frame, buildMapperContext()));
  }

  function resolveSelectedThreadKey() {
    const activeThread = accessors?.getActiveThread?.() ?? null;
    return activeThread == null
      ? null
      : (resolveThreadKey(activeThread) ?? null);
  }

  function buildReconcileContext() {
    const activeThread = accessors?.getActiveThread?.() ?? null;
    // Capture the selected-thread key at reconcile start and expose a live
    // getter so mid-flight conversation switches can discard stale open-thread
    // message results (plan §8 F3).
    const selectedThreadKey =
      activeThread == null ? null : (resolveThreadKey(activeThread) ?? null);
    const activeTab = accessors?.getActiveTab?.();
    // Unread-only rows so reconcile can index conversations absent from the
    // active All-tab page (plan §8 F7). Also the baseline for All→Unread
    // list coherence after reconcile (plan §8 F4).
    const unreadThreads = accessors?.getUnreadThreads?.() ?? {};
    // All-list baseline so Unread-tab reconcile can keep overlapping
    // previews coherent (plan §8 F4).
    const threads = accessors?.getThreads?.() ?? {};
    // Pre-reconcile visible-list length for §5.2 delta telemetry
    // (`threads_added` / `threads_updated`). Prefer the active tab's map.
    const listForCount = activeTab === 'unread' ? unreadThreads : threads;
    const threadListCount = Object.keys(listForCount ?? {}).length;
    return {
      activeTab,
      searchQuery: accessors?.getSearchQuery?.(),
      limit: accessors?.getLimit?.(),
      offset: accessors?.getOffset?.(),
      activeThread,
      selectedThreadKey,
      getSelectedThreadKey: resolveSelectedThreadKey,
      conversationLimit: accessors?.getConversationLimit?.(),
      conversationOffset: accessors?.getConversationOffset?.(),
      isInboxUnknownContactThreadsEnabled:
        store.getters.featureFlags?.inboxUnknownContactThreadsEnabled === true,
      unreadThreads,
      threads,
      threadListCount,
      queuedEvents: [...recentFanoutFrames],
    };
  }

  function startReconcile({ reason } = {}) {
    const context = buildReconcileContext();
    const normalizedReason =
      typeof reason === 'string' && reason.length > 0 ? reason : 'subscribed';
    if (typeof reconcileService.start === 'function') {
      return Promise.resolve(
        reconcileService.start({ reason: normalizedReason, context })
      );
    }
    return Promise.resolve(reconcileService.startReconciliation(context));
  }

  function handleReconcileStart(_frame, generation, meta) {
    if (!accessors) {
      return;
    }
    const seq = wiringSeq;
    const flush = () => {
      if (seq === wiringSeq && wired) {
        router.completeReconciliation(generation);
      }
    };
    // Router passes `{ reason: 'subscribed' }` on subscribe reconcile (T5);
    // prefer `start({ reason, context })` when present (T4), else M2 entry.
    const reason =
      typeof meta?.reason === 'string' && meta.reason.length > 0
        ? meta.reason
        : 'subscribed';
    const start = () => startReconcile({ reason });
    // The shared service is not cancellable, so after unwire/teardown this
    // wiring must never launch new REST work: a zombie run could apply stale
    // results through a later wiring's bridge.
    const startIfAlive = () =>
      seq === wiringSeq && wired ? start() : Promise.resolve();
    // The service coalesces concurrent calls onto the in-flight run and drops
    // the newer context. When this intent arrives mid-run, chain a follow-up
    // run so this generation still gets a fresh REST baseline (covering the
    // gap that triggered it) before its buffer flushes.
    const chain = reconcileService.isReconciliationInFlight?.()
      ? start().then(startIfAlive, startIfAlive)
      : start();
    // Flush on success AND failure: a failed REST reconcile must never leave
    // the router buffering fanout events forever (plan §8).
    chain.then(flush, flush);
  }

  /**
   * Bridge passed to the reconcile service, stamped with the wiring
   * generation. The service captures the bridge when a run starts, so a run
   * that outlives its wiring (flag-off, teardown, remount) applies through
   * this inert copy — never through a later wiring's bridge.
   */
  function reconcileBridge(seq) {
    const isAlive = () => seq === wiringSeq;
    return {
      // Live reads for F4 coherence sync so mid-flight patches to the hidden
      // list are not clobbered by a start-of-run snapshot.
      getThreads: () => (isAlive() ? (accessors?.getThreads?.() ?? {}) : {}),
      getUnreadThreads: () =>
        isAlive() ? (accessors?.getUnreadThreads?.() ?? {}) : {},
      // Forward with the same arity the reconcile service used: Conversations
      // treats a second arg as a wholesale replace that resets pagination, so
      // F4 single-arg coherence patches must stay single-arg through the bridge.
      setThreads(...args) {
        if (isAlive()) accessors?.setThreads?.(...args);
      },
      setUnreadThreads(...args) {
        if (isAlive()) accessors?.setUnreadThreads?.(...args);
      },
      setUnreadKeys: (unreadKeys) => {
        if (isAlive()) accessors?.setUnreadKeys?.(unreadKeys);
      },
      // Optional `forThreadKey` (reconcile): selected-thread affinity so a
      // response for A never lands under B after a mid-flight switch (F3).
      setConversation: (conversation, forThreadKey) => {
        if (!isAlive()) return;
        if (forThreadKey != null) {
          const currentKey = resolveSelectedThreadKey();
          if (
            currentKey == null ||
            String(currentKey) !== String(forThreadKey)
          ) {
            return;
          }
        }
        accessors?.setConversation?.(conversation, forThreadKey);
      },
    };
  }

  function clearLiveHideTimer() {
    if (liveHideTimer != null) {
      clock.clearTimeout(liveHideTimer);
      liveHideTimer = null;
    }
  }

  /**
   * Map client `{ state, degraded }` snapshots to chip UX (plan §4 table):
   *   - `degraded: true` (after disconnect grace) → `'reconnecting'`
   *   - `state: 'subscribed'` → `'live'` then `'hidden'` after 3s when
   *     `REALTIME_STATUS_SHOW_LIVE`, else `'hidden'`
   *   - otherwise → `'hidden'` (incl. backoff before grace — flicker mitigation)
   *
   * @param {{ state?: string, degraded?: boolean } | null | undefined} snapshot
   */
  function applyConnectionSnapshot(snapshot) {
    if (!wired || !isEnabled()) {
      return;
    }

    if (snapshot?.degraded === true) {
      clearLiveHideTimer();
      connectionStatus.value = InboxRealtimeConnectionStatus.RECONNECTING;
      return;
    }

    if (snapshot?.state === 'subscribed') {
      clearLiveHideTimer();
      if (showLiveStatus) {
        connectionStatus.value = InboxRealtimeConnectionStatus.LIVE;
        liveHideTimer = clock.setTimeout(() => {
          liveHideTimer = null;
          if (
            wired &&
            connectionStatus.value === InboxRealtimeConnectionStatus.LIVE
          ) {
            connectionStatus.value = InboxRealtimeConnectionStatus.HIDDEN;
          }
        }, REALTIME_STATUS_LIVE_VISIBLE_MS);
      } else {
        connectionStatus.value = InboxRealtimeConnectionStatus.HIDDEN;
      }
      return;
    }

    clearLiveHideTimer();
    connectionStatus.value = InboxRealtimeConnectionStatus.HIDDEN;
  }

  function currentClientSnapshot() {
    return {
      state: client.state,
      degraded: client.isDegraded === true,
      disconnectedAt: client.disconnectedAt ?? null,
    };
  }

  function startScheduler() {
    scheduler.start({
      reconcileFn: (payload) => startReconcile({ reason: payload?.reason }),
      getContext: () => ({
        ...buildReconcileContext(),
        degraded: client.isDegraded === true,
        disconnected: client.disconnectedAt != null,
      }),
      isEnabled: () => isEnabled() && accessors != null && wired,
      onDegradedChange: (listener) => {
        if (typeof client.onStateChange !== 'function') {
          return () => {};
        }
        client.onStateChange(listener);
        // Seed the current snapshot so a mid-wire degraded client arms
        // `pendingDisconnectedRecovery` (resubscribe → disconnected_recovery).
        listener(currentClientSnapshot());
        return () => {
          if (typeof client.offStateChange === 'function') {
            client.offStateChange(listener);
          }
        };
      },
    });
  }

  function stopScheduler() {
    scheduler.stop();
  }

  function wireTelemetry() {
    if (typeof router.setTelemetry === 'function') {
      router.setTelemetry(telemetry);
    }
    if (typeof reconcileService.setTelemetry === 'function') {
      reconcileService.setTelemetry(telemetry);
    }
  }

  function clearTelemetry() {
    if (typeof router.setTelemetry === 'function') {
      router.setTelemetry(null);
    }
    if (typeof reconcileService.setTelemetry === 'function') {
      reconcileService.setTelemetry(null);
    }
  }

  function wire() {
    if (wired || !accessors || !isEnabled()) {
      return;
    }
    wired = true;
    messageListener = (frame) => router.route(frame);
    client.onMessage(messageListener);
    router.setFanoutHandler(handleFanout);
    router.setReconcileStartHandler(handleReconcileStart);
    reconcileService.setBridge(reconcileBridge(wiringSeq));
    wireTelemetry();

    stateChangeListener = (snapshot) => applyConnectionSnapshot(snapshot);
    if (typeof client.onStateChange === 'function') {
      client.onStateChange(stateChangeListener);
      // Seed from the current client snapshot when available.
      applyConnectionSnapshot(currentClientSnapshot());
    }

    startScheduler();
  }

  function unwire() {
    wiringSeq += 1;
    if (!wired) {
      connectionStatus.value = InboxRealtimeConnectionStatus.HIDDEN;
      clearLiveHideTimer();
      return;
    }
    wired = false;
    stopScheduler();
    clearLiveHideTimer();
    connectionStatus.value = InboxRealtimeConnectionStatus.HIDDEN;

    if (stateChangeListener !== null) {
      if (typeof client.offStateChange === 'function') {
        client.offStateChange(stateChangeListener);
      }
      stateChangeListener = null;
    }
    if (messageListener !== null) {
      client.offMessage(messageListener);
      messageListener = null;
    }
    router.setFanoutHandler(null);
    router.setReconcileStartHandler(null);
    router.reset();
    reconcileService.setBridge(null);
    clearTelemetry();
    recentFanoutFrames = [];
  }

  /**
   * Register (or replace) the component state accessors. While the
   * `inboxRealtimeEnabled` flag is not strictly `true` this is a strict no-op:
   * no client listener is attached and no accessor is ever invoked. Wiring
   * activates if the flag later turns on (ConfigCat resolves async) and
   * re-registration while wired never attaches a duplicate listener.
   *
   * @param {InboxRealtimeStateAccessors} nextAccessors
   */
  function registerStateAccessors(nextAccessors) {
    accessors =
      nextAccessors && typeof nextAccessors === 'object' ? nextAccessors : null;
    wire();
  }

  const stopFlagWatch = watch(
    () => isEnabled(),
    (enabled) => {
      if (enabled) {
        wire();
      } else {
        // M3/M4 pattern: flag off mid-session stops scheduler, client state
        // subscriptions, and telemetry emission (facade gate + clear hooks).
        unwire();
      }
    }
  );

  function teardown() {
    stopFlagWatch();
    unwire();
    accessors = null;
  }

  if (getCurrentScope()) {
    onScopeDispose(teardown);
  }

  return { registerStateAccessors, connectionStatus, teardown };
}

export default useInboxRealtimeState;
