/**
 * Xplor Bridge sign-in handshake (T7 — BTQ2-125).
 *
 * Runs the session exchange that turns a BMS/XAS handoff JWT into a BrandBot
 * Passport session: it calls `POST /api/auth/bridge` (via the injected
 * `exchange` fn), stores the returned bearer token in `localStorage`, persists
 * the brand context for the account switcher (T8), and hands control back to
 * the caller's hydration logic. Every failure mode from plan §6.1 is mapped to
 * a distinct outcome so the caller can react without conflating them:
 *
 * - `no-access`      — `403 NO_BRAND_ACCESS` / `404 BRAND_NOT_FOUND`: the shell
 *                      owns the UX; we call `reportNoAccess()`.
 * - `user-not-found` — `403 USER_NOT_FOUND`: a provisioning failure, NOT a
 *                      no-access state; `reportNoAccess()` is deliberately not
 *                      called.
 * - `auth-error`     — `401` (invalid/untrusted/missing token): the handoff
 *                      token is bad; no retry.
 * - `transient-error`— `502 XAS_UNAVAILABLE` (after a brief backoff retry) or
 *                      `503 BRIDGE_ENDPOINT_DISABLED` (no retry). Never treated
 *                      as unauthorized and never `reportNoAccess()`.
 *
 * The module never redirects to the OAuth login on failure — the Bridge shell
 * owns the error UX (plan §5/§9).
 */

import axios from 'axios';
import type {
  BridgeBrandContext,
  BridgeErrorEnvelope,
  BridgeSessionResponse,
} from '@/api/types/bridge.api.types';

/** `localStorage` key holding the Passport bearer token (shared with legacy login). */
export const BRIDGE_ACCESS_TOKEN_KEY = 'access_token';

/** `localStorage` key holding the brand context resolved by the handshake (T8 reads it). */
export const BRIDGE_BRAND_CONTEXT_KEY = 'bridge_brand_context';

/** Retry budget for a transient `502 XAS_UNAVAILABLE` (total attempts = 1 + retries). */
export const BRIDGE_HANDSHAKE_MAX_RETRIES = 2;

/** Base backoff for the transient retry; doubles each attempt (500ms, 1000ms). */
export const BRIDGE_HANDSHAKE_BASE_BACKOFF_MS = 500;

export type BridgeHandshakeOutcome =
  | 'authenticated'
  | 'no-access'
  | 'user-not-found'
  | 'auth-error'
  | 'transient-error';

export type BridgeHandshakeFailureOutcome = Exclude<
  BridgeHandshakeOutcome,
  'authenticated'
>;

export interface BridgeHandshakeError {
  outcome: BridgeHandshakeFailureOutcome;
  status: number | null;
  code: string | null;
  message: string | null;
}

export interface BridgeSessionExchangeDeps {
  /** Performs `POST /api/auth/bridge`; injected so the network layer is mockable. */
  exchange: (xasJwt: string) => Promise<BridgeSessionResponse>;
  /**
   * Called after the token + brand context are persisted so the SPA can hydrate
   * its session (refresh user, flags, navigation) exactly as a fresh login.
   */
  onAuthenticated: (response: BridgeSessionResponse) => void | Promise<void>;
  /** Called with the classified failure so the caller can surface the right UX. */
  onError?: (error: BridgeHandshakeError) => void;
  /** Bridge shell no-access signal, only invoked for `no-access` outcomes. */
  reportNoAccess?: () => void;
  storage?: Pick<Storage, 'setItem'>;
  maxRetries?: number;
  baseBackoffMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

interface ClassifiedError {
  outcome: BridgeHandshakeFailureOutcome;
  retryable: boolean;
}

/**
 * Map an HTTP status + error `code` to a distinct outcome and whether a retry
 * is worthwhile. The two `403` shapes are split by `code` because they demand
 * opposite handling (no-access shell state vs. a provisioning error). Any
 * unrecognised status fails closed to a non-retryable transient error so an
 * unexpected response is never mistaken for an access denial.
 */
export function classifyBridgeError(
  status: number | null,
  code: string | null
): ClassifiedError {
  if (status === 401) {
    return { outcome: 'auth-error', retryable: false };
  }
  if (status === 403) {
    if (code === 'USER_NOT_FOUND') {
      return { outcome: 'user-not-found', retryable: false };
    }
    return { outcome: 'no-access', retryable: false };
  }
  if (status === 404) {
    return { outcome: 'no-access', retryable: false };
  }
  if (status === 502) {
    return { outcome: 'transient-error', retryable: true };
  }
  return { outcome: 'transient-error', retryable: false };
}

interface ReadError {
  status: number | null;
  code: string | null;
  message: string | null;
}

function readExchangeError(error: unknown): ReadError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as BridgeErrorEnvelope | undefined;
    return {
      status: error.response?.status ?? null,
      code: data?.error?.code ?? null,
      message: data?.error?.message ?? null,
    };
  }
  return {
    status: null,
    code: null,
    message: error instanceof Error ? error.message : null,
  };
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function persistBrandContext(
  storage: Pick<Storage, 'setItem'>,
  brandContext: BridgeBrandContext | undefined | null
): void {
  if (!brandContext) {
    return;
  }
  try {
    storage.setItem(BRIDGE_BRAND_CONTEXT_KEY, JSON.stringify(brandContext));
  } catch {
    // A serialization/storage failure must not abort an otherwise-valid
    // session; the switcher (T8) degrades to re-resolving the brand instead.
  }
}

