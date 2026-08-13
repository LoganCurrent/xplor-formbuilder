/** Default capacity for the session-scoped event dedupe store. */
export const DEFAULT_DEDUPE_CAPACITY = 1000;

/**
 * Create a bounded FIFO dedupe store for WebSocket `event_id` values.
 *
 * Session-scoped in-memory only; entries are not persisted across page reload.
 *
 * @param {number} [capacity=DEFAULT_DEDUPE_CAPACITY]
 * @returns {{ has: (eventId: string) => boolean, add: (eventId: string) => void }}
 */
export function createEventDedupeStore(capacity = DEFAULT_DEDUPE_CAPACITY) {
  /** @type {Map<string, true>} insertion-ordered for FIFO eviction */
  const entries = new Map();

  return {
    has(eventId) {
      return entries.has(eventId);
    },

    add(eventId) {
      if (eventId == null || eventId === '') {
        return;
      }

      if (entries.has(eventId)) {
        return;
      }

      if (entries.size >= capacity) {
        const oldest = entries.keys().next().value;
        entries.delete(oldest);
      }

      entries.set(eventId, true);
    },
  };
}

/** Process-wide singleton used by the inbox realtime event pipeline. */
export const eventDedupeStore = createEventDedupeStore();
