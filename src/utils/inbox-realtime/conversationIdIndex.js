/** @type {Map<string|number, string|number>} */
const conversationIdToThreadKey = new Map();

/**
 * Map a `conversation_id` to its inbox `threadKey`.
 *
 * @param {string|number} conversationId
 * @param {string|number} threadKey
 */
export function set(conversationId, threadKey) {
  if (conversationId == null || threadKey == null) {
    return;
  }
  conversationIdToThreadKey.set(conversationId, threadKey);
}

/**
 * Resolve a `threadKey` for a `conversation_id`.
 *
 * @param {string|number} conversationId
 * @returns {string|number|undefined}
 */
export function get(conversationId) {
  return conversationIdToThreadKey.get(conversationId);
}

/** Clear all entries (session-scoped; also used in tests). */
export function clear() {
  conversationIdToThreadKey.clear();
}

/**
 * Merge index entries from REST thread objects and WebSocket event payloads.
 *
 * Does **not** clear existing mappings first: a tab/page/search-scoped
 * reconcile must not drop entries for threads outside the current baseline
 * (plan §8 F7). Later entries win when the same `conversation_id` appears
 * more than once. Event frames may be full WS frames (`{ payload }`) or bare
 * payload objects. Call {@link clear} explicitly on account-context reset.
 *
 * @param {object[]} threads
 * @param {object[]} events
 * @param {(record: object) => (string|number|undefined)} resolveThreadKey
 */
export function rebuildFromThreadsAndEvents(threads, events, resolveThreadKey) {
  for (const thread of threads ?? []) {
    const conversationId = thread?.conversation_id;
    if (conversationId == null) {
      continue;
    }

    const threadKey = resolveThreadKey(thread);
    if (threadKey != null) {
      set(conversationId, threadKey);
    }
  }

  for (const event of events ?? []) {
    const payload = event?.payload ?? event?.data ?? event;
    const conversationId = payload?.conversation_id;
    if (conversationId == null) {
      continue;
    }

    const threadKey = resolveThreadKey(payload);
    if (threadKey != null) {
      set(conversationId, threadKey);
    }
  }
}
