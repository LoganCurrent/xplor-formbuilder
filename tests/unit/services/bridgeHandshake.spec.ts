import {
  BRIDGE_ACCESS_TOKEN_KEY,
  BRIDGE_BRAND_CONTEXT_KEY,
  BRIDGE_HANDSHAKE_MAX_RETRIES,
  classifyBridgeError,
  readBridgeBrandContext,
  runBridgeSessionExchange,
  type BridgeSessionExchangeDeps,
} from '@/services/bridgeHandshake';
import type { BridgeSessionResponse } from '@/api/types/bridge.api.types';

function sessionResponse(
  overrides: Partial<BridgeSessionResponse> = {}
): BridgeSessionResponse {
  return {
    access_token: 'passport-token',
    token_type: 'Bearer',
    expires_in: 2592000,
    user: { id: 123, email: 'op@example.com', full_name: 'Op Example' },
    brand_context: {
      account_id: 1000,
      xas_acct: 'a1b2',
      name: 'Bright Yoga HQ',
      is_hq: true,
    },
    ...overrides,
  };
}

/** Axios-shaped error (`isBridgeError` reads `isAxiosError`/`response`). */
function axiosError(status: number, code?: string) {
  return {
    isAxiosError: true,
    response: {
      status,
      data: code ? { error: { code, message: `msg-${code}` } } : undefined,
    },
  };
}

interface HarnessOverrides extends Partial<BridgeSessionExchangeDeps> {
  storage?: Pick<Storage, 'setItem' | 'getItem'>;
}

function makeDeps(overrides: HarnessOverrides = {}) {
  const store: Record<string, string> = {};
  const storage = overrides.storage ?? {
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
    }),
    getItem: jest.fn((key: string) => store[key] ?? null),
  };
  const deps: BridgeSessionExchangeDeps = {
    exchange:
      overrides.exchange ?? jest.fn().mockResolvedValue(sessionResponse()),
    onAuthenticated: overrides.onAuthenticated ?? jest.fn(),
    onError: overrides.onError ?? jest.fn(),
    reportNoAccess: overrides.reportNoAccess ?? jest.fn(),
    storage,
    sleep: overrides.sleep ?? jest.fn().mockResolvedValue(undefined),
    ...(overrides.maxRetries !== undefined
      ? { maxRetries: overrides.maxRetries }
      : {}),
    ...(overrides.baseBackoffMs !== undefined
      ? { baseBackoffMs: overrides.baseBackoffMs }
      : {}),
  };
  return { deps, storage, store };
}

