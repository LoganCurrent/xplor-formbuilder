import {
  findMessageIndexByMessageId,
  insertMessageByCreatedAt,
  PENDING_PLACEHOLDER_ID_PREFIX,
  sortConversationByCreatedAt,
} from '@/utils/inbox-realtime/inboxStateMapper';
import { shouldApplyStatusUpdate } from '@/utils/inbox-realtime/messageStatusRank';

/** Missed-event safety window before one targeted conversation-page fetch (never a list refetch). */
export const OPTIMISTIC_SEND_ECHO_TIMEOUT_MS = 30000;

/** Clock-skew allowance for echo-vs-send timestamp comparison. */
const ECHO_TIMESTAMP_SKEW_MS = 5000;

const isBlank = (value) => value == null || !String(value).trim();

const snapshotPreview = (preview) =>
  preview ? { body: preview.body, created_at: preview.created_at } : null;

function isWithinSkew(echoCreatedAt, sendCreatedAt) {
  if (echoCreatedAt == null || sendCreatedAt == null) return false;
  const echoTime = new Date(echoCreatedAt).getTime();
  const sendTime = new Date(sendCreatedAt).getTime();
  if (Number.isNaN(echoTime) || Number.isNaN(sendTime)) return false;
  return echoTime >= sendTime - ECHO_TIMESTAMP_SKEW_MS;
}

/**
 * Strict ordering for historical page rows: a row created before the send
 * cannot be its echo. Live echoes tolerate skew because event ordering and
 * clock drift can legitimately place a fresh echo slightly earlier.
 */
function isAtOrAfter(timestamp, reference) {
  if (timestamp == null || reference == null) return false;
  const time = new Date(timestamp).getTime();
  const ref = new Date(reference).getTime();
  if (Number.isNaN(time) || Number.isNaN(ref)) return false;
  return time >= ref;
}

/** @returns {boolean} whether a pending flag was cleared */
function clearPendingIn(conversation, messageId) {
  const index = findMessageIndexByMessageId(conversation, messageId);
  if (index === -1 || !conversation[index]?.pending) return false;
  conversation[index] = { ...conversation[index] };
  delete conversation[index].pending;
  return true;
}

/**
 * Merge a server page row over the local copy with the same status guard the
 * mapper applies to realtime events: a stale fetch must never regress a
 * status that a newer socket event already advanced.
 */
function mergeServerMessage(existing, incoming) {
  const fields = { ...incoming };
  if (
    fields.status !== undefined &&
    !shouldApplyStatusUpdate(existing.status, fields.status)
  ) {
    delete fields.status;
    delete fields.delivered_at;
    delete fields.failed_at;
    delete fields.retryable;
  }
  return { ...existing, ...fields };
}

/**
 * Optimistic send lifecycle (T4, plan §1/§4) as a registry-driven state
 * machine — one record per in-flight send, so every decision (placeholder
 * insert, re-key, echo correlation, missed-event safety, failure recovery)
 * is driven by explicit per-send state, not conversation/list scanning:
 *
 *   awaiting-post ──POST ok + message_id──▶ confirmed ──echo / safety──▶ settled
 *   awaiting-post ──POST ok, no message_id─▶ settled (legacy refetch ran)
 *   awaiting-post ──POST rejects───────────▶ settled (recovery / silent success)
 *
 * Echo correlation is deterministic: exact adoption (`adoptedPendingId` from
 * the mapper) > confirmed `message_id` > oldest matching still-awaiting send
 * (FIFO). All environment touches go through the deps adapter.
 */
