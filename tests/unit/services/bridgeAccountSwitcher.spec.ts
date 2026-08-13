import {
  BRIDGE_ACCOUNTS_PAGE_LIMIT,
  BRIDGE_ACCOUNT_SELECTED_EVENT,
  BRIDGE_SELECTED_ACCOUNT_KEY,
  mapAccountsToOptions,
  readBrandAccountId,
  registerBridgeAccountSwitcher,
  reportBridgeNoAccess,
} from '@/services/bridgeAccountSwitcher';
import { readBridgeBrandContext } from '@/services/bridgeHandshake';
import type {
  BrandScopedAccount,
  BrandScopedAccountsResponse,
} from '@/api/types/accounts.brandScoped.api.types';
import type {
  XplBridge,
  XplBridgeAccountSelectPayload,
} from '@/types/xpl-bridge';

jest.mock('@/services/bridgeHandshake', () => ({
  readBridgeBrandContext: jest.fn(),
}));

const mockedReadBrandContext = readBridgeBrandContext as jest.MockedFunction<
  typeof readBridgeBrandContext
>;

type Listener = (payload: XplBridgeAccountSelectPayload) => void;

interface FakeBridge extends XplBridge {
  emit: (event: string, payload?: XplBridgeAccountSelectPayload) => void;
  listenerCount: (event: string) => number;
}

function createBridge(overrides: Partial<XplBridge> = {}): FakeBridge {
  const listeners = new Map<string, Set<Listener>>();
  return {
    ready: jest.fn(),
    reportNoAccess: jest.fn(),
    accountSelectApplied: jest.fn(),
    on(event: string, handler: Listener) {
      if (!listeners.has(event)) {
        listeners.set(event, new Set());
      }
      listeners.get(event)!.add(handler);
      return () => listeners.get(event)?.delete(handler);
    },
    emit(event: string, payload: XplBridgeAccountSelectPayload = {}) {
      listeners.get(event)?.forEach((handler) => handler(payload));
    },
    listenerCount(event: string) {
      return listeners.get(event)?.size ?? 0;
    },
    ...overrides,
  } as FakeBridge;
}

function createStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

function accountsResponse(
  accounts: BrandScopedAccount[],
  total = accounts.length
): BrandScopedAccountsResponse {
  return {
    accounts,
    brand_context: { account_id: 1000, name: 'Bright Yoga HQ' },
    pagination: { limit: 100, offset: 0, total },
  };
}

const SAMPLE_ACCOUNTS: BrandScopedAccount[] = [
  {
    account_id: 1002,
    xas_acct: 'c3d4-0002',
    av_and_id: 'brandbot:1002',
    label: 'Bright Yoga — Downtown',
    extra: '123 Main St',
    is_hq: false,
    permission: 'admin',
  },
  {
    account_id: 1000,
    xas_acct: 'a1b2-1000',
    av_and_id: 'brandbot:1000',
    label: 'Bright Yoga HQ',
    is_hq: true,
    permission: 'admin',
  },
];

