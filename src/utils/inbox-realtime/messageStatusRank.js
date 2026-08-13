/**
 * Numeric precedence for SMS delivery statuses.
 *
 * Higher values represent more final states. Out-of-order WebSocket events
 * must not regress a message to a lower rank (e.g. `delivered` -> `queued`).
 *
 * @readonly
 * @enum {number}
 */
export const MESSAGE_STATUS_RANK = Object.freeze({
  // Outbound insert before provider accept (`message.created` fanout).
  'message-created': 5,
  accepted: 10,
  queued: 20,
  sending: 30,
  sent: 40,
  delivered: 50,
  undelivered: 50,
  failed: 50,
});

/**
 * @param {string|undefined|null} status
 * @returns {number}
 */
export function getMessageStatusRank(status) {
  if (status == null || status === '') {
    return 0;
  }

  const normalized = String(status).toLowerCase();
  return MESSAGE_STATUS_RANK[normalized] ?? 0;
}

/**
 * Whether applying `incomingStatus` would regress below `currentStatus`.
 *
 * Unknown or missing statuses never regress an existing ranked status.
 *
 * @param {string|undefined|null} currentStatus
 * @param {string|undefined|null} incomingStatus
 * @returns {boolean}
 */
export function isStatusRegression(currentStatus, incomingStatus) {
  const currentRank = getMessageStatusRank(currentStatus);
  if (currentRank === 0) {
    return false;
  }

  const incomingRank = getMessageStatusRank(incomingStatus);
  if (incomingRank === 0) {
    return false;
  }

  return incomingRank < currentRank;
}

/**
 * Whether an incoming status update should be applied.
 *
 * @param {string|undefined|null} currentStatus
 * @param {string|undefined|null} incomingStatus
 * @returns {boolean}
 */
export function shouldApplyStatusUpdate(currentStatus, incomingStatus) {
  return !isStatusRegression(currentStatus, incomingStatus);
}
