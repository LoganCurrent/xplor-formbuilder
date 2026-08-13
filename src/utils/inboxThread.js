/**
 * Resolves the stable identity key for an inbox thread.
 *
 * Threads are keyed by phone number because orphan/unknown threads may share a
 * sentinel contact_id. Selection, highlighting, and post-refresh re-selection
 * must all rely on this single source of truth to stay consistent.
 */
export function getThreadKey(thread) {
  return thread?.to ?? thread?.from ?? thread?.contact_id;
}
