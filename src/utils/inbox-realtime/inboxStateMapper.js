import * as conversationIdIndex from '@/utils/inbox-realtime/conversationIdIndex';
import { getFanoutReceivedAt } from '@/utils/inbox-realtime/fanoutReceiveTime';
import { inboxRealtimeTelemetry as defaultTelemetry } from '@/utils/inbox-realtime/inboxRealtimeTelemetry';
import { shouldApplyStatusUpdate } from '@/utils/inbox-realtime/messageStatusRank';

/**
 * Maximum allowed drift between the authoritative account-level `unread_count`
 * hint and the locally derived unread aggregate before we distrust the local
 * thread list and request a full list refetch (plan §5.2).
 *
 * @type {number}
 */
export const DEFAULT_UNREAD_COUNT_TOLERANCE = 0;

/**
 * Status implied by fanout frame `type` for outbound message events.
 * Upstream `data.message_status` is forced to `'created'` and must not be trusted.
 *
 * @readonly
 * @type {Readonly<Record<string, string>>}
 */
const STATUS_FROM_EVENT_TYPE = Object.freeze({
  'message.created': 'message-created',
  'message.sent': 'sent',
});

/**
 * Extract and normalize a fanout event's payload into the canonical shape
 * handlers already consume (plan §4 / §5.2).
 *
 * Accepts nested `payload` (legacy/tests), nested `data` (live WS envelope),
 * or a flat frame. Normalizes realtime field names:
 *   - `body_preview` → `body`
 *   - `provider_message_id` → `sid` + `provider_sid`
 *   - `data.created_at` preferred; envelope `occurred_at` → `created_at` / `sent_at` fallback
 *   - status from frame `type` for `message.created` / `message.sent`
 *   - `message_status` / `delivery_datetime` for `message.status_updated`
 *
 * @param {object} event
 * @returns {object}
 */
export function getEventPayload(event) {
  if (event == null || typeof event !== 'object') {
    return {};
  }

  const raw = event.payload ?? event.data ?? event;
  if (raw == null || typeof raw !== 'object') {
    return {};
  }

  const normalized = { ...raw };

  if (normalized.body == null && normalized.body_preview != null) {
    normalized.body = normalized.body_preview;
  }

  if (normalized.provider_message_id != null) {
    if (normalized.sid == null) {
      normalized.sid = normalized.provider_message_id;
    }
    if (normalized.provider_sid == null) {
      normalized.provider_sid = normalized.provider_message_id;
    }
  }

  // Prefer authoritative DB `created_at` from fanout `data`. Only fall back to
  // envelope publish-time `occurred_at` when the source event omitted it.
  if (event.occurred_at != null) {
    if (normalized.created_at == null) {
      normalized.created_at = event.occurred_at;
    }
    if (normalized.sent_at == null) {
      normalized.sent_at = event.occurred_at;
    }
  }

  const statusFromType = STATUS_FROM_EVENT_TYPE[event.type];
  if (statusFromType != null) {
    // Never trust upstream `message_status` (forced to `'created'`).
    delete normalized.message_status;
    normalized.status = statusFromType;
  } else if (event.type === 'message.status_updated') {
    // Live WS contract uses `message_status` + `delivery_datetime` (not
    // `status` / `delivered_at`). Promote into the UI's canonical fields.
    if (normalized.status == null && normalized.message_status != null) {
      normalized.status = normalized.message_status;
    }
    delete normalized.message_status;
    if (normalized.updated_at == null && normalized.delivery_datetime != null) {
      normalized.updated_at = normalized.delivery_datetime;
    }
  }

  return normalized;
}

function contactIdsMatch(a, b) {
  return a != null && b != null && String(a) === String(b);
}

/** @param {Record<string, object>|undefined|null} threads @param {string|number|undefined|null} contactId */
export function findThreadKeyByContactId(threads, contactId) {
  if (contactId == null || !threads) return undefined;
  for (const [key, thread] of Object.entries(threads)) {
    if (contactIdsMatch(thread?.contact_id, contactId)) return key;
  }
  return undefined;
}

function countThreadsByContactId(threads, contactId) {
  if (contactId == null || !threads) return 0;
  let count = 0;
  for (const thread of Object.values(threads)) {
    if (contactIdsMatch(thread?.contact_id, contactId)) count++;
  }
  return count;
}

function isLikelyKnownContactId(contactId) {
  if (contactId == null) return false;
  if (typeof contactId === 'number') return true;
  return /^\d+$/.test(String(contactId));
}

function threadPhoneKeys(thread) {
  const keys = [];
  if (thread?.to != null) keys.push(String(thread.to));
  if (thread?.from != null && !keys.includes(String(thread.from))) {
    keys.push(String(thread.from));
  }
  return keys;
}