export class OptimisticSendService {
  /**
   * @param {{
   *   sendContactMessage: (payload: object) => Promise<object>,
   *   getOpenThreadKey: () => (string|number|null|undefined),
   *   getConversation: () => object[],
   *   setConversation: (conversation: object[]) => void,
   *   getThreads: () => Record<string, object>,
   *   setThreads: (threads: Record<string, object>) => void,
   *   getUnreadThreads: () => Record<string, object>,
   *   setUnreadThreads: (threads: Record<string, object>) => void,
   *   getComposerBody: () => (string|null|undefined),
   *   setComposerBody: (body: string) => void,
   *   getDraft: (contactId: string|number) => (string|null|undefined),
   *   setDraft: (contactId: string|number, body: string) => void,
   *   clearDraft: (contactId: string|number) => void,
   *   getCurrentUser: () => object,
   *   getThread: (threadKey: string|number) => (object|null|undefined),
   *   fetchConversationPage: (thread: object) => Promise<object>,
   *   onLegacySuccess: () => (Promise<void>|void),
   *   notify: (toast: {type: string, message: any}) => void,
   *   scrollToBottom: (threadKey: string|number|null|undefined) => void,
   *   now?: () => string,
   *   randomId?: () => string,
   *   setTimer?: (fn: () => void, ms: number) => any,
   *   clearTimer?: (id: any) => void,
   *   echoTimeoutMs?: number,
   * }} deps
   */
  constructor(deps) {
    this.deps = deps;
    this.now = deps.now ?? (() => new Date().toISOString());
    this.randomId = deps.randomId ?? (() => crypto.randomUUID());
    this.setTimer = deps.setTimer ?? setTimeout;
    this.clearTimer = deps.clearTimer ?? clearTimeout;
    this.echoTimeoutMs = deps.echoTimeoutMs ?? OPTIMISTIC_SEND_ECHO_TIMEOUT_MS;

    /** @type {Map<string, object>} pendingId → send record */
    this.registry = new Map();

    /** threadKey → accumulated failure restore (`{bodies, text}`) */
    this.failureRestores = new Map();
  }

  send({ payload, bodyText, contactId, threadKey }) {
    const { deps } = this;
    const pendingId = `${PENDING_PLACEHOLDER_ID_PREFIX}${this.randomId()}`;
    const createdAt = this.now();
    const record = {
      pendingId,
      threadKey: threadKey ?? null,
      contactId: contactId ?? null,
      bodyText,
      createdAt,
      previousPreviews: {
        all: snapshotPreview(deps.getThreads()?.[threadKey]),
        unread: snapshotPreview(deps.getUnreadThreads()?.[threadKey]),
      },
      messageId: null,
      echoed: false,
      state: 'awaiting-post',
      echoTimer: null,
    };
    this.registry.set(pendingId, record);

    deps.setConversation(
      insertMessageByCreatedAt(
        deps.getConversation(),
        this.buildOutboundRow({
          id: pendingId,
          bodyText,
          createdAt,
          pending: true,
        })
      )
    );
    deps.setComposerBody('');
    if (contactId != null) {
      deps.clearDraft(contactId);
    }
    // A new send consumes the composer: any failure restore tracked for this
    // thread is stale from here on.
    this.failureRestores.delete(record.threadKey);
    const preview = { body: bodyText, created_at: createdAt };
    this.patchPreview('all', record, preview);
    this.patchPreview('unread', record, preview);
    deps.scrollToBottom(record.threadKey);

    return Promise.resolve()
      .then(() => deps.sendContactMessage(payload))
      .then(
        (response) => this.handlePostSuccess(record, response),
        (err) => this.handlePostFailure(record, err)
      );
  }

  handleOutboundEcho(echo) {
    if (echo == null || typeof echo !== 'object') return;

    // The mapper's adoption report is authoritative: hit or miss, the echo
    // belongs to that send alone. A stale adoption (send already settled)
    // must never fall through to FIFO and claim a different send's echo.
    if (echo.adoptedPendingId != null) {
      const adopted = this.registry.get(String(echo.adoptedPendingId));
      if (adopted) {
        this.markEchoed(adopted, echo.messageId);
      }
      return;
    }

    // Confirmed sends are keyed by their real message_id.
    if (echo.messageId != null) {
      const confirmed = this.findByMessageId(echo.messageId);
      if (confirmed) {
        this.markEchoed(confirmed, echo.messageId);
        return;
      }
    }

    // FIFO attribution needs strong signals — a sparse echo (no body or no
    // timestamp) must not claim an arbitrary awaiting send; the missed-event
    // safety reconciles instead. Settled sends were excluded above, so a
    // different send's echo can never be claimed twice.
    if (echo.type !== 'created' || echo.body == null || echo.createdAt == null)
      return;
    const candidate = this.oldestAwaitingMatch(echo);
    if (candidate) {
      this.markEchoed(candidate, echo.messageId);
    }
  }

