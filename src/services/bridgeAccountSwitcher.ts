/**
 * Xplor Bridge account switcher (T8 — BTQ2-126).
 *
 * Drives the Bridge-owned account switcher from Xplor Growth. It supplies the
 * brand-scoped account list to Bridge via `onRequestAccounts` (fetching
 * `GET /api/v2/accounts` scoped to the brand HQ `account_id` the sign-in
 * handshake (T7) persisted, mapping to Bridge `AccountOption`s, and raising the
 * shell no-access state when the brand has no accessible accounts), and reacts
 * to the `account-select*` event lifecycle.
 *
 * Scope boundary (plan §9): the `account-select` handler here stays minimal —
 * it stores the selection, emits an app-level event, and acknowledges to
 * Bridge. The per-tab context switch and URL navigation are owned by the
 * *Stateless Multi-Account Sessions* milestone, which subscribes to the same
 * event independently.
 *
 * @see https://platform.xplordocs.com/bridge/special-cases/account-select
 */

import { fetchBrandScopedAccounts } from '@/api/accounts.brandScoped.api';
import type {
  BrandScopedAccount,
  BrandScopedAccountsResponse,
} from '@/api/types/accounts.brandScoped.api.types';
import { readBridgeBrandContext } from '@/services/bridgeHandshake';
import type {
  AccountOption,
  XplBridge,
  XplBridgeAccountSelectPayload,
} from '@/types/xpl-bridge';

/** The switcher fetches the full brand list in one page (endpoint max is 500). */
export const BRIDGE_ACCOUNTS_PAGE_LIMIT = 500;

/** `localStorage` key holding the last account the operator picked in the switcher. */
export const BRIDGE_SELECTED_ACCOUNT_KEY = 'bridge_selected_account';

/** App-level event dispatched on `window` when an account is selected in the switcher. */
export const BRIDGE_ACCOUNT_SELECTED_EVENT = 'bridge:account-selected';

const ACCOUNT_SELECT_STARTED = 'account-select-started';
const ACCOUNT_SELECT = 'account-select';
const ACCOUNT_SELECT_ERROR = 'account-select-error';

export interface BridgeAccountSwitcherDeps {
  /** Resolve the brand HQ `account_id` used to scope the list (default: handshake brand context). */
  getBrandAccountId?: () => number | string | null;
  /** Fetch the brand-scoped list (default: `GET /api/v2/accounts`). */
  fetchAccounts?: (
    brandAccountId: number | string
  ) => Promise<BrandScopedAccountsResponse>;
  /** Called when the operator confirms a selection (default: dispatch a `window` event). */
  onAccountSelected?: (payload: XplBridgeAccountSelectPayload) => void;
  /** Called immediately on confirm, before the account scope loads. */
  onAccountSelectStarted?: (payload: XplBridgeAccountSelectPayload) => void;
  /** Called when the account scope fails to load. */
  onAccountSelectError?: (payload: XplBridgeAccountSelectPayload) => void;
  storage?: Pick<Storage, 'setItem'>;
}

interface ResolvedDeps {
  getBrandAccountId: () => number | string | null;
  fetchAccounts: (
    brandAccountId: number | string
  ) => Promise<BrandScopedAccountsResponse>;
  onAccountSelected: (payload: XplBridgeAccountSelectPayload) => void;
  onAccountSelectStarted: (payload: XplBridgeAccountSelectPayload) => void;
  onAccountSelectError: (payload: XplBridgeAccountSelectPayload) => void;
  storage: Pick<Storage, 'setItem'> | null;
}

/** Read the brand HQ `account_id` persisted by the handshake, or `null`. */
export function readBrandAccountId(): number | string | null {
  const brandContext = readBridgeBrandContext();
  const accountId = brandContext?.account_id;
  return accountId === undefined || accountId === null ? null : accountId;
}

/**
 * Map the endpoint's accounts to Bridge `AccountOption`s. Entries missing both
 * identifiers are dropped — Bridge requires at least one of `xas_acct` /
 * `av_and_id`, so an unusable option is worse than an absent one.
 */
export function mapAccountsToOptions(
  accounts: BrandScopedAccount[]
): AccountOption[] {
  return accounts
    .filter((account) => Boolean(account.xas_acct || account.av_and_id))
    .map((account) => {
      const option: AccountOption = { label: account.label };
      if (account.xas_acct) {
        option.xas_acct = account.xas_acct;
      }
      if (account.av_and_id) {
        option.av_and_id = account.av_and_id;
      }
      if (account.extra) {
        option.extra = account.extra;
      }
      return option;
    });
}

/**
 * Raise Bridge's shell-level no-access state. Prefers `reportNoAccess()` (plan
 * naming) and falls back to the SDK's documented `showNoAccount()`.
 */
export function reportBridgeNoAccess(bridge: XplBridge): void {
  if (typeof bridge.reportNoAccess === 'function') {
    bridge.reportNoAccess();
    return;
  }
  if (typeof bridge.showNoAccount === 'function') {
    bridge.showNoAccount();
  }
}