function phoneMatchesThread(thread, phone) {
  if (phone == null || !thread) return false;
  const normalized = String(phone);
  return threadPhoneKeys(thread).some((key) => key === normalized);
}

/**
 * Threads visible to live-event routing: All-list plus Unread-only entries.
 * `state.threads` wins on key collision (plan §8 F7).
 *
 * @param {object} state
 * @returns {Record<string, object>}
 */
function resolvableThreads(state) {
  return {
    ...(state.unreadThreads ?? {}),
    ...(state.threads ?? {}),
  };
}

/** Phone wins over shared sentinel contact_id. */
export function resolveThreadKeyForPayload(state, payload, resolveThreadKey) {
  const threads = resolvableThreads(state);
  if (payload.to != null) return payload.to;
  if (payload.from != null && threads[payload.from]) return payload.from;

  const key = resolveThreadKey(payload);
  if (key != null && threads[key]) return key;

  const byContact = findThreadKeyByContactId(threads, payload.contact_id);
  const contactThreadCount = countThreadsByContactId(
    threads,
    payload.contact_id
  );

  const preferUnknownPhone = (phone) => {
    if (phone == null || threads[phone]) return undefined;
    if (byContact == null) return phone;
    if (contactThreadCount > 1) return phone;
    if (
      !phoneMatchesThread(threads[byContact], phone) &&
      !isLikelyKnownContactId(payload.contact_id)
    ) {
      return phone;
    }
    return undefined;
  };

  const fromKey = preferUnknownPhone(payload.from);
  if (fromKey != null) return fromKey;

  if (key != null && key !== payload.from && key !== payload.contact_id) {
    const resolvedKey = preferUnknownPhone(key);
    if (resolvedKey != null) return resolvedKey;
  }

  // Session index before contact_id: All + Unread may share a contact under
  // different keys, and findThreadKeyByContactId is first-match (plan §8 F7).
  if (payload.conversation_id != null) {
    const indexed = conversationIdIndex.get(payload.conversation_id);
    if (indexed != null && threads[indexed]) return indexed;
  }

  if (byContact != null) return byContact;

  return undefined;
}

/** @param {object[]|undefined|null} conversation @param {string|number|undefined|null} messageId */
export function findMessageIndexByMessageId(conversation, messageId) {
  if (messageId == null || !Array.isArray(conversation)) return -1;
  return conversation.findIndex(
    (message) =>
      contactIdsMatch(message?.message_id, messageId) ||
      contactIdsMatch(message?._id, messageId) ||
      contactIdsMatch(message?.uuid, messageId)
  );
}

function conversationIndexEntry(state, payload, resolveThreadKey) {
  if (payload.conversation_id == null) return undefined;
  const threadKey = resolveThreadKeyForPayload(
    state,
    payload,
    resolveThreadKey
  );
  return threadKey == null
    ? undefined
    : { conversationId: payload.conversation_id, threadKey };
}

function pickDefined(fields) {
  const picked = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) picked[key] = value;
  }
  return picked;
}

function mergeMessage(existing, incoming) {
  const merged = { ...existing, ...incoming };
  for (const key of Object.keys(incoming)) {
    if (incoming[key] === undefined) delete merged[key];
  }
  return merged;
}

/**
 * Merge incoming fields over an existing message without regressing a more
 * final delivery status (same guard realtime handlers and REST merges use).
 *
 * @param {object} existing
 * @param {object} incoming
 * @returns {object}
 */
export function mergeWithStatusGuard(existing, incoming) {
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
  return mergeMessage(existing, fields);
}

/**
 * BrandBot REST often emits naive `YYYY-MM-DD HH:mm:ss` wall-clock UTC strings
 * (no `Z`/offset). Browsers parse those as local time, which skews ordering
 * against ISO-Z fanout timestamps. Treat timezone-less datetimes as UTC.
 *
 * @param {unknown} value
 * @returns {number}
 */
export function parseMessageCreatedAtMs(value) {
  if (value == null) return Number.POSITIVE_INFINITY;
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
  }
  if (typeof value !== 'string') {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
  }

  const trimmed = value.trim();
  if (!trimmed) return Number.POSITIVE_INFINITY;

  const naiveMatch = trimmed.match(
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2}(?:\.\d+)?)$/
  );
  const normalized = naiveMatch
    ? `${naiveMatch[1]}T${naiveMatch[2]}Z`
    : trimmed;
  const time = new Date(normalized).getTime();
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

function messageTimestamp(message) {
  return parseMessageCreatedAtMs(message?.created_at);
}