  dispose() {
    for (const record of this.registry.values()) {
      this.clearEchoSafety(record);
    }
    this.registry.clear();
    this.failureRestores.clear();
  }

  async handlePostSuccess(record, response) {
    const { deps } = this;
    // Realtime optimistic send: the pending → confirmed bubble is the user
    // feedback. Do not toast success here (legacy Conversations.vue path
    // keeps its own toast when inboxRealtimeEnabled is off). Errors still
    // notify via handlePostFailure.

    const messageId = response?.message_id;
    if (messageId == null || messageId === '') {
      // T2 not deployed / legacy response — exact pre-flag success path. A
      // failed refetch must not fail the send: the server already accepted.
      // Clear the optimistic pending flag first so a failed refetch never
      // leaves the accepted send looking in-flight forever.
      if (this.isOpenThread(record.threadKey)) {
        this.clearPendingRow(record.pendingId);
      }
      this.settle(record);
      try {
        await deps.onLegacySuccess();
      } catch {
        // Legacy path treats refetch errors independently of the send.
      }
      return;
    }

    // The echo's id is authoritative once adoption already rendered it.
    if (record.messageId == null) {
      record.messageId = messageId;
    }
    record.state = 'confirmed';

    // Only mutate the open conversation while it is still the send target.
    if (!this.isOpenThread(record.threadKey)) {
      this.settle(record);
      return;
    }
    // The echo already won: the real row is rendered and there is nothing to
    // re-key. Mapper adoption re-keyed the row to the real id and its merge
    // may have preserved `pending` — clear it there; a FIFO append instead
    // leaves the pending placeholder behind — drop it.
    if (record.echoed) {
      this.clearPendingRow(record.messageId);
      this.removePlaceholder(record.pendingId);
      this.settle(record);
      return;
    }

    const conversation = deps.getConversation() ?? [];
    const placeholderPresent =
      findMessageIndexByMessageId(conversation, record.pendingId) !== -1;
    const realPresent =
      findMessageIndexByMessageId(conversation, record.messageId) !== -1;

    if (placeholderPresent) {
      this.rekeyPlaceholder(record);
      this.scheduleEchoSafety(record);
      return;
    }

    if (!realPresent) {
      // Placeholder wiped before re-key (thread round-trip / reconcile):
      // seed the real id locally, then reconcile immediately instead of
      // waiting out the missed-event window.
      const seed = this.buildOutboundRow({
        id: record.messageId,
        bodyText: record.bodyText,
        createdAt: record.createdAt,
        pending: true,
        status: 'created',
      });
      deps.setConversation(
        insertMessageByCreatedAt(deps.getConversation(), seed)
      );
      await this.runEchoSafety(record);
      return;
    }

    // A refetch already delivered the real row.
    this.settle(record);
  }

  handlePostFailure(record, err) {
    // The server accepted the send but the HTTP response was lost: an echo
    // already proved acceptance. Never restore the draft or show an error —
    // that nudges the user into a duplicate send.
    if (record.echoed) {
      if (this.isOpenThread(record.threadKey)) {
        // Same re-key race as the success path: clear the adopted row's
        // pending flag and drop any FIFO leftover placeholder.
        this.clearPendingRow(record.messageId);
        this.removePlaceholder(record.pendingId);
      }
      this.settle(record);
      return;
    }

    const onSendThread = this.isOpenThread(record.threadKey);
    if (onSendThread) {
      this.removePlaceholder(record.pendingId);
    }
    this.restoreFailedText(record, onSendThread);
    this.revertPreviewsIfStillOptimistic(record);
    this.chainPreviousPreviews(record);
    this.deps.notify({ type: 'error', message: err });
    this.settle(record);
  }