describe('services/bridgeAccountSwitcher', () => {
  let errorSpy: jest.SpyInstance;
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockedReadBrandContext.mockReset();
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
  });

  describe('mapAccountsToOptions', () => {
    it('maps to the Bridge AccountOption shape and omits absent fields', () => {
      expect(mapAccountsToOptions(SAMPLE_ACCOUNTS)).toEqual([
        {
          xas_acct: 'c3d4-0002',
          av_and_id: 'brandbot:1002',
          label: 'Bright Yoga — Downtown',
          extra: '123 Main St',
        },
        {
          xas_acct: 'a1b2-1000',
          av_and_id: 'brandbot:1000',
          label: 'Bright Yoga HQ',
        },
      ]);
    });

    it('drops entries carrying neither xas_acct nor av_and_id', () => {
      const options = mapAccountsToOptions([
        { account_id: 5, label: 'No identifiers' },
        { account_id: 6, label: 'Has one', xas_acct: 'x-6' },
      ]);
      expect(options).toEqual([{ xas_acct: 'x-6', label: 'Has one' }]);
    });
  });

  describe('readBrandAccountId', () => {
    it('reads account_id from the handshake brand context', () => {
      mockedReadBrandContext.mockReturnValue({ account_id: 1000, name: 'HQ' });
      expect(readBrandAccountId()).toBe(1000);
    });

    it('returns null when no brand context is persisted', () => {
      mockedReadBrandContext.mockReturnValue(null);
      expect(readBrandAccountId()).toBeNull();
    });
  });

  describe('reportBridgeNoAccess', () => {
    it('prefers reportNoAccess when present', () => {
      const bridge = createBridge();
      reportBridgeNoAccess(bridge);
      expect(bridge.reportNoAccess).toHaveBeenCalledTimes(1);
    });

    it('falls back to showNoAccount when reportNoAccess is absent', () => {
      const showNoAccount = jest.fn();
      const bridge = createBridge({
        reportNoAccess: undefined,
        showNoAccount,
      });
      reportBridgeNoAccess(bridge);
      expect(showNoAccount).toHaveBeenCalledTimes(1);
    });
  });

  describe('onRequestAccounts', () => {
    it('returns the mapped brand-scoped list, scoped to the stored brand id', async () => {
      const bridge = createBridge();
      const fetchAccounts = jest
        .fn()
        .mockResolvedValue(accountsResponse(SAMPLE_ACCOUNTS));

      registerBridgeAccountSwitcher(bridge, {
        getBrandAccountId: () => 1000,
        fetchAccounts,
      });

      const options = await bridge.onRequestAccounts!();

      expect(fetchAccounts).toHaveBeenCalledWith(1000);
      expect(options).toEqual(mapAccountsToOptions(SAMPLE_ACCOUNTS));
      expect(bridge.reportNoAccess).not.toHaveBeenCalled();
    });

    it('calls reportNoAccess and returns [] when pagination.total === 0', async () => {
      const bridge = createBridge();
      const fetchAccounts = jest
        .fn()
        .mockResolvedValue(accountsResponse([], 0));

      registerBridgeAccountSwitcher(bridge, {
        getBrandAccountId: () => 1000,
        fetchAccounts,
      });

      const options = await bridge.onRequestAccounts!();

      expect(options).toEqual([]);
      expect(bridge.reportNoAccess).toHaveBeenCalledTimes(1);
    });

    it('does NOT call reportNoAccess for an empty page when total > 0', async () => {
      const bridge = createBridge();
      const fetchAccounts = jest
        .fn()
        .mockResolvedValue(accountsResponse([], 25));

      registerBridgeAccountSwitcher(bridge, {
        getBrandAccountId: () => 1000,
        fetchAccounts,
      });

      const options = await bridge.onRequestAccounts!();

      expect(options).toEqual([]);
      expect(bridge.reportNoAccess).not.toHaveBeenCalled();
    });

    it('returns [] without fetching when no brand context is available', async () => {
      const bridge = createBridge();
      const fetchAccounts = jest.fn();

      registerBridgeAccountSwitcher(bridge, {
        getBrandAccountId: () => null,
        fetchAccounts,
      });

      const options = await bridge.onRequestAccounts!();

      expect(options).toEqual([]);
      expect(fetchAccounts).not.toHaveBeenCalled();
      expect(bridge.reportNoAccess).not.toHaveBeenCalled();
    });

    it('returns [] and does not report no-access when the fetch fails', async () => {
      const bridge = createBridge();
      const fetchAccounts = jest.fn().mockRejectedValue(new Error('boom'));

      registerBridgeAccountSwitcher(bridge, {
        getBrandAccountId: () => 1000,
        fetchAccounts,
      });

      const options = await bridge.onRequestAccounts!();

      expect(options).toEqual([]);
      expect(bridge.reportNoAccess).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalled();
    });

    it('defaults to the handshake brand context and full page limit', async () => {
      mockedReadBrandContext.mockReturnValue({ account_id: 1000 });
      const bridge = createBridge();
      const fetchAccounts = jest
        .fn()
        .mockResolvedValue(accountsResponse(SAMPLE_ACCOUNTS));

      // getBrandAccountId defaults to readBrandAccountId(); fetchAccounts injected.
      registerBridgeAccountSwitcher(bridge, { fetchAccounts });

      await bridge.onRequestAccounts!();
      expect(fetchAccounts).toHaveBeenCalledWith(1000);
      expect(BRIDGE_ACCOUNTS_PAGE_LIMIT).toBe(500);
    });
  });

  describe('account-select lifecycle', () => {
    it('stores the selection, emits the app event, and acknowledges to Bridge', () => {
      const bridge = createBridge();
      const storage = createStorage();
      const onAccountSelected = jest.fn();
      const payload = { xas_acct: 'c3d4-0002', name: 'Downtown' };

      registerBridgeAccountSwitcher(bridge, { storage, onAccountSelected });
      bridge.emit('account-select', payload);

      expect(
        JSON.parse(storage.getItem(BRIDGE_SELECTED_ACCOUNT_KEY) as string)
      ).toEqual(payload);
      expect(onAccountSelected).toHaveBeenCalledWith(payload);
      expect(bridge.accountSelectApplied).toHaveBeenCalledTimes(1);
    });

    it('dispatches the default window event when no handler is injected', () => {
      const bridge = createBridge();
      const dispatchSpy = jest.spyOn(window, 'dispatchEvent');
      const payload = { av_and_id: 'brandbot:1002', name: 'Downtown' };

      registerBridgeAccountSwitcher(bridge, { storage: createStorage() });
      bridge.emit('account-select', payload);

      const event = dispatchSpy.mock.calls
        .map((call) => call[0])
        .find(
          (candidate): candidate is CustomEvent =>
            candidate.type === BRIDGE_ACCOUNT_SELECTED_EVENT
        );
      expect(event?.detail).toEqual(payload);
      dispatchSpy.mockRestore();
    });

    it('does not throw when the SDK lacks accountSelectApplied', () => {
      const bridge = createBridge({ accountSelectApplied: undefined });
      registerBridgeAccountSwitcher(bridge, { storage: createStorage() });
      expect(() =>
        bridge.emit('account-select', { xas_acct: 'c3d4-0002' })
      ).not.toThrow();
    });

    it('invokes the started handler on account-select-started', () => {
      const bridge = createBridge();
      const onAccountSelectStarted = jest.fn();

      registerBridgeAccountSwitcher(bridge, { onAccountSelectStarted });
      bridge.emit('account-select-started', { name: 'Downtown' });

      expect(onAccountSelectStarted).toHaveBeenCalledWith({ name: 'Downtown' });
    });

    it('logs and forwards account-select-error gracefully', () => {
      const bridge = createBridge();
      const onAccountSelectError = jest.fn();
      const payload = { xas_acct: 'c3d4-0002' };

      registerBridgeAccountSwitcher(bridge, { onAccountSelectError });
      bridge.emit('account-select-error', payload);

      expect(onAccountSelectError).toHaveBeenCalledWith(payload);
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe('cleanup', () => {
    it('detaches all subscriptions and clears the handler', () => {
      const bridge = createBridge();
      const cleanup = registerBridgeAccountSwitcher(bridge, {});

      expect(typeof bridge.onRequestAccounts).toBe('function');
      expect(bridge.listenerCount('account-select')).toBe(1);

      cleanup();

      expect(bridge.onRequestAccounts).toBeUndefined();
      expect(bridge.listenerCount('account-select')).toBe(0);
      expect(bridge.listenerCount('account-select-started')).toBe(0);
      expect(bridge.listenerCount('account-select-error')).toBe(0);
    });

    it('degrades to no-ops against an SDK missing on/onRequestAccounts', () => {
      const bridge = { ready: jest.fn() } as unknown as XplBridge;
      const cleanup = registerBridgeAccountSwitcher(bridge, {});
      expect(typeof bridge.onRequestAccounts).toBe('function');
      expect(() => cleanup()).not.toThrow();
    });
  });
});
