/**
 * Mutable store reference for account-scope request rewriting.
 *
 * AuthAxios cannot statically import the Vuex store: it sits on the
 * `store → actions → api → AuthAxios` import chain, so a static import would
 * create a circular dependency. CommonJS `require` is also unavailable in the
 * Vite ESM browser runtime.
 *
 * Instead, `store/index` binds the live store into this module after creation.
 * AuthAxios reads it synchronously at request time.
 */
export interface AccountScopeStoreLike {
  getters?: {
    featureFlags?: { multiAccountEnabled?: boolean | null };
    routeAccountId?: string | number | null;
  };
  dispatch?: (type: string, payload?: unknown) => Promise<unknown>;
}

let storeRef: AccountScopeStoreLike | null = null;

export function setAccountScopeStore(
  store: AccountScopeStoreLike | null
): void {
  storeRef = store;
}

export function getAccountScopeStore(): AccountScopeStoreLike | null {
  return storeRef;
}
