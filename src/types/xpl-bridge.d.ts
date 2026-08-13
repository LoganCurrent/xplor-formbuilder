/**
 * Type declarations for the Xplor Bridge SDK (`window.XplBridge`).
 *
 * Bridge is the Xplor SDK that hosts products as iframes inside a BMS shell
 * (the same host-app pattern as Shopify App Bridge). The SDK is injected by the
 * Bridge parent shell and exposes a framework-agnostic global on `window`.
 *
 * The concrete npm package name/version is confirmed with the Platform team
 * during Hub onboarding (see T6 / plan §8). Until that package is wired in,
 * this ambient declaration lets TypeScript recognise `window.XplBridge` so the
 * Bridge bootstrap (T6), the sign-in handoff (T7), and the account handoff (T8)
 * can be authored against a stable surface. Only the members needed today are
 * typed; extend this as later tasks consume more of the SDK.
 */

/** Payload delivered by the Bridge shell when it hands off a signed-in session. */
export interface XplBridgeTokenEvent {
  token: string;
  [key: string]: unknown;
}

/** Request from the Bridge shell for the accounts available in the active brand context. */
export interface XplBridgeAccountsRequest {
  brandId?: string;
  [key: string]: unknown;
}

/**
 * One selectable account supplied to the Bridge-owned account switcher. Every
 * entry must carry at least one of `xas_acct` / `av_and_id`; Bridge uses
 * `xas_acct` when both are present.
 * @see https://platform.xplordocs.com/bridge/special-cases/account-select
 */
export interface AccountOption {
  /** The account's XAS UUID. */
  xas_acct?: string;
  /** `vendor:id` identifier (e.g. `brandbot:1002`). */
  av_and_id?: string;
  /** Human-readable account name shown in the chooser. */
  label: string;
  /** Optional muted secondary line (e.g. address); also searchable. */
  extra?: string;
}

/** Payload delivered with each `account-select*` event: the selected account's identity. */
export interface XplBridgeAccountSelectPayload {
  xas_acct?: string;
  av_and_id?: string;
  name?: string;
  [key: string]: unknown;
}

/** Account-select lifecycle events emitted on the Bridge client bus. */
export type XplBridgeAccountSelectEvent =
  | 'account-select-started'
  | 'account-select'
  | 'account-select-applied'
  | 'account-select-error';

export interface XplBridge {
  /**
   * Signals to the Bridge parent shell that the embedded Hub has loaded and is
   * ready to receive events. Resolves once the handshake with the shell
   * completes. Returns `void`/`Promise<void>` depending on the SDK build.
   */
  ready(): void | Promise<void>;

  /**
   * Registers a handler invoked when the Bridge shell delivers a sign-in token.
   * Wired in T7 — not used by the T6 bootstrap.
   */
  onToken?(handler: (event: XplBridgeTokenEvent) => void): void;

  /**
   * Async handler the switcher assigns (T8) so Bridge can pull the accounts the
   * user may access in the active brand. Assigned as a property per the SDK
   * contract (`XplBridge.onRequestAccounts = async () => AccountOption[]`).
   */
  onRequestAccounts?: () => AccountOption[] | Promise<AccountOption[]>;

  /**
   * Raise Bridge's shell-level no-access state (plan §2/§9): the shell renders
   * its own "no accounts for this product" state. Called by the sign-in
   * handshake (T7) when the session exchange reports no brand access, and by the
   * account handoff (T8) when the brand-scoped list is empty. The current SDK
   * exposes this as `showNoAccount()`; the plan names it `reportNoAccess()`, so
   * both are typed and callers prefer `reportNoAccess` and fall back.
   */
  reportNoAccess?(): void;
  showNoAccount?(options?: { title?: string; description?: string }): void;

  /** Subscribe to a Bridge client-bus event; returns an unsubscribe fn when supported. */
  on?(
    event: XplBridgeAccountSelectEvent | string,
    handler: (payload: XplBridgeAccountSelectPayload) => void
  ): (() => void) | void;

  /** Unsubscribe a handler previously passed to {@link on}. */
  off?(
    event: XplBridgeAccountSelectEvent | string,
    handler: (payload: XplBridgeAccountSelectPayload) => void
  ): void;

  /**
   * Acknowledge an applied account selection back to Bridge (plan T8 contract).
   * Optional and best-effort: shell-driven switches treat the `account-select`
   * event itself as the completed signal, so this is only called when the SDK
   * build exposes it.
   */
  accountSelectApplied?(): void;

  [key: string]: unknown;
}

declare global {
  interface Window {
    XplBridge?: XplBridge;
  }
}

export {};