/** Read the brand context persisted by the last successful handshake (T8 helper). */
export function readBridgeBrandContext(
  storage: Pick<Storage, 'getItem'> = window.localStorage
): BridgeBrandContext | null {
  try {
    const raw = storage.getItem(BRIDGE_BRAND_CONTEXT_KEY);
    return raw ? (JSON.parse(raw) as BridgeBrandContext) : null;
  } catch {
    return null;
  }
}

/**
 * Run one session exchange for `xasJwt`. Re-invoke on every `onToken` firing —
 * the endpoint is idempotent, so a rotated BMS token simply replaces the stored
 * bearer with a fresh one. Resolves with the outcome (never rejects) so token
 * rotation callbacks stay fire-and-forget. Hydration failures after a successful
 * exchange still resolve as `authenticated` — the bearer is already stored and
 * must not be reclassified as a Bridge handshake error.
 */
export async function runBridgeSessionExchange(
  xasJwt: string,
  deps: BridgeSessionExchangeDeps
): Promise<BridgeHandshakeOutcome> {
  const {
    exchange,
    onAuthenticated,
    onError,
    reportNoAccess,
    storage = window.localStorage,
    maxRetries = BRIDGE_HANDSHAKE_MAX_RETRIES,
    baseBackoffMs = BRIDGE_HANDSHAKE_BASE_BACKOFF_MS,
    sleep = defaultSleep,
  } = deps;

  let attempt = 0;

  for (;;) {
    let response: BridgeSessionResponse;
    try {
      // Only the session exchange is classified/retried. Persistence and
      // hydration run after a successful exchange so API failures while
      // refreshing user/flags cannot be mistaken for handshake errors
      // (e.g. wrongly calling reportNoAccess or retrying the exchange).
      response = await exchange(xasJwt);
    } catch (error) {
      const { status, code, message } = readExchangeError(error);
      const { outcome, retryable } = classifyBridgeError(status, code);

      if (retryable && attempt < maxRetries) {
        attempt += 1;
        await sleep(baseBackoffMs * 2 ** (attempt - 1));
        continue;
      }

      if (outcome === 'no-access') {
        reportNoAccess?.();
      }
      onError?.({ outcome, status, code, message });
      return outcome;
    }

    try {
      storage.setItem(BRIDGE_ACCESS_TOKEN_KEY, response.access_token);
    } catch (error) {
      // Quota / private-mode / iframe storage failures must not reject —
      // onToken callers treat this as fire-and-forget. Surface via the same
      // onError / outcome path as other non-retryable transient failures.
      const { status, code, message } = readExchangeError(error);
      onError?.({
        outcome: 'transient-error',
        status,
        code,
        message,
      });
      return 'transient-error';
    }

    persistBrandContext(storage, response.brand_context);

    try {
      await onAuthenticated(response);
    } catch {
      // Bearer + brand context are already stored; hydration is best-effort
      // and must not surface as a Bridge exchange failure outcome.
    }
    return 'authenticated';
  }
}