/**
 * Sort a conversation array by `created_at` ascending (oldest → newest).
 * Stable for equal timestamps. Exported so REST merge paths can re-order
 * after in-place field updates.
 *
 * @param {object[]|undefined|null} conversation
 * @returns {object[]}
 */
export function sortConversationByCreatedAt(conversation) {
  return [...(conversation ?? [])].sort((left, right) => {
    const leftTime = messageTimestamp(left);
    const rightTime = messageTimestamp(right);
    if (leftTime === rightTime) return 0;
    return leftTime < rightTime ? -1 : 1;
  });
}

/**
 * Insert a message into a conversation array ordered by `created_at`
 * ascending (the same ordering the open-conversation UI and fanout handlers
 * use). Exported for the optimistic-send service (T4).
 *
 * @param {object[]|undefined|null} conversation
 * @param {object} message
 * @returns {object[]}
 */
export function insertMessageByCreatedAt(conversation, message) {
  const next = [...(conversation ?? [])];
  const insertAt = next.findIndex(
    (existing) => messageTimestamp(message) < messageTimestamp(existing)
  );
  if (insertAt === -1) {
    next.push(message);
  } else {
    next.splice(insertAt, 0, message);
  }
  return next;
}

function buildMessage(payload, { inbound = false, threadKey, thread } = {}) {
  const message = pickDefined({
    message_id: payload.message_id,
    _id: payload._id ?? payload.uuid ?? payload.message_id,
    uuid: payload.uuid ?? payload._id,
    body: payload.body,
    to: payload.to,
    created_at: payload.created_at,
    delivered_at: payload.delivered_at,
    failed_at: payload.failed_at,
    status: payload.status,
    sid: payload.sid,
    provider_sid: payload.provider_sid,
    retryable: payload.retryable,
    sent_at: payload.sent_at,
    sent_user: payload.sent_user,
    campaign: payload.campaign,
    original_message_sid: payload.original_message_sid,
  });

  if (inbound) {
    if (message.from == null) {
      message.from = payload.from ?? thread?.from ?? thread?.to ?? threadKey;
    }
  } else {
    delete message.from;
  }

  return message;
}

function applyStatusTimestamps(message, status) {
  const normalized = String(status ?? '').toLowerCase();
  const next = { ...message, status };
  if (normalized === 'delivered') {
    next.delivered_at = message.delivered_at ?? message.updated_at ?? null;
    next.failed_at = null;
    next.retryable = false;
  } else if (normalized === 'failed' || normalized === 'undelivered') {
    next.failed_at = message.failed_at ?? message.updated_at ?? null;
    next.delivered_at = null;
    next.retryable = message.retryable ?? true;
  }
  return next;
}

function eventTimestamp(event, payload) {
  return (
    payload.updated_at ??
    payload.timestamp ??
    event?.timestamp ??
    event?.occurred_at
  );
}

function isNewerPreview(incomingAt, existingAt) {
  if (!incomingAt) return true;
  if (!existingAt) return true;
  return (
    parseMessageCreatedAtMs(incomingAt) >= parseMessageCreatedAtMs(existingAt)
  );
}

function mergeThreadPreview(existing, payload) {
  if (!isNewerPreview(payload.created_at, existing.created_at)) {
    return { ...existing };
  }
  return {
    ...existing,
    body: payload.body ?? existing.body,
    created_at: payload.created_at ?? existing.created_at,
  };
}

function clearUnreadForThread(state, patch, threadKey) {
  const key = String(threadKey);
  const unreadKeys = state.unreadKeys ?? [];
  if (unreadKeys.some((entry) => String(entry) === key)) {
    patch.unreadKeys = unreadKeys.filter((entry) => String(entry) !== key);
  }
  if (state.unreadThreads?.[threadKey]) {
    const unreadThreads = { ...(state.unreadThreads ?? {}) };
    delete unreadThreads[threadKey];
    patch.unreadThreads = unreadThreads;
  }
}

function patchThreadPreview(patch, state, threadKey, payload) {
  const existing = state.threads?.[threadKey];
  if (!existing) return;
  patch.threads = { [threadKey]: mergeThreadPreview(existing, payload) };

  // Keep Unread list preview in parity when the thread is already unread.
  // Merge onto the existing unread entry (not the All-list result) so fields
  // like `unread: true` are preserved and a newer Unread preview is not
  // clobbered by a stale All merge (F1 / BTQ1-523). unreadKeys membership
  // is intentionally left untouched — do not newly mark unread.
  const existingUnread = state.unreadThreads?.[threadKey];
  if (existingUnread != null) {
    patch.unreadThreads = {
      ...(state.unreadThreads ?? {}),
      [threadKey]: mergeThreadPreview(existingUnread, payload),
    };
  }
}

