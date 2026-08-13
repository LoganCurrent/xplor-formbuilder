/**
 * M4 timing and UX constants for inbox realtime (plan §2 Constants table).
 *
 * Pure values only — no Vue / Sentry imports.
 */

/** Grace window before surfacing a disconnect to the user after WS drop. */
export const REALTIME_DISCONNECT_GRACE_MS = 15000;

/** Tab-focus stale threshold that triggers a reconcile when exceeded. */
export const REALTIME_FOCUS_STALE_THRESHOLD_MS = 60000;

/** Periodic reconcile interval while realtime is connected. */
export const REALTIME_RECONCILE_INTERVAL_MS = 300000;

/**
 * Max silence after the last `pong` (or subscribe) before treating the socket
 * as dead and triggering reconnect. Set to 2× `PING_INTERVAL_MS` (30s) so a
 * single missed keepalive does not churn reconnects (plan §8 / F6).
 */
export const PONG_DEADLINE_MS = 60000;

/**
 * When true, the status chip may show a "live" state.
 * Set false for a reconnect-only chip (plan §3).
 */
export const REALTIME_STATUS_SHOW_LIVE = true;