  settle(record) {
    this.clearEchoSafety(record);
    this.registry.delete(record.pendingId);
  }

  markEchoed(record, messageId) {
    record.echoed = true;
    if (record.messageId == null && messageId != null) {
      record.messageId = messageId;
    }
    // A confirmed send that got its echo is fully settled — the mapper's
    // merge preserves `pending`, so clear it here or the row keeps showing
    // as in-flight; settling also cancels the missed-event safety.
    // Awaiting-post records stay registered: the POST-settle handler needs
    // `echoed` to decide the outcome.
    if (record.state === 'confirmed') {
      if (this.isOpenThread(record.threadKey)) {
        this.clearPendingRow(record.messageId);
      }
      this.settle(record);
    }
  }

  findByMessageId(messageId) {
    for (const record of this.registry.values()) {
      if (
        record.messageId != null &&
        String(record.messageId) === String(messageId)
      ) {
        return record;
      }
    }
    return null;
  }

  oldestAwaitingMatch(echo, strictAfter = false) {
    let best = null;
    for (const record of this.registry.values()) {
      if (record.state !== 'awaiting-post' || record.echoed) continue;
      if (record.threadKey == null || echo.threadKey == null) continue;
      if (String(record.threadKey) !== String(echo.threadKey)) continue;
      if (echo.body != null && record.bodyText !== echo.body) continue;
      const inWindow = strictAfter
        ? isAtOrAfter(echo.createdAt, record.createdAt)
        : isWithinSkew(echo.createdAt, record.createdAt);
      if (!inWindow) continue;
      if (best == null || record.createdAt < best.createdAt) {
        best = record;
      }
    }
    return best;
  }

  scheduleEchoSafety(record) {
    this.clearEchoSafety(record);
    record.echoTimer = this.setTimer(() => {
      record.echoTimer = null;
      void this.runEchoSafety(record);
    }, this.echoTimeoutMs);
  }

  clearEchoSafety(record) {
    if (record.echoTimer != null) {
      this.clearTimer(record.echoTimer);
      record.echoTimer = null;
    }
  }