/**
 * Build the refetch patch for a `message.created`/`message.received` event
 * whose thread could not be resolved from local state (BTQ1-473).
 *
 * A list refetch alone refreshes only the left conversation list and leaves
 * the open message thread stale until reload. When a thread is open we cannot
 * know the unresolved event does not belong to it (its `conversation_id` is
 * not yet indexed), so an open-conversation refetch is requested alongside the
 * list refetch. The open-conversation GET is a merge, so it is a no-op for the
 * open thread when the event targeted a different conversation.
 *
 * @param {object} context
 * @param {object|undefined} indexEntry
 * @returns {object}
 */
function unresolvedRefetchPatch(context, indexEntry) {
  return {
    refetch: context?.openThreadKey != null ? ['list', 'conversation'] : 'list',
    ...(indexEntry ? { conversationIdIndex: [indexEntry] } : {}),
  };
}

/** @returns {object} */
export function handleMessageReceived(state, event, context) {
  const payload = getEventPayload(event);
  const patch = {};
  const indexEntry = conversationIndexEntry(
    state,
    payload,
    context.resolveThreadKey
  );
  if (indexEntry) patch.conversationIdIndex = [indexEntry];

  const threadKey = resolveThreadKeyForPayload(
    state,
    payload,
    context.resolveThreadKey
  );
  // Unread-tab rows may exist only in `unreadThreads` (plan §8 F7).
  const existingInThreads = state.threads?.[threadKey];
  const existingInUnread = state.unreadThreads?.[threadKey];
  const existing = existingInThreads ?? existingInUnread;
  if (threadKey == null || existing == null) {
    return unresolvedRefetchPatch(context, indexEntry);
  }

  const isOpen =
    context.openThreadKey != null &&
    threadKey != null &&
    String(context.openThreadKey) === String(threadKey);
  const previewIsNewer = isNewerPreview(
    payload.created_at,
    existing.created_at
  );
  const updated = mergeThreadPreview(existing, payload);

  if (previewIsNewer) {
    const shouldMarkUnread = !isOpen || context.isSuperUser === true;
    if (shouldMarkUnread) {
      updated.unread = true;
      const unreadKeys = [...(state.unreadKeys ?? [])];
      if (!unreadKeys.includes(String(threadKey))) {
        unreadKeys.push(String(threadKey));
      }
      patch.unreadKeys = unreadKeys;
      patch.unreadThreads = {
        ...(state.unreadThreads ?? {}),
        [threadKey]: updated,
      };
    } else if (existingInUnread != null) {
      patch.unreadThreads = {
        ...(state.unreadThreads ?? {}),
        [threadKey]: updated,
      };
    }
    if (existingInThreads != null) {
      patch.threads = { [threadKey]: updated };
    }
  }

  if (isOpen && context.isSuperUser !== true) {
    const clearedThread = { ...(patch.threads?.[threadKey] ?? updated) };
    delete clearedThread.unread;
    if (existingInThreads != null) {
      patch.threads = { [threadKey]: clearedThread };
    }
    clearUnreadForThread(state, patch, threadKey);
    // Mark read on the server (conversation GET side-effect) so the inbound
    // unread_membership_delta=+1 does not stick. Without this, the matching
    // unread_count_updated drifts from the cleared local aggregate and forces
    // a list refetch that re-marks the open thread unread and flashes the
    // conversation loader (first inbound after open only).
    patch.refetch = 'conversation';
  }

  if (isOpen && payload.message_id != null) {
    const conversation = [...(state.conversation ?? [])];
    if (findMessageIndexByMessageId(conversation, payload.message_id) === -1) {
      patch.conversation = insertMessageByCreatedAt(
        conversation,
        buildMessage(payload, { inbound: true, threadKey, thread: existing })
      );
    }
  }

  return patch;
}

