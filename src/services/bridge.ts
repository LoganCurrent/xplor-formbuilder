/**
 * Xplor Bridge SDK bootstrap (T6 — BTQ2-124).
 *
 * Bridge embeds Xplor Growth as a Hub: an iframe hosted inside a BMS shell that
 * injects `window.XplBridge`. This module owns the *bootstrap* only — detecting
 * that we are running embedded, gating everything behind the `bridgeSignInHandoff`
 * ConfigCat flag, and calling the SDK's `ready()` handshake. The sign-in token
 * handoff (T7) and account handoff (T8) build on the instance exposed here.
 *
 * Rollback contract (plan §9): with the flag off the SDK is never touched,
 * `isBridgeEmbedded()` returns `false`, and the app behaves exactly as today
 * (OAuth/password login, legacy account switcher) even if `window.XplBridge`
 * happens to exist.
 */

import type { XplBridge } from '@/types/xpl-bridge';
import { registerBridgeAccountSwitcher } from '@/services/bridgeAccountSwitcher';
import {
  runBridgeSessionExchange,
  type BridgeSessionExchangeDeps,
} from '@/services/bridgeHandshake';

interface BootstrapOptions {
  /**
   * Whether the `bridgeSignInHandoff` ConfigCat flag is enabled. The caller
   * resolves this from `store.getters.featureFlags` so this module stays free of
   * a hard store dependency and remains trivially testable. Defaults to `false`
   * so a missing/`null` flag never accidentally enables Bridge.
   */
  enabled?: boolean;
}

let bridgeInstance: XplBridge | null = null;
let embedded = false;
let accountSwitcherCleanup: (() => void) | null = null;

function teardownAccountSwitcher(): void {
  if (accountSwitcherCleanup) {
    try {
      accountSwitcherCleanup();
    } catch (error) {
      console.error('[bridge] account switcher teardown failed', error);
    }
    accountSwitcherCleanup = null;
  }
}

/**
 * Heuristic for "are we running inside the Bridge shell". True when the SDK has
 * injected `window.XplBridge`, or when we are rendered inside a cross-tab iframe
 * (`window.self !== window.top`). Cross-origin framing throws on the comparison,
 * which itself means we are embedded, so that is treated as `true`.
 */
export function isBridgeHost(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  if (window.XplBridge) {
    return true;
  }
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Bootstraps the Bridge SDK when — and only when — the feature flag is on and
 * the SDK global is present. Idempotent-friendly: it resets internal state on
 * every call so a flag flip (e.g. after an account switch re-fetches ConfigCat)
 * is honoured. Returns the initialised bridge instance, or `null` when Bridge is
 * disabled or unavailable.
 */
export function initBridge({
  enabled = false,
}: BootstrapOptions = {}): XplBridge | null {
  teardownAccountSwitcher();
  bridgeInstance = null;
  embedded = false;

  if (!enabled) {
    return null;
  }

  if (typeof window === 'undefined' || !window.XplBridge) {
    return null;
  }

  const bridge = window.XplBridge;

  try {
    // `ready()` may be sync or return a promise; we don't need to await the
    // handshake to consider ourselves embedded, but we surface async failures.
    Promise.resolve(bridge.ready()).catch((error) => {
      console.error('[bridge] XplBridge.ready() failed', error);
    });
  } catch (error) {
    console.error('[bridge] XplBridge.ready() threw', error);
    return null;
  }

  bridgeInstance = bridge;
  embedded = true;

  // Wire the account switcher (T8): supply the brand-scoped list via
  // `onRequestAccounts`. Registration only assigns the handler — the network
  // call happens when Bridge invokes it, and it degrades to an empty list until
  // the handshake (T7) has persisted a brand context.
  try {
    accountSwitcherCleanup = registerBridgeAccountSwitcher(bridge);
  } catch (error) {
    console.error('[bridge] failed to register account switcher', error);
  }

  return bridge;
}

/**
 * Whether the app is running as an initialised, flag-enabled Bridge Hub. This is
 * the single source of truth consumed by T7/T8 and any UI that must diverge when
 * embedded. Returns `false` until `initBridge` has successfully run.
 */
export function isBridgeEmbedded(): boolean {
  return embedded;
}

/**
 * The initialised Bridge SDK instance, or `null` when not embedded. Exposed for
 * T7 (`onToken`) and T8 (`onRequestAccounts`) to attach their handlers.
 */
export function getBridge(): XplBridge | null {
  return bridgeInstance;
}

/**
 * Registers the Bridge sign-in handshake (T7). Each time the shell delivers a
 * (possibly rotated) token via `XplBridge.onToken`, run the session exchange —
 * the endpoint is idempotent, so a rotated token just replaces the stored
 * bearer. Returns `false` (and registers nothing) when the SDK does not expose
 * `onToken`, so the caller can fall back to the normal login flow.
 */
export function registerBridgeSignInHandoff(
  bridge: XplBridge | null,
  deps: BridgeSessionExchangeDeps
): boolean {
  if (!bridge || typeof bridge.onToken !== 'function') {
    return false;
  }
  bridge.onToken((event) => {
    const token = event?.token;
    if (!token) {
      return;
    }
    void runBridgeSessionExchange(token, deps);
  });
  return true;
}

/**
 * Whether the Bridge SDK can actually drive the sign-in handshake right now:
 * the global is present *and* exposes `onToken`. This is the exact condition
 * under which {@link registerBridgeSignInHandoff} succeeds, so the login gate
 * and the handshake registration key off the same signal — a plain iframe
 * without the SDK (or an SDK build without `onToken`) is never treated as
 * embedded, so login falls back to OAuth instead of stalling on a waiting
 * screen with no handshake.
 */
export function canBridgeHandleSignIn(
  win: Window | undefined = typeof window === 'undefined' ? undefined : window
): boolean {
  return !!win?.XplBridge && typeof win.XplBridge.onToken === 'function';
}

export interface BridgeLoginGateOptions {
  /** Reads the `bridgeSignInHandoff` flag (may be `null` before ConfigCat loads). */
  getFlag: () => boolean | null | undefined;
  /** Loads ConfigCat flags when the flag is still unresolved. */
  loadFlags?: () => Promise<void>;
  /** Override the SDK-capability check (defaults to {@link canBridgeHandleSignIn}). */
  host?: () => boolean;
}

/**
 * Whether the Bridge handshake should own login and the existing OAuth/password
 * redirect must be skipped (plan §5 login-flow gate). True only when the Bridge
 * SDK can drive the handshake ({@link canBridgeHandleSignIn}) *and* the
 * `bridgeSignInHandoff` flag is on — with the flag off, the app keeps today's
 * login exactly (rollback contract, plan §9). Because a cold embedded load may
 * reach the login screen before ConfigCat has resolved, the flag is loaded on
 * demand when still unknown. Gating on the SDK capability (not merely on being
 * iframed) guarantees we only defer login when a handshake will actually run,
 * so the tab never stalls on the waiting screen without an OAuth fallback.
 */
export async function shouldBridgeHandleLogin({
  getFlag,
  loadFlags,
  host = canBridgeHandleSignIn,
}: BridgeLoginGateOptions): Promise<boolean> {
  if (!host()) {
    return false;
  }
  if (getFlag() == null && loadFlags) {
    try {
      await loadFlags();
    } catch {
      // Fall through with whatever the flag resolved to; a ConfigCat failure
      // must not strand an embedded tab on a blank waiting screen.
    }
  }
  return getFlag() === true;
}

/** Test-only helper to reset module state between cases. */
export function resetBridgeForTests(): void {
  teardownAccountSwitcher();
  bridgeInstance = null;
  embedded = false;
}