  /**
   * No echo cleared `pending` within the safety window: fetch the latest
   * conversation page only (never the list) and reconcile. Thread-affine
   * before AND after the await — a mid-fetch switch must not merge another
   * contact's messages into the newly open conversation. Off-thread sends
   * settle like they do in handlePostSuccess: with nothing local to
   * reconcile, the registry entry must not leak until dispose.
   */
  async runEchoSafety(record) {
    const { deps } = this;
    if (!this.isOpenThread(record.threadKey)) {
      this.settle(record);
      return;
    }

    const index = findMessageIndexByMessageId(
      deps.getConversation(),
      record.messageId
    );
    if (index !== -1 && !deps.getConversation()[index]?.pending) {
      this.settle(record);
      return;
    }

    const thread = deps.getThread(record.threadKey);
    if (thread) {
      try {
        const response = await deps.fetchConversationPage(thread);
        // A late echo settled the send during the await: the echo path
        // already reconciled, and merging the stale page could regress
        // newer realtime fields.
        if (!this.registry.has(record.pendingId)) return;
        if (!this.isOpenThread(record.threadKey)) {
          this.settle(record);
          return;
        }

        const serverMessages = response?.conversation || [];
        let conversation = [...(deps.getConversation() ?? [])];
        for (const serverMsg of serverMessages) {
          const serverId = serverMsg.message_id ?? serverMsg._id;
          if (serverId == null) continue;
          let existingIdx = findMessageIndexByMessageId(conversation, serverId);
          // A page row for a sibling in-flight send is that send's echo: the
          // page proves acceptance, so a later lost response stays a silent
          // success instead of running failure recovery and pushing a
          // duplicate send. Page rows are historical, unlike live created
          // events, so correlation is stricter: exact message_id for
          // confirmed sends, and only a NEW row no older than the send for
          // awaiting ones — an older or already-rendered same-body row
          // belongs to an earlier send and must never fake this echo.
          const inFlight =
            this.findByMessageId(serverId) ??
            (existingIdx === -1 && serverMsg.body != null
              ? this.oldestAwaitingMatch(
                  {
                    threadKey: record.threadKey,
                    body: serverMsg.body,
                    createdAt: serverMsg.created_at,
                  },
                  true
                )
              : null);
          if (inFlight) {
            this.markEchoed(inFlight, serverId);
            if (inFlight.state === 'awaiting-post') {
              // The server row now renders the sibling's message: drop its
              // pending placeholder too, or the thread shows two same-body
              // bubbles until the sibling POST settles.
              const placeholderIdx = findMessageIndexByMessageId(
                conversation,
                inFlight.pendingId
              );
              if (placeholderIdx !== -1) {
                conversation.splice(placeholderIdx, 1);
                // The splice shifts later indexes — re-resolve the server
                // row's position before merging into it.
                existingIdx = findMessageIndexByMessageId(
                  conversation,
                  serverId
                );
              }
            }
          }
          if (existingIdx === -1) {
            conversation = insertMessageByCreatedAt(conversation, serverMsg);
          } else {
            conversation[existingIdx] = mergeServerMessage(
              conversation[existingIdx],
              serverMsg
            );
            delete conversation[existingIdx].pending;
          }
        }
        conversation = sortConversationByCreatedAt(conversation);
        clearPendingIn(conversation, record.messageId);
        deps.setConversation(conversation);
        this.settle(record);
        return;
      } catch {
        // Fall through to the local pending clear — never a list refetch.
        if (!this.isOpenThread(record.threadKey)) {
          this.settle(record);
          return;
        }
      }
    }

    const conversation = [...(deps.getConversation() ?? [])];
    if (clearPendingIn(conversation, record.messageId)) {
      deps.setConversation(conversation);
    }
    this.settle(record);
  }

  /** Atomically re-key the pending placeholder to the real `message_id`. */
  rekeyPlaceholder(record) {
    const conversation = [...(this.deps.getConversation() ?? [])];
    const pendingIndex = findMessageIndexByMessageId(
      conversation,
      record.pendingId
    );
    if (pendingIndex === -1) return;

    const existingIndex = findMessageIndexByMessageId(
      conversation,
      record.messageId
    );
    if (existingIndex !== -1 && existingIndex !== pendingIndex) {
      // An event copy won the race — merge placeholder fields into it and
      // drop the pending duplicate.
      const pending = conversation[pendingIndex];
      const existing = conversation[existingIndex];
      conversation[existingIndex] = {
        ...pending,
        ...existing,
        _id: existing._id ?? record.messageId,
        message_id: record.messageId,
        status: existing.status ?? 'created',
      };
      delete conversation[existingIndex].pending;
      conversation.splice(pendingIndex, 1);
    } else {
      conversation[pendingIndex] = {
        ...conversation[pendingIndex],
        _id: record.messageId,
        message_id: record.messageId,
        status: 'created',
        pending: true,
      };
    }
    this.deps.setConversation(conversation);
  }