/** @returns {object} */
export function handleMessageCreated(state, event, context) {
  const payload = getEventPayload(event);
  const patch = {};
  const threadKey = resolveThreadKeyForPayload(
    state,
    payload,
    context.resolveThreadKey
  );
  const indexEntry = conversationIndexEntry(
    state,
    payload,
    context.resolveThreadKey
  );
  if (indexEntry) patch.conversationIdIndex = [indexEntry];

  if (threadKey == null || state.threads?.[threadKey] == null) {
    return unresolvedRefetchPatch(context, indexEntry);
  }

  patchThreadPreview(patch, state, threadKey, payload);

  // Structured echo evidence for the optimistic-send service (T4): exact
  // placeholder adoption beats any downstream body/timestamp correlation.
  if (payload.message_id != null) {
    patch.outboundEcho = {
      type: 'created',
      threadKey,
      messageId: payload.message_id,
      body: payload.body ?? null,
      createdAt: payload.created_at ?? null,
    };
  }

  if (context.openThreadKey !== threadKey || payload.message_id == null) {
    return patch;
  }

  const conversation = [...(state.conversation ?? [])];
  const index = findMessageIndexByMessageId(conversation, payload.message_id);
  const incoming = buildMessage(payload, { inbound: false });

  if (index >= 0) {
    conversation[index] = mergeWithStatusGuard(conversation[index], incoming);
    // Echo of an optimistic send: drop the local pending flag once the
    // authoritative created event lands on the re-keyed id.
    delete conversation[index].pending;
    // Re-sort: merge can refresh `created_at` without moving the row.
    patch.conversation = sortConversationByCreatedAt(conversation);
  } else {
    // Event-before-POST: adopt a matching optimistic placeholder instead of
    // inserting a duplicate outbound row under the real message_id.
    const pendingIndex = findPendingOutboundIndex(conversation, payload);
    if (pendingIndex >= 0) {
      patch.outboundEcho.adoptedPendingId =
        conversation[pendingIndex].message_id ?? conversation[pendingIndex]._id;
      conversation[pendingIndex] = mergeWithStatusGuard(
        conversation[pendingIndex],
        { ...incoming, _id: payload.message_id, message_id: payload.message_id }
      );
      delete conversation[pendingIndex].pending;
      patch.conversation = sortConversationByCreatedAt(conversation);
    } else {
      patch.conversation = insertMessageByCreatedAt(conversation, incoming);
    }
  }
  return patch;
}

/** Local id prefix for optimistic-send placeholders not yet re-keyed by the POST. */
export const PENDING_PLACEHOLDER_ID_PREFIX = 'pending-';

/**
 * Find a local optimistic outbound placeholder to adopt when a created echo
 * (or a conversation-page row) arrives before the send POST re-keys the
 * pending id. Matches the oldest pending outbound row with the same body, so
 * concurrent same-body sends are adopted in send order.
 *
 * @param {object[]} conversation
 * @param {object} payload
 * @returns {number}
 */
export function findPendingOutboundIndex(conversation, payload) {
  if (!Array.isArray(conversation)) return -1;
  return conversation.findIndex((message) => {
    if (message?.pending !== true) return false;
    // A row already re-keyed to the real message_id still shows `pending`
    // until its echo clears it, but it belongs to a confirmed send: adopting
    // it would overwrite that send's rendered row and report the server id
    // as adoptedPendingId, which the send registry cannot resolve.
    const localId = message.message_id ?? message._id;
    if (
      typeof localId !== 'string' ||
      !localId.startsWith(PENDING_PLACEHOLDER_ID_PREFIX)
    ) {
      return false;
    }
    // Outbound bubbles omit `from` (inbound messages set it).
    if (Object.prototype.hasOwnProperty.call(message, 'from')) return false;
    if (payload?.body != null && message.body !== payload.body) return false;
    return true;
  });
}

/**
 * Session user fields used for "Sent By" attribution on self-sends.
 *
 * @param {object|null|undefined} user
 * @returns {{uuid: *, first_name: *, last_name: *, email: *}|null}
 */
function sentUserFromSession(user) {
  if (user == null || typeof user !== 'object') return null;
  return {
    uuid: user.uuid,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
  };
}

