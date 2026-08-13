import {
  canBridgeHandleSignIn,
  getBridge,
  initBridge,
  isBridgeEmbedded,
  isBridgeHost,
  registerBridgeSignInHandoff,
  resetBridgeForTests,
  shouldBridgeHandleLogin,
} from '@/services/bridge';
import type { XplBridge, XplBridgeTokenEvent } from '@/types/xpl-bridge';
import type { BridgeSessionResponse } from '@/api/types/bridge.api.types';

function mockXplBridge(overrides: Partial<XplBridge> = {}): XplBridge {
  return {
    ready: jest.fn(),
    ...overrides,
  } as XplBridge;
}

function sessionResponse(): BridgeSessionResponse {
  return {
    access_token: 'passport-token',
    token_type: 'Bearer',
    expires_in: 2592000,
    user: { id: 1, email: 'op@example.com' },
    brand_context: { account_id: 1000 },
  };
}

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('services/bridge', () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    resetBridgeForTests();
    delete (window as { XplBridge?: XplBridge }).XplBridge;
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    delete (window as { XplBridge?: XplBridge }).XplBridge;
    errorSpy.mockRestore();
  });

  describe('initBridge', () => {
    it('initialises the SDK when the flag is on and window.XplBridge is present', () => {
      const bridge = mockXplBridge();
      window.XplBridge = bridge;

      const result = initBridge({ enabled: true });

      expect(bridge.ready).toHaveBeenCalledTimes(1);
      expect(result).toBe(bridge);
      expect(isBridgeEmbedded()).toBe(true);
      expect(getBridge()).toBe(bridge);
    });

    it('does nothing when the flag is off, even if window.XplBridge exists', () => {
      const bridge = mockXplBridge();
      window.XplBridge = bridge;

      const result = initBridge({ enabled: false });

      expect(bridge.ready).not.toHaveBeenCalled();
      expect(result).toBeNull();
      expect(isBridgeEmbedded()).toBe(false);
      expect(getBridge()).toBeNull();
    });

    it('treats a missing enabled option as off (no SDK calls)', () => {
      const bridge = mockXplBridge();
      window.XplBridge = bridge;

      const result = initBridge();

      expect(bridge.ready).not.toHaveBeenCalled();
      expect(result).toBeNull();
      expect(isBridgeEmbedded()).toBe(false);
    });

    it('does not initialise when window.XplBridge is absent, even with the flag on', () => {
      const result = initBridge({ enabled: true });

      expect(result).toBeNull();
      expect(isBridgeEmbedded()).toBe(false);
      expect(getBridge()).toBeNull();
    });

    it('reverts to not-embedded when a later call disables the flag', () => {
      const bridge = mockXplBridge();
      window.XplBridge = bridge;

      initBridge({ enabled: true });
      expect(isBridgeEmbedded()).toBe(true);

      initBridge({ enabled: false });
      expect(isBridgeEmbedded()).toBe(false);
      expect(getBridge()).toBeNull();
    });

    it('does not mark embedded when ready() throws synchronously', () => {
      const bridge = mockXplBridge({
        ready: jest.fn(() => {
          throw new Error('handshake failed');
        }),
      });
      window.XplBridge = bridge;

      const result = initBridge({ enabled: true });

      expect(result).toBeNull();
      expect(isBridgeEmbedded()).toBe(false);
      expect(errorSpy).toHaveBeenCalled();
    });

    it('stays embedded but logs when ready() rejects asynchronously', async () => {
      const bridge = mockXplBridge({
        ready: jest.fn(() =>
          Promise.reject(new Error('async handshake failed'))
        ),
      });
      window.XplBridge = bridge;

      const result = initBridge({ enabled: true });

      expect(result).toBe(bridge);
      expect(isBridgeEmbedded()).toBe(true);
      await Promise.resolve();
      await Promise.resolve();
      expect(errorSpy).toHaveBeenCalled();
    });
  });

  describe('isBridgeHost', () => {
    it('is true when window.XplBridge is present', () => {
      window.XplBridge = mockXplBridge();
      expect(isBridgeHost()).toBe(true);
    });

    it('is false in a top-level window with no SDK injected', () => {
      expect(isBridgeHost()).toBe(false);
    });
  });

  describe('registerBridgeSignInHandoff', () => {
    function makeDeps() {
      return {
        exchange: jest.fn().mockResolvedValue(sessionResponse()),
        onAuthenticated: jest.fn(),
        onError: jest.fn(),
        reportNoAccess: jest.fn(),
        storage: { setItem: jest.fn(), getItem: jest.fn() },
      };
    }

    it('registers onToken and runs the exchange for a delivered token', async () => {
      let handler: ((event: XplBridgeTokenEvent) => void) | undefined;
      const bridge = mockXplBridge({
        onToken: jest.fn((cb) => {
          handler = cb;
        }),
      });
      const deps = makeDeps();

      const registered = registerBridgeSignInHandoff(bridge, deps);

      expect(registered).toBe(true);
      expect(bridge.onToken).toHaveBeenCalledTimes(1);

      handler?.({ token: 'xas-jwt' });
      await flushPromises();

      expect(deps.exchange).toHaveBeenCalledWith('xas-jwt');
      expect(deps.onAuthenticated).toHaveBeenCalledTimes(1);
    });

    it('ignores a token event with no token', async () => {
      let handler: ((event: XplBridgeTokenEvent) => void) | undefined;
      const bridge = mockXplBridge({
        onToken: jest.fn((cb) => {
          handler = cb;
        }),
      });
      const deps = makeDeps();

      registerBridgeSignInHandoff(bridge, deps);
      handler?.({ token: '' });
      await flushPromises();

      expect(deps.exchange).not.toHaveBeenCalled();
    });

    it('does nothing and returns false when the SDK has no onToken', () => {
      const deps = makeDeps();
      expect(registerBridgeSignInHandoff(mockXplBridge(), deps)).toBe(false);
      expect(registerBridgeSignInHandoff(null, deps)).toBe(false);
    });
  });

  describe('canBridgeHandleSignIn', () => {
    it('is true only when the SDK is present and exposes onToken', () => {
      expect(
        canBridgeHandleSignIn({
          XplBridge: mockXplBridge(),
        } as unknown as Window)
      ).toBe(false);
      expect(
        canBridgeHandleSignIn({
          XplBridge: mockXplBridge({ onToken: jest.fn() }),
        } as unknown as Window)
      ).toBe(true);
      expect(canBridgeHandleSignIn({} as unknown as Window)).toBe(false);
    });
  });

  describe('shouldBridgeHandleLogin', () => {
    it('defers to Bridge (default host) only when the SDK can run the handshake', async () => {
      // No override: exercises the default canBridgeHandleSignIn host check.
      window.XplBridge = mockXplBridge({ onToken: jest.fn() });
      await expect(
        shouldBridgeHandleLogin({ getFlag: () => true })
      ).resolves.toBe(true);

      window.XplBridge = mockXplBridge(); // no onToken
      await expect(
        shouldBridgeHandleLogin({ getFlag: () => true })
      ).resolves.toBe(false);
    });

    it('is false when not an embedded host (normal login flow proceeds)', async () => {
      const getFlag = jest.fn().mockReturnValue(true);
      const result = await shouldBridgeHandleLogin({
        getFlag,
        host: () => false,
      });
      expect(result).toBe(false);
    });

    it('is true when embedded and the flag is already on', async () => {
      const loadFlags = jest.fn();
      const result = await shouldBridgeHandleLogin({
        getFlag: () => true,
        loadFlags,
        host: () => true,
      });
      expect(result).toBe(true);
      expect(loadFlags).not.toHaveBeenCalled();
    });

    it('loads flags when unresolved, then defers to Bridge if enabled', async () => {
      let flag: boolean | null = null;
      const loadFlags = jest.fn().mockImplementation(async () => {
        flag = true;
      });
      const result = await shouldBridgeHandleLogin({
        getFlag: () => flag,
        loadFlags,
        host: () => true,
      });
      expect(loadFlags).toHaveBeenCalledTimes(1);
      expect(result).toBe(true);
    });

    it('keeps the normal login flow when the flag stays off (rollback contract)', async () => {
      const result = await shouldBridgeHandleLogin({
        getFlag: () => false,
        loadFlags: jest.fn(),
        host: () => true,
      });
      expect(result).toBe(false);
    });

    it('does not strand the tab when loading flags fails', async () => {
      const result = await shouldBridgeHandleLogin({
        getFlag: () => null,
        loadFlags: jest.fn().mockRejectedValue(new Error('configcat down')),
        host: () => true,
      });
      expect(result).toBe(false);
    });
  });
});
