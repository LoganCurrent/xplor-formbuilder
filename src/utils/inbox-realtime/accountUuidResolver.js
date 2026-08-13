import { getAccountScopedUser } from '@/api/users.api';

/** @type {Map<number, string>} */
const accountUuidCache = new Map();

/** Clears the path-scoped account UUID cache (for tests). */
export function clearAccountUuidCache() {
  accountUuidCache.clear();
}

function sessionAccountUuid(state) {
  return state.user?.current_account?.uuid ?? null;
}

function sessionAccountId(state) {
  return state.user?.current_account?.id ?? null;
}

function accountIdsMatch(left, right) {
  if (left == null || right == null) {
    return false;
  }
  return String(left) === String(right);
}

/**
 * Resolve the account UUID for inbox WebSocket authorization.
 *
 * Uses `featureFlags.multiAccountEnabled === true` only (not `useBridgeHub`).
 * Never returns a numeric account id — only `current_account.uuid`.
 *
 * @param {{ state: object, getters: { accountContextId?: string|number|null } }} context
 * @returns {Promise<string|null>}
 */
export async function resolveAccountUuid({ state, getters }) {
  const multiAccountEnabled = state.featureFlags?.multiAccountEnabled === true;

  if (!multiAccountEnabled) {
    return sessionAccountUuid(state);
  }

  const accountContextId = getters?.accountContextId ?? null;
  const sessionId = sessionAccountId(state);

  if (
    accountContextId == null ||
    accountIdsMatch(accountContextId, sessionId)
  ) {
    return sessionAccountUuid(state);
  }

  const cacheKey = Number(accountContextId);
  if (!Number.isNaN(cacheKey) && accountUuidCache.has(cacheKey)) {
    return accountUuidCache.get(cacheKey);
  }

  const scopedUser = await getAccountScopedUser(accountContextId);
  const uuid = scopedUser?.current_account?.uuid ?? null;

  if (uuid != null && !Number.isNaN(cacheKey)) {
    accountUuidCache.set(cacheKey, uuid);
  }

  return uuid;
}