/** @returns {object} */
export function handleMessageSent(state, event, context) {
  const payload = getEventPayload(event);
  if (payload.message_id == null) return {};

  // Echo evidence for the optimistic-send service even when the row is not
  // in the open conversation (exact `messageId` correlation downstream).
  const outboundEcho = { type: 'sent', messageId: payload.message_id };
  if (context.openThreadKey == null) return { outboundEcho };

  const conversation = state.conversation ?? [];
  const index = findMessageIndexByMessageId(conversation, payload.message_id);
  if (index === -1) {
    // Other-tab race: `message.sent` can beat `message.created` (or arrive
    // before the local upsert). If the event targets the open thread, still
    // schedule one conversation-scoped GET so Sent By is not stuck blank
    // after the later created upsert inserts the bubble without sent_user.
    //
    // Self-send race: a pending-* placeholder may still be in-flight before
    // POST re-key. Leave that to outboundEcho / the optimistic-send service —
    // a conversation refetch would insert the real row beside the placeholder.
    const threadKey = resolveThreadKeyForPayload(
      state,
      payload,
      context.resolveThreadKey
    );
    if (
      threadKey != null &&
      String(threadKey) === String(context.openThreadKey) &&
      findPendingOutboundIndex(conversation, payload) === -1
    ) {
      return { outboundEcho, refetch: 'conversation' };
    }
    return { outboundEcho };
  }

  const existing = conversation[index];
  // Capture before clear: self-sends still show the optimistic pending marker
  // when `message.sent` races ahead of `message.created`.
  const wasPending = existing?.pending === true;
  const next = [...conversation];
  next[index] = mergeWithStatusGuard(
    existing,
    pickDefined({
      sid: payload.sid,
      provider_sid: payload.provider_sid,
      status: payload.status,
      sent_at: payload.sent_at,
      sent_user: payload.sent_user,
    })
  );
  delete next[index].pending;

  // Self-send: pending marker means this client initiated the send — populate
  // Sent By from the session user when the fanout omits `sent_user` (T5).
  if (wasPending && next[index].sent_user == null) {
    const sentUser = sentUserFromSession(context?.currentUser);
    if (sentUser) {
      next[index].sent_user = sentUser;
    }
  }

  const patch = { conversation: next, outboundEcho };

  // Other-tab / other-user path: no local pending marker and still no
  // sender — one conversation-scoped GET for attribution (never a list
  // refetch). The thread is already open (guarded above).
  if (!wasPending && next[index].sent_user == null) {
    patch.refetch = 'conversation';
  }

  return patch;
}

/** @returns {object} */
export function handleMessageStatusUpdated(state, event, context) {
  const payload = getEventPayload(event);
  if (payload.message_id == null || context.openThreadKey == null) return {};

  const conversation = state.conversation ?? [];
  const index = findMessageIndexByMessageId(conversation, payload.message_id);
  if (index === -1) return {};

  const existing = conversation[index];
  // Prefer normalized `status`; fall back to live `message_status` if
  // getEventPayload was bypassed (tests / alternate envelopes).
  const status = payload.status ?? payload.message_status ?? existing.status;
  const incoming = pickDefined({
    status,
    sid: payload.sid,
    provider_sid: payload.provider_sid,
    retryable: payload.retryable,
    delivered_at: payload.delivered_at,
    failed_at: payload.failed_at,
    updated_at: payload.delivery_datetime ?? eventTimestamp(event, payload),
  });

  let merged = mergeWithStatusGuard(existing, incoming);
  if (
    shouldApplyStatusUpdate(existing.status, status) &&
    incoming.status !== undefined
  ) {
    merged = applyStatusTimestamps(merged, status);
  }

  const unchanged =
    merged.status === existing.status &&
    merged.sid === existing.sid &&
    merged.provider_sid === existing.provider_sid &&
    merged.retryable === existing.retryable &&
    merged.delivered_at === existing.delivered_at &&
    merged.failed_at === existing.failed_at &&
    merged.updated_at === existing.updated_at;

  if (unchanged) return {};

  const next = [...conversation];
  next[index] = merged;
  return { conversation: next };
}

/**
 * Resolve the boolean unread state a `conversation.read_updated` payload
 * implies. Accepts live WS fields (`is_read` / `read_at`) as well as legacy
 * test/fixture shapes (`unread` / `read` / numeric `unread_count`). Defaults
 * to read (unread=false) when no hint is present.
 *
 * @param {object} payload
 * @returns {boolean}
 */
function resolveUnreadFromPayload(payload) {
  if (typeof payload?.unread === 'boolean') {
    return payload.unread;
  }
  if (typeof payload?.read === 'boolean') {
    return !payload.read;
  }
  // Live inbox-api contract: `is_read` + `read_at`.
  if (typeof payload?.is_read === 'boolean') {
    return !payload.is_read;
  }
  if (payload?.read_at === null) {
    return true;
  }
  if (typeof payload?.read_at === 'string' && payload.read_at.length > 0) {
    return false;
  }
  if (typeof payload?.unread_count === 'number') {
    return payload.unread_count > 0;
  }
  return false;
}

/**
 * Count locally known unread threads. Used as the aggregate we reconcile
 * against the authoritative account-level `unread_count` hint.
 *
 * @param {object} state
 * @returns {number}
 */
function countLocalUnread(state) {
  if (Array.isArray(state?.unreadKeys)) {
    return state.unreadKeys.length;
  }
  if (state?.unreadThreads && typeof state.unreadThreads === 'object') {
    return Object.keys(state.unreadThreads).length;
  }
  return 0;
}

