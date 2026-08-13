/**
 * Session-local receive-time stamps for fanout frames (plan §5.2 update
 * latency). Uses a WeakMap so frames are not mutated — JSON-parsed WS frames
 * and fixture identity/deep-equality in tests stay intact.
 */

/** @type {WeakMap<object, number>} */
const receivedAtMsByFrame = new WeakMap();

/**
 * Record when the router first saw this fanout frame. No-op if already stamped
 * or `frame` is not an object.
 *
 * @param {object} frame
 * @param {number} receivedAtMs
 */
export function stampFanoutReceivedAt(frame, receivedAtMs) {
  if (frame == null || typeof frame !== 'object') {
    return;
  }
  if (receivedAtMsByFrame.has(frame)) {
    return;
  }
  if (typeof receivedAtMs !== 'number' || !Number.isFinite(receivedAtMs)) {
    return;
  }
  receivedAtMsByFrame.set(frame, receivedAtMs);
}

/**
 * @param {object|null|undefined} frame
 * @returns {number|undefined}
 */
export function getFanoutReceivedAt(frame) {
  if (frame == null || typeof frame !== 'object') {
    return undefined;
  }
  return receivedAtMsByFrame.get(frame);
}
