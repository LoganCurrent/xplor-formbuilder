/**
 * Keep All / Unread list copies coherent after a tab-scoped reconcile or
 * mapper-fallback refetch (plan §8 F4).
 *
 * Work is bounded to keys present on the refreshed page — no second list
 * fetch and no full-map scans beyond the page + existing other-copy size.
 */

/**
 * After an All-list refresh, update `unreadThreads` for page threads:
 * - when `unreadKeys` is provided: add/update unread membership + preview;
 *   remove page threads that are no longer unread
 * - when `unreadKeys` is omitted: refresh previews only for the intersection
 *   (membership unchanged)
 *
 * @param {Record<string, object>|null|undefined} allThreads
 * @param {Record<string, object>|null|undefined} existingUnreadThreads
 * @param {Array<string|number>|null|undefined} [unreadKeys]
 * @returns {Record<string, object>|null} next unreadThreads, or null if unchanged
 */
export function syncUnreadThreadsFromAllPage(
  allThreads,
  existingUnreadThreads,
  unreadKeys
) {
  const existing =
    existingUnreadThreads && typeof existingUnreadThreads === 'object'
      ? existingUnreadThreads
      : {};
  const page = allThreads && typeof allThreads === 'object' ? allThreads : {};
  const hasUnreadKeys = Array.isArray(unreadKeys);
  const unreadKeySet = hasUnreadKeys
    ? new Set(unreadKeys.map((key) => String(key)))
    : null;

  let changed = false;
  const next = { ...existing };

  for (const [key, thread] of Object.entries(page)) {
    if (thread == null || typeof thread !== 'object') continue;

    const shouldBeUnread = hasUnreadKeys
      ? unreadKeySet.has(String(key))
      : key in existing;

    if (shouldBeUnread) {
      const updated = { ...thread, unread: true };
      const prev = existing[key];
      if (
        prev == null ||
        prev.body !== updated.body ||
        prev.created_at !== updated.created_at ||
        prev.unread !== true
      ) {
        next[key] = updated;
        changed = true;
      }
    } else if (hasUnreadKeys && key in existing) {
      delete next[key];
      changed = true;
    }
  }

  return changed ? next : null;
}

/**
 * After an Unread-list refresh, keep All-list previews consistent for threads
 * present in both copies.
 *
 * @param {Record<string, object>|null|undefined} unreadThreads
 * @param {Record<string, object>|null|undefined} existingThreads
 * @returns {Record<string, object>|null} next threads, or null if unchanged
 */
export function syncThreadsFromUnreadPage(unreadThreads, existingThreads) {
  const existing =
    existingThreads && typeof existingThreads === 'object'
      ? existingThreads
      : {};
  const page =
    unreadThreads && typeof unreadThreads === 'object' ? unreadThreads : {};

  let changed = false;
  const next = { ...existing };

  for (const [key, unreadThread] of Object.entries(page)) {
    const current = existing[key];
    if (
      current == null ||
      unreadThread == null ||
      typeof unreadThread !== 'object'
    ) {
      continue;
    }

    const updated = {
      ...current,
      body: unreadThread.body ?? current.body,
      created_at: unreadThread.created_at ?? current.created_at,
      unread: true,
    };
    if (unreadThread.conversation_id != null) {
      updated.conversation_id = unreadThread.conversation_id;
    }

    if (
      current.body !== updated.body ||
      current.created_at !== updated.created_at ||
      current.unread !== true ||
      current.conversation_id !== updated.conversation_id
    ) {
      next[key] = updated;
      changed = true;
    }
  }

  return changed ? next : null;
}