function getSafeStorage(): Pick<Storage, 'setItem'> | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function defaultOnAccountSelected(
  payload: XplBridgeAccountSelectPayload
): void {
  if (
    typeof window === 'undefined' ||
    typeof window.dispatchEvent !== 'function'
  ) {
    return;
  }
  window.dispatchEvent(
    new CustomEvent(BRIDGE_ACCOUNT_SELECTED_EVENT, { detail: payload })
  );
}

function resolveDeps(deps: BridgeAccountSwitcherDeps): ResolvedDeps {
  return {
    getBrandAccountId: deps.getBrandAccountId ?? readBrandAccountId,
    fetchAccounts:
      deps.fetchAccounts ??
      ((brandAccountId) =>
        fetchBrandScopedAccounts({
          brand: { account_id: brandAccountId },
          limit: BRIDGE_ACCOUNTS_PAGE_LIMIT,
        })),
    onAccountSelected: deps.onAccountSelected ?? defaultOnAccountSelected,
    onAccountSelectStarted: deps.onAccountSelectStarted ?? (() => undefined),
    onAccountSelectError: deps.onAccountSelectError ?? (() => undefined),
    storage: deps.storage ?? getSafeStorage(),
  };
}

/**
 * Resolve the `AccountOption[]` for `onRequestAccounts`. Returns an empty list
 * (never rejects) so the switcher shows an empty state rather than hanging.
 * Calls `reportNoAccess()` only when the brand has zero accessible accounts
 * across all pages (`pagination.total === 0`) — an empty current page with a
 * non-zero total is a pagination artifact, not a no-access state.
 */
export async function resolveAccountOptions(
  bridge: XplBridge,
  deps: ResolvedDeps
): Promise<AccountOption[]> {
  const brandAccountId = deps.getBrandAccountId();
  if (
    brandAccountId === null ||
    brandAccountId === undefined ||
    brandAccountId === ''
  ) {
    console.warn('[bridge] account switcher: no brand context available');
    return [];
  }

  let response: BrandScopedAccountsResponse;
  try {
    response = await deps.fetchAccounts(brandAccountId);
  } catch (error) {
    console.error('[bridge] account switcher: failed to fetch accounts', error);
    return [];
  }

  if (response.pagination?.total === 0) {
    reportBridgeNoAccess(bridge);
    return [];
  }

  return mapAccountsToOptions(response.accounts ?? []);
}

function persistSelectedAccount(
  storage: Pick<Storage, 'setItem'> | null,
  payload: XplBridgeAccountSelectPayload
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(BRIDGE_SELECTED_ACCOUNT_KEY, JSON.stringify(payload));
  } catch {
    // Storing the selection is best-effort; a quota/private-mode failure must
    // not stop the app-level event or the acknowledgement to Bridge.
  }
}

function subscribe(
  bridge: XplBridge,
  event: string,
  handler: (payload: XplBridgeAccountSelectPayload) => void
): () => void {
  if (typeof bridge.on !== 'function') {
    return () => undefined;
  }
  const unsubscribe = bridge.on(event, handler);
  if (typeof unsubscribe === 'function') {
    return unsubscribe;
  }
  return () => {
    if (typeof bridge.off === 'function') {
      bridge.off(event, handler);
    }
  };
}

/**
 * Wire the Bridge account switcher onto `bridge`: assign `onRequestAccounts` so
 * Bridge can pull the brand-scoped list, and subscribe to the `account-select*`
 * lifecycle. Returns a cleanup fn that detaches the subscriptions and clears the
 * handler. Safe against an SDK build missing `on`/`onRequestAccounts` (each
 * wiring step degrades to a no-op).
 */
export function registerBridgeAccountSwitcher(
  bridge: XplBridge,
  deps: BridgeAccountSwitcherDeps = {}
): () => void {
  const resolved = resolveDeps(deps);

  bridge.onRequestAccounts = () => resolveAccountOptions(bridge, resolved);

  const unsubscribers = [
    subscribe(bridge, ACCOUNT_SELECT_STARTED, (payload) => {
      resolved.onAccountSelectStarted(payload);
    }),
    subscribe(bridge, ACCOUNT_SELECT, (payload) => {
      // Minimal per plan §9: store + emit + acknowledge. Navigation and per-tab
      // context are owned by the Stateless Multi-Account Sessions milestone.
      persistSelectedAccount(resolved.storage, payload);
      resolved.onAccountSelected(payload);
      if (typeof bridge.accountSelectApplied === 'function') {
        try {
          bridge.accountSelectApplied();
        } catch (error) {
          console.error('[bridge] accountSelectApplied() failed', error);
        }
      }
    }),
    subscribe(bridge, ACCOUNT_SELECT_ERROR, (payload) => {
      console.error('[bridge] account-select failed', payload);
      resolved.onAccountSelectError(payload);
    }),
  ];

  return () => {
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    if (bridge.onRequestAccounts) {
      bridge.onRequestAccounts = undefined;
    }
  };
}
