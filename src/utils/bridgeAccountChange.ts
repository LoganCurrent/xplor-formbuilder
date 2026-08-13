/**
 * Bridge Hub `account-select` consumption (BTQ2-102 / T50).
 * Maps host account identity to a BrandBot numeric account_id via memberships.
 * @see https://platform.xplordocs.com/bridge/special-cases/account-select
 */

export const BRANDBOT_VENDOR = 'brandbot';
export const BRIDGE_ACCOUNT_SELECT_EVENT = 'account-select';

export interface BridgeAccountSelectPayload {
  xas_acct?: string | null;
  av_and_id?: string | null;
  name?: string | null;
}

export interface MembershipLike {
  id: number | string;
  [key: string]: unknown;
}

export interface XplBridgeLike {
  on?: (
    event: string,
    callback: (payload: BridgeAccountSelectPayload) => void
  ) => (() => void) | void;
  off?: (
    event: string,
    callback: (payload: BridgeAccountSelectPayload) => void
  ) => void;
}

export interface ParsedAvAndId {
  vendor: string;
  id: string;
}

/** Parse `vendor:id` (e.g. `brandbot:1002`). */
export function parseAvAndId(avAndId: unknown): ParsedAvAndId | null {
  if (typeof avAndId !== 'string') {
    return null;
  }
  const trimmed = avAndId.trim();
  const separatorIndex = trimmed.indexOf(':');
  if (separatorIndex <= 0) {
    return null;
  }
  const vendor = trimmed.slice(0, separatorIndex).trim().toLowerCase();
  const id = trimmed.slice(separatorIndex + 1).trim();
  if (!vendor || !id) {
    return null;
  }
  return { vendor, id };
}

function toPositiveAccountId(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

const MEMBERSHIP_XAS_KEYS = [
  'xas_acct',
  'xas_account_uuid',
  'xas_account_id',
  'xas_uuid',
  'uuid',
  'account_uuid',
  'external_id',
];

function membershipXasIdentifiers(membership: MembershipLike): string[] {
  const identifiers: string[] = [];
  for (const key of MEMBERSHIP_XAS_KEYS) {
    const value = membership?.[key];
    if (typeof value === 'string' && value.trim()) {
      identifiers.push(value.trim().toLowerCase());
    }
  }
  return identifiers;
}

export interface ResolveBridgeAccountIdOptions {
  vendor?: string;
}

/**
 * Resolve Bridge payload → BrandBot account_id.
 * Order: brandbot av_and_id → xas_acct → full av_and_id match.
 */
export function resolveBridgeAccountId(
  payload: BridgeAccountSelectPayload | null | undefined,
  memberships: MembershipLike[] | null | undefined,
  { vendor = BRANDBOT_VENDOR }: ResolveBridgeAccountIdOptions = {}
): number | null {
  if (!payload || typeof payload !== 'object') {
    return null;
  }
  const list = Array.isArray(memberships) ? memberships : [];
  const targetVendor = vendor.trim().toLowerCase();

  const parsed = parseAvAndId(payload.av_and_id);
  if (parsed && parsed.vendor === targetVendor) {
    const directId = toPositiveAccountId(parsed.id);
    if (directId != null) {
      const inMemberships = list.some(
        (membership) => toPositiveAccountId(membership.id) === directId
      );
      // Empty list: trust host id (memberships failed to load).
      if (inMemberships || list.length === 0) {
        return directId;
      }
    }
  }

  const xasAcct =
    typeof payload.xas_acct === 'string'
      ? payload.xas_acct.trim().toLowerCase()
      : '';
  if (xasAcct) {
    const match = list.find((membership) =>
      membershipXasIdentifiers(membership).includes(xasAcct)
    );
    if (match) {
      const matchedId = toPositiveAccountId(match.id);
      if (matchedId != null) {
        return matchedId;
      }
    }
  }

  if (typeof payload.av_and_id === 'string' && payload.av_and_id.trim()) {
    const avAndId = payload.av_and_id.trim().toLowerCase();
    const match = list.find((membership) => {
      const candidate = membership?.av_and_id;
      return (
        typeof candidate === 'string' &&
        candidate.trim().toLowerCase() === avAndId
      );
    });
    if (match) {
      const matchedId = toPositiveAccountId(match.id);
      if (matchedId != null) {
        return matchedId;
      }
    }
  }

  return null;
}

/** True when running in an iframe (Bridge BMS shell). */
export function isBridgeEmbedded(win: Window = window): boolean {
  try {
    return win.self !== win.top;
  } catch {
    return true;
  }
}

/** Subscribe to Bridge `account-select`; returns unsubscribe. */
export function subscribeBridgeAccountSelect(
  bridge: XplBridgeLike | null | undefined,
  handler: (payload: BridgeAccountSelectPayload) => void
): () => void {
  if (!bridge || typeof bridge.on !== 'function') {
    return () => {};
  }
  const unsubscribe = bridge.on(BRIDGE_ACCOUNT_SELECT_EVENT, handler);
  if (typeof unsubscribe === 'function') {
    return unsubscribe;
  }
  return () => {
    if (typeof bridge.off === 'function') {
      bridge.off(BRIDGE_ACCOUNT_SELECT_EVENT, handler);
    }
  };
}

export interface WhenBridgeReadyOptions {
  intervalMs?: number;
  maxAttempts?: number;
  setIntervalFn?: (
    callback: () => void,
    ms: number
  ) => ReturnType<typeof setInterval>;
  clearIntervalFn?: (id: ReturnType<typeof setInterval>) => void;
}

/** Poll until `window.XplBridge` exists (or maxAttempts). */
export function whenBridgeReady(
  getBridge: () => XplBridgeLike | null | undefined,
  onReady: (bridge: XplBridgeLike) => void,
  {
    intervalMs = 100,
    maxAttempts = 50,
    setIntervalFn = setInterval,
    clearIntervalFn = clearInterval,
  }: WhenBridgeReadyOptions = {}
): () => void {
  const immediate = getBridge();
  if (immediate) {
    onReady(immediate);
    return () => {};
  }

  let attempts = 0;
  let timerId: ReturnType<typeof setInterval> | undefined;

  const cancel = () => {
    if (timerId !== undefined) {
      clearIntervalFn(timerId);
      timerId = undefined;
    }
  };

  timerId = setIntervalFn(() => {
    attempts += 1;
    const bridge = getBridge();
    if (bridge) {
      cancel();
      onReady(bridge);
      return;
    }
    if (attempts >= maxAttempts) {
      cancel();
    }
  }, intervalMs);

  return cancel;
}