/**
 * `conversation.read_updated`: another tab/user (or this user on another tab)
 * changed the read state of a conversation. The thread is resolved from the
 * WebSocket-populated `conversationIdIndex`; on a miss the local list is
 * treated as stale and a list refetch is requested (plan §8).
 *
 * Self echoes (`actor_user_id === currentUserId`) are applied too so a second
 * tab of the same user stays in sync. The acting tab's optimistic update is
 * idempotent with this patch (unreadKeys membership is checked before push).
 *
 * @returns {object}
 */
export function handleConversationReadUpdated(state, event) {
  const payload = getEventPayload(event);

  const threadKey = conversationIdIndex.get(payload.conversation_id);
  if (threadKey == null || !state.threads?.[threadKey]) {
    return { refetch: 'list' };
  }

  const unread = resolveUnreadFromPayload(payload);
  const existingThread = state.threads[threadKey];
  const key = String(threadKey);
  const currentKeys = (state.unreadKeys ?? []).map((entry) => String(entry));
  const inUnreadKeys = currentKeys.includes(key);
  const alreadyMatches =
    Boolean(existingThread.unread) === unread && unread === inUnreadKeys;

  // Acting tab already applied the same state optimistically — no-op.
  if (alreadyMatches) {
    return {};
  }

  const patch = {
    threads: { [threadKey]: { ...existingThread, unread } },
  };

  if (unread) {
    if (!inUnreadKeys) {
      patch.unreadKeys = [...currentKeys, key];
    }
    patch.unreadThreads = {
      ...(state.unreadThreads ?? {}),
      [threadKey]: { ...existingThread, unread: true },
    };
  } else {
    patch.unreadKeys = currentKeys.filter((entry) => entry !== key);
    if (state.unreadThreads && threadKey in state.unreadThreads) {
      const nextUnreadThreads = { ...state.unreadThreads };
      delete nextUnreadThreads[threadKey];
      patch.unreadThreads = nextUnreadThreads;
    }
  }

  return patch;
}

/**
 * `conversation.unread_count_updated`: authoritative account-level unread hint.
 * The badge is synced to the hint when present; when the locally derived
 * aggregate disagrees beyond `unreadCountTolerance` the local list is
 * distrusted and a list refetch is additionally requested (plan §5.2).
 *
 * When `unread_count` is missing/null but `unread_membership_delta` is
 * non-zero, request a list refetch so other tabs still reconcile membership
 * (and the badge via the REST response) instead of no-oping.
 *
 * @returns {object}
 */
/**
 * True when a non-super user is viewing the conversation that just became
 * unread. The open-thread inbound path clears local unread and marks read via
 * conversation refetch; applying this +1 as a badge bump / list refetch would
 * reintroduce the unread bullet and flash the conversation loader.
 *
 * @param {object} payload
 * @param {object|undefined} context
 * @returns {boolean}
 */
function isOpenThreadUnreadBumpForViewer(payload, context) {
  if (context?.isSuperUser === true) return false;
  const openThreadKey = context?.openThreadKey;
  if (openThreadKey == null || payload?.conversation_id == null) return false;
  if (payload.unread_membership_delta !== 1) return false;
  const indexed = conversationIdIndex.get(payload.conversation_id);
  return indexed != null && String(indexed) === String(openThreadKey);
}

export function handleConversationUnreadCountUpdated(state, event, context) {
  const payload = getEventPayload(event);

  if (isOpenThreadUnreadBumpForViewer(payload, context)) {
    return {};
  }

  if (typeof payload.unread_count === 'number') {
    const patch = { accountUnreadCount: payload.unread_count };

    const tolerance =
      context?.unreadCountTolerance ?? DEFAULT_UNREAD_COUNT_TOLERANCE;
    const localAggregate = countLocalUnread(state);

    if (Math.abs(payload.unread_count - localAggregate) > tolerance) {
      patch.refetch = 'list';
    }

    return patch;
  }

  const delta = payload.unread_membership_delta;
  if (typeof delta === 'number' && delta !== 0) {
    return { refetch: 'list' };
  }

  return {};
}

/**
 * Resolve the thread a `conversation.subscription_updated` event targets.
 *
 * The `conversationIdIndex` is preferred because a `conversation_id` uniquely
 * identifies a thread. A `contact_id` is only used as a fallback when it maps
 * to exactly one thread — a shared/sentinel `contact_id` (or any non-unique
 * contact) must not be allowed to patch the wrong thread's sendability.
 *
 * @param {object} state
 * @param {object} payload
 * @returns {string|number|undefined}
 */
function resolveSubscriptionThreadKey(state, payload) {
  const indexed = conversationIdIndex.get(payload.conversation_id);
  if (indexed != null && state.threads?.[indexed]) {
    return indexed;
  }

  if (countThreadsByContactId(state.threads, payload.contact_id) === 1) {
    return findThreadKeyByContactId(state.threads, payload.contact_id);
  }

  return undefined;
}