describe('services/bridgeHandshake', () => {
  describe('classifyBridgeError', () => {
    it.each([
      [401, 'BRIDGE_TOKEN_INVALID', 'auth-error', false],
      [401, 'BRIDGE_ISSUER_UNTRUSTED', 'auth-error', false],
      [401, 'BRIDGE_TOKEN_MISSING', 'auth-error', false],
      [403, 'NO_BRAND_ACCESS', 'no-access', false],
      [403, 'USER_NOT_FOUND', 'user-not-found', false],
      [404, 'BRAND_NOT_FOUND', 'no-access', false],
      [502, 'XAS_UNAVAILABLE', 'transient-error', true],
      [503, 'BRIDGE_ENDPOINT_DISABLED', 'transient-error', false],
      [500, null, 'transient-error', false],
    ])('%s/%s → %s (retryable=%s)', (status, code, outcome, retryable) => {
      expect(
        classifyBridgeError(status as number, code as string | null)
      ).toEqual({
        outcome,
        retryable,
      });
    });
  });

  describe('runBridgeSessionExchange — success', () => {
    it('stores the bearer token + brand context and hydrates the session', async () => {
      const response = sessionResponse();
      const { deps, storage, store } = makeDeps({
        exchange: jest.fn().mockResolvedValue(response),
      });

      const outcome = await runBridgeSessionExchange('xas-jwt', deps);

      expect(outcome).toBe('authenticated');
      expect(deps.exchange).toHaveBeenCalledWith('xas-jwt');
      expect(storage.setItem).toHaveBeenCalledWith(
        BRIDGE_ACCESS_TOKEN_KEY,
        'passport-token'
      );
      expect(store[BRIDGE_BRAND_CONTEXT_KEY]).toBe(
        JSON.stringify(response.brand_context)
      );
      expect(readBridgeBrandContext(storage)).toEqual(response.brand_context);
      expect(deps.onAuthenticated).toHaveBeenCalledWith(response);
      expect(deps.reportNoAccess).not.toHaveBeenCalled();
      expect(deps.onError).not.toHaveBeenCalled();
    });
  });

  describe('runBridgeSessionExchange — no-access outcomes', () => {
    it.each([
      [403, 'NO_BRAND_ACCESS'],
      [404, 'BRAND_NOT_FOUND'],
    ])('calls reportNoAccess for %s %s', async (status, code) => {
      const { deps } = makeDeps({
        exchange: jest.fn().mockRejectedValue(axiosError(status, code)),
      });

      const outcome = await runBridgeSessionExchange('jwt', deps);

      expect(outcome).toBe('no-access');
      expect(deps.reportNoAccess).toHaveBeenCalledTimes(1);
      expect(deps.onError).toHaveBeenCalledWith(
        expect.objectContaining({ outcome: 'no-access', status, code })
      );
      expect(deps.onAuthenticated).not.toHaveBeenCalled();
    });
  });

  describe('runBridgeSessionExchange — distinct failure modes', () => {
    it('treats 403 USER_NOT_FOUND as a provisioning error, not no-access', async () => {
      const { deps } = makeDeps({
        exchange: jest
          .fn()
          .mockRejectedValue(axiosError(403, 'USER_NOT_FOUND')),
      });

      const outcome = await runBridgeSessionExchange('jwt', deps);

      expect(outcome).toBe('user-not-found');
      expect(deps.reportNoAccess).not.toHaveBeenCalled();
      expect(deps.onError).toHaveBeenCalledWith(
        expect.objectContaining({ outcome: 'user-not-found' })
      );
    });

    it('displays a generic auth error on 401 and does not retry', async () => {
      const exchange = jest
        .fn()
        .mockRejectedValue(axiosError(401, 'BRIDGE_TOKEN_INVALID'));
      const { deps } = makeDeps({ exchange });

      const outcome = await runBridgeSessionExchange('jwt', deps);

      expect(outcome).toBe('auth-error');
      expect(exchange).toHaveBeenCalledTimes(1);
      expect(deps.sleep).not.toHaveBeenCalled();
      expect(deps.reportNoAccess).not.toHaveBeenCalled();
    });

    it('shows a transient state on 503 without retrying or reporting no-access', async () => {
      const exchange = jest
        .fn()
        .mockRejectedValue(axiosError(503, 'BRIDGE_ENDPOINT_DISABLED'));
      const { deps } = makeDeps({ exchange });

      const outcome = await runBridgeSessionExchange('jwt', deps);

      expect(outcome).toBe('transient-error');
      expect(exchange).toHaveBeenCalledTimes(1);
      expect(deps.sleep).not.toHaveBeenCalled();
      expect(deps.reportNoAccess).not.toHaveBeenCalled();
    });
  });

  describe('runBridgeSessionExchange — 502 retry with backoff', () => {
    it('retries with exponential backoff then falls back to transient state', async () => {
      const exchange = jest
        .fn()
        .mockRejectedValue(axiosError(502, 'XAS_UNAVAILABLE'));
      const sleep = jest.fn().mockResolvedValue(undefined);
      const { deps } = makeDeps({ exchange, sleep, baseBackoffMs: 500 });

      const outcome = await runBridgeSessionExchange('jwt', deps);

      expect(outcome).toBe('transient-error');
      expect(exchange).toHaveBeenCalledTimes(BRIDGE_HANDSHAKE_MAX_RETRIES + 1);
      expect(sleep).toHaveBeenCalledTimes(BRIDGE_HANDSHAKE_MAX_RETRIES);
      expect(sleep).toHaveBeenNthCalledWith(1, 500);
      expect(sleep).toHaveBeenNthCalledWith(2, 1000);
      expect(deps.reportNoAccess).not.toHaveBeenCalled();
    });

    it('recovers if a retry succeeds', async () => {
      const exchange = jest
        .fn()
        .mockRejectedValueOnce(axiosError(502, 'XAS_UNAVAILABLE'))
        .mockResolvedValueOnce(sessionResponse());
      const { deps, storage } = makeDeps({ exchange });

      const outcome = await runBridgeSessionExchange('jwt', deps);

      expect(outcome).toBe('authenticated');
      expect(exchange).toHaveBeenCalledTimes(2);
      expect(storage.setItem).toHaveBeenCalledWith(
        BRIDGE_ACCESS_TOKEN_KEY,
        'passport-token'
      );
    });
  });

  describe('runBridgeSessionExchange — token rotation', () => {
    it('replaces the stored bearer token on each successful exchange', async () => {
      const exchange = jest
        .fn()
        .mockResolvedValueOnce(sessionResponse({ access_token: 'token-1' }))
        .mockResolvedValueOnce(sessionResponse({ access_token: 'token-2' }));
      const { deps, storage } = makeDeps({ exchange });

      await runBridgeSessionExchange('jwt-1', deps);
      await runBridgeSessionExchange('jwt-2', deps);

      expect(storage.setItem).toHaveBeenNthCalledWith(
        1,
        BRIDGE_ACCESS_TOKEN_KEY,
        'token-1'
      );
      expect(storage.setItem).toHaveBeenNthCalledWith(
        3,
        BRIDGE_ACCESS_TOKEN_KEY,
        'token-2'
      );
      expect(deps.onAuthenticated).toHaveBeenCalledTimes(2);
    });
  });

  describe('runBridgeSessionExchange — hydration failures after exchange', () => {
    it.each([
      [403, 'NO_BRAND_ACCESS'],
      [401, 'UNAUTHORIZED'],
      [502, 'BAD_GATEWAY'],
    ])(
      'keeps authenticated outcome when onAuthenticated fails with %s %s',
      async (status, code) => {
        const exchange = jest.fn().mockResolvedValue(sessionResponse());
        const onAuthenticated = jest
          .fn()
          .mockRejectedValue(axiosError(status, code));
        const { deps, store } = makeDeps({ exchange, onAuthenticated });

        const outcome = await runBridgeSessionExchange('jwt', deps);

        expect(outcome).toBe('authenticated');
        expect(store[BRIDGE_ACCESS_TOKEN_KEY]).toBe('passport-token');
        expect(exchange).toHaveBeenCalledTimes(1);
        expect(deps.sleep).not.toHaveBeenCalled();
        expect(deps.reportNoAccess).not.toHaveBeenCalled();
        expect(deps.onError).not.toHaveBeenCalled();
      }
    );
  });

  describe('runBridgeSessionExchange — bearer persistence failures', () => {
    it('resolves transient-error via onError when storage.setItem throws', async () => {
      const exchange = jest.fn().mockResolvedValue(sessionResponse());
      const storage = {
        setItem: jest.fn(() => {
          throw new Error('QuotaExceededError');
        }),
        getItem: jest.fn(() => null),
      };
      const { deps } = makeDeps({ exchange, storage });

      await expect(runBridgeSessionExchange('jwt', deps)).resolves.toBe(
        'transient-error'
      );

      expect(deps.onError).toHaveBeenCalledWith(
        expect.objectContaining({
          outcome: 'transient-error',
          status: null,
          code: null,
          message: 'QuotaExceededError',
        })
      );
      expect(deps.onAuthenticated).not.toHaveBeenCalled();
      expect(deps.reportNoAccess).not.toHaveBeenCalled();
      expect(exchange).toHaveBeenCalledTimes(1);
      expect(deps.sleep).not.toHaveBeenCalled();
    });
  });
});