  /**
   * Restore the failed body for a retry. Each target (the composer while the
   * send thread is open, the per-contact draft) is written only when blank
   * or when it still holds this thread's own earlier failure restore, so
   * newer typing is never clobbered — and concurrent failed sends on one
   * thread accumulate in send order instead of dropping the later body.
   */
  restoreFailedText(record, onSendThread) {
    const { deps } = this;
    const tracked = this.failureRestores.get(record.threadKey) ?? null;
    const composerBody = onSendThread ? deps.getComposerBody() : null;
    const draft =
      record.contactId != null ? deps.getDraft(record.contactId) : null;
    const composerTarget =
      onSendThread && (isBlank(composerBody) || composerBody === tracked?.text);
    const draftTarget =
      record.contactId != null && (isBlank(draft) || draft === tracked?.text);

    if (!composerTarget && !draftTarget) {
      // The user took over both targets while the POST was in flight.
      this.failureRestores.delete(record.threadKey);
      return;
    }

    const bodies = [...(tracked?.bodies ?? []), record].sort((a, b) =>
      a.createdAt === b.createdAt ? 0 : a.createdAt < b.createdAt ? -1 : 1
    );
    const text = bodies.map((r) => r.bodyText).join('\n');
    this.failureRestores.set(record.threadKey, { bodies, text });

    if (composerTarget) {
      deps.setComposerBody(text);
    }
    if (draftTarget) {
      deps.setDraft(record.contactId, text);
    }
  }

  /**
   * Roll back list previews still holding this send's exact optimistic write
   * (a later send/update may have moved either list forward). All/Unread are
   * checked independently — the two lists can drift apart.
   */
  revertPreviewsIfStillOptimistic(record) {
    for (const listKey of ['all', 'unread']) {
      const previous = record.previousPreviews[listKey];
      const get =
        listKey === 'all' ? this.deps.getThreads : this.deps.getUnreadThreads;
      const current = get()?.[record.threadKey];
      const stillOptimistic =
        previous != null &&
        current != null &&
        current.body === record.bodyText &&
        current.created_at === record.createdAt;
      if (stillOptimistic) {
        this.patchPreview(listKey, record, {
          body: previous.body,
          created_at: previous.created_at,
        });
      }
    }
  }

  /**
   * Later in-flight sends on the same thread snapshot this send's optimistic
   * preview as their "previous". Re-point those snapshots to the true prior
   * preview so a later rollback cannot resurrect this failed send's write.
   */
  chainPreviousPreviews(record) {
    for (const other of this.registry.values()) {
      if (other === record) continue;
      if (String(other.threadKey) !== String(record.threadKey)) continue;
      for (const listKey of ['all', 'unread']) {
        const previous = other.previousPreviews[listKey];
        if (
          previous != null &&
          previous.body === record.bodyText &&
          previous.created_at === record.createdAt
        ) {
          other.previousPreviews[listKey] = record.previousPreviews[listKey];
        }
      }
    }
  }

  patchPreview(listKey, record, fields) {
    const { deps } = this;
    const get = listKey === 'all' ? deps.getThreads : deps.getUnreadThreads;
    const set = listKey === 'all' ? deps.setThreads : deps.setUnreadThreads;
    const { threadKey } = record;
    if (threadKey == null || !get()?.[threadKey]) return;
    set({ ...get(), [threadKey]: { ...get()[threadKey], ...fields } });
  }

  // Outbound bubbles omit `from` (inbound rows set it).
  buildOutboundRow({ id, bodyText, createdAt, pending, status }) {
    const user = this.deps.getCurrentUser() || {};
    return {
      _id: id,
      message_id: id,
      body: bodyText,
      created_at: createdAt,
      ...(pending ? { pending: true } : {}),
      ...(status != null ? { status } : {}),
      sent_user: {
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        uuid: user.uuid,
      },
    };
  }

  isOpenThread(threadKey) {
    return (
      threadKey != null &&
      String(this.deps.getOpenThreadKey()) === String(threadKey)
    );
  }

  removePlaceholder(pendingId) {
    const conversation = this.deps.getConversation() ?? [];
    const index = findMessageIndexByMessageId(conversation, pendingId);
    if (index === -1) return;
    const next = [...conversation];
    next.splice(index, 1);
    this.deps.setConversation(next);
  }

  /** Clear the local pending flag so an accepted send never lingers as in-flight. */
  clearPendingRow(messageId) {
    const conversation = [...(this.deps.getConversation() ?? [])];
    if (clearPendingIn(conversation, messageId)) {
      this.deps.setConversation(conversation);
    }
  }
}

export default OptimisticSendService;