/**
 * `conversation.subscription_updated`: the SMS sendability of a conversation
 * changed. The thread is matched by the `conversationIdIndex` first and, on a
 * miss, by a uniquely-identifying `contact_id`; on an unresolvable (or
 * ambiguous) match a list refetch is requested (plan §8). An `open` status
 * marks the thread sendable (subscribed) and a `closed` status marks it
 * unsendable (opted out).
 *
 * @returns {object}
 */
export function handleConversationSubscriptionUpdated(state, event) {
  const payload = getEventPayload(event);

  const threadKey = resolveSubscriptionThreadKey(state, payload);

  if (threadKey == null || !state.threads?.[threadKey]) {
    return { refetch: 'list' };
  }

  const existingThread = state.threads[threadKey];
  const status = payload.status;
  let unsubscribedAt;
  if (status === 'open') {
    unsubscribedAt = null;
  } else if (status === 'closed') {
    // Sendability is driven by a truthy `unsubscribed_sms_at`, so a `closed`
    // update must never leave it null (which would keep the thread sendable
    // and could wipe an existing opt-out). Prefer payload timestamps, then
    // preserve any existing opt-out timestamp, then fall back to now.
    unsubscribedAt =
      payload.unsubscribed_sms_at ??
      payload.updated_at ??
      payload.occurred_at ??
      existingThread.unsubscribed_sms_at ??
      new Date().toISOString();
  } else {
    return {};
  }

  return {
    threads: {
      [threadKey]: {
        ...existingThread,
        subscription_status: status,
        unsubscribed_sms_at: unsubscribedAt,
      },
    },
  };
}

const EVENT_HANDLERS = {
  'message.received': handleMessageReceived,
  'message.created': handleMessageCreated,
  'message.sent': handleMessageSent,
  'message.status_updated': handleMessageStatusUpdated,
  'conversation.read_updated': handleConversationReadUpdated,
  'conversation.unread_count_updated': handleConversationUnreadCountUpdated,
  'conversation.subscription_updated': handleConversationSubscriptionUpdated,
};

/**
 * Whether a mapper patch represents a successful apply (non-empty bridge
 * update). Empty `{}` / unknown types do not emit update latency.
 *
 * @param {object|null|undefined} patch
 * @returns {boolean}
 */
export function isSuccessfulInboxPatch(patch) {
  return (
    patch != null && typeof patch === 'object' && Object.keys(patch).length > 0
  );
}

/**
 * Resolve the update-latency start epoch-ms (plan §5.2): prefer frame
 * `timestamp` / `occurred_at`, else the router receive stamp, else `now()`.
 *
 * @param {object|null|undefined} event
 * @param {() => number} [now]
 * @returns {number}
 */
export function resolveFanoutStartMs(event, now = Date.now) {
  const raw = event?.timestamp ?? event?.occurred_at;
  const receivedAt = getFanoutReceivedAt(event);

  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }

  if (typeof raw === 'string' && raw.length > 0) {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  if (typeof receivedAt === 'number' && Number.isFinite(receivedAt)) {
    return receivedAt;
  }

  return now();
}

/**
 * Emit `inbox.realtime.update_latency` after a successful mapper patch
 * (plan §5.2). Dedupe-suppressed events never reach the mapper, so they emit
 * no latency. Uses `context.telemetry` / `context.now` when provided.
 *
 * @param {object} event
 * @param {object} [context]
 */
function captureUpdateLatency(event, context) {
  const telemetry = context?.telemetry ?? defaultTelemetry;
  const now = typeof context?.now === 'function' ? context.now : Date.now;
  const endMs = now();
  const startMs = resolveFanoutStartMs(event, now);

  telemetry.updateLatency?.({
    account_id: event?.account_id,
    event_type: event?.type,
    event_id: event?.event_id,
    latency_ms: Math.max(0, endMs - startMs),
  });
}

/**
 * Map a fanout event to an inbox state patch. On a successful (non-empty)
 * patch, emits update-latency telemetry for the bridge apply path.
 *
 * @param {object} stateSnapshot
 * @param {object} event
 * @param {object} [context]
 * @returns {object}
 */
export function mapInboxEvent(stateSnapshot, event, context) {
  const handler = EVENT_HANDLERS[event?.type];
  const patch = handler ? handler(stateSnapshot, event, context) : {};
  if (isSuccessfulInboxPatch(patch)) {
    captureUpdateLatency(event, context);
  }
  return patch;
}

export default mapInboxEvent;
