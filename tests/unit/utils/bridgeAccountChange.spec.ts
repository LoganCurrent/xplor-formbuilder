import {
  BRIDGE_ACCOUNT_SELECT_EVENT,
  isBridgeEmbedded,
  parseAvAndId,
  resolveBridgeAccountId,
  subscribeBridgeAccountSelect,
  whenBridgeReady,
} from '@/utils/bridgeAccountChange';

describe('parseAvAndId', () => {
  it.each([
    ['brandbot:1002', { vendor: 'brandbot', id: '1002' }],
    ['  BrandBot:42  ', { vendor: 'brandbot', id: '42' }],
    ['marianatek:abc-123', { vendor: 'marianatek', id: 'abc-123' }],
  ])('parses %s', (input, expected) => {
    expect(parseAvAndId(input)).toEqual(expected);
  });

  it.each([null, undefined, 42, '', 'brandbot', ':1002', 'brandbot:'])(
    'returns null for %s',
    (input) => {
      expect(parseAvAndId(input as unknown)).toBeNull();
    }
  );
});

describe('resolveBridgeAccountId', () => {
  const memberships = [
    { id: 1002, name: 'Acme', xas_acct: 'uuid-acme' },
    {
      id: 2004,
      name: 'Globex',
      uuid: 'UUID-GLOBEX',
      av_and_id: 'brandbot:2004',
    },
  ];

  it('resolves a brandbot av_and_id directly when in memberships', () => {
    expect(
      resolveBridgeAccountId({ av_and_id: 'brandbot:1002' }, memberships)
    ).toBe(1002);
  });

  it('trusts a host-provided brandbot id when memberships are unavailable', () => {
    expect(resolveBridgeAccountId({ av_and_id: 'brandbot:1002' }, [])).toBe(
      1002
    );
    expect(resolveBridgeAccountId({ av_and_id: 'brandbot:1002' }, null)).toBe(
      1002
    );
  });

  it('does not resolve a brandbot id absent from a known membership list', () => {
    expect(
      resolveBridgeAccountId({ av_and_id: 'brandbot:9999' }, memberships)
    ).toBeNull();
  });

  it('maps the xas_acct UUID to a membership id (case-insensitive)', () => {
    expect(resolveBridgeAccountId({ xas_acct: 'uuid-acme' }, memberships)).toBe(
      1002
    );
    expect(
      resolveBridgeAccountId({ xas_acct: 'uuid-globex' }, memberships)
    ).toBe(2004);
  });

  it('prefers xas_acct mapping when av_and_id is a non-brandbot vendor', () => {
    expect(
      resolveBridgeAccountId(
        { av_and_id: 'marianatek:xyz', xas_acct: 'uuid-acme' },
        memberships
      )
    ).toBe(1002);
  });

  it('falls back to matching the full av_and_id against a membership', () => {
    expect(
      resolveBridgeAccountId({ av_and_id: 'brandbot:2004' }, memberships)
    ).toBe(2004);
  });

  it.each([null, undefined, {}, { xas_acct: 'unknown-uuid' }])(
    'returns null for unresolvable payload %j',
    (payload) => {
      expect(resolveBridgeAccountId(payload as never, memberships)).toBeNull();
    }
  );

  it('supports a custom vendor prefix', () => {
    expect(
      resolveBridgeAccountId({ av_and_id: 'growth:1002' }, memberships, {
        vendor: 'growth',
      })
    ).toBe(1002);
  });
});

describe('isBridgeEmbedded', () => {
  it('is false when window.self === window.top (standalone)', () => {
    const win = {} as Window;
    (win as { self: unknown }).self = win;
    (win as { top: unknown }).top = win;
    expect(isBridgeEmbedded(win)).toBe(false);
  });

  it('is true when window.self !== window.top (iframed)', () => {
    const win = { self: {}, top: {} } as unknown as Window;
    expect(isBridgeEmbedded(win)).toBe(true);
  });

  it('is true when accessing window.top throws (cross-origin parent)', () => {
    const win = {
      get self() {
        return win;
      },
      get top(): Window {
        throw new Error('blocked');
      },
    } as unknown as Window;
    expect(isBridgeEmbedded(win)).toBe(true);
  });
});

describe('subscribeBridgeAccountSelect', () => {
  it('subscribes to the account-select event and returns the unsubscribe handle', () => {
    const unsubscribe = jest.fn();
    const on = jest.fn().mockReturnValue(unsubscribe);
    const handler = jest.fn();

    const off = subscribeBridgeAccountSelect({ on }, handler);
    expect(on).toHaveBeenCalledWith(BRIDGE_ACCOUNT_SELECT_EVENT, handler);

    off();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('falls back to off() when on() returns nothing', () => {
    const off = jest.fn();
    const on = jest.fn().mockReturnValue(undefined);
    const handler = jest.fn();

    const cleanup = subscribeBridgeAccountSelect({ on, off }, handler);
    cleanup();
    expect(off).toHaveBeenCalledWith(BRIDGE_ACCOUNT_SELECT_EVENT, handler);
  });

  it('is a no-op when there is no bridge', () => {
    expect(() => subscribeBridgeAccountSelect(null, jest.fn())()).not.toThrow();
    expect(() => subscribeBridgeAccountSelect({}, jest.fn())()).not.toThrow();
  });
});

describe('whenBridgeReady', () => {
  it('fires immediately and does not poll when the bridge already exists', () => {
    const bridge = { on: jest.fn() };
    const onReady = jest.fn();
    const setIntervalFn = jest.fn();

    const cancel = whenBridgeReady(() => bridge, onReady, { setIntervalFn });

    expect(onReady).toHaveBeenCalledWith(bridge);
    expect(setIntervalFn).not.toHaveBeenCalled();
    expect(typeof cancel).toBe('function');
  });

  it('polls until the bridge appears, then subscribes and stops', () => {
    let tick: () => void = () => {};
    const setIntervalFn = jest.fn((cb: () => void) => {
      tick = cb;
      return 1 as unknown as ReturnType<typeof setInterval>;
    });
    const clearIntervalFn = jest.fn();
    const onReady = jest.fn();

    let bridge: { on: jest.Mock } | null = null;
    const cancel = whenBridgeReady(() => bridge, onReady, {
      setIntervalFn,
      clearIntervalFn,
    });

    tick();
    expect(onReady).not.toHaveBeenCalled();

    bridge = { on: jest.fn() };
    tick();
    expect(onReady).toHaveBeenCalledWith(bridge);
    expect(clearIntervalFn).toHaveBeenCalledWith(1);

    cancel();
  });

  it('gives up polling after maxAttempts', () => {
    const tick: (() => void)[] = [];
    const setIntervalFn = jest.fn((cb: () => void) => {
      tick.push(cb);
      return 7 as unknown as ReturnType<typeof setInterval>;
    });
    const clearIntervalFn = jest.fn();
    const onReady = jest.fn();

    whenBridgeReady(() => null, onReady, {
      setIntervalFn,
      clearIntervalFn,
      maxAttempts: 3,
    });

    tick[0]();
    tick[0]();
    expect(clearIntervalFn).not.toHaveBeenCalled();
    tick[0]();
    expect(clearIntervalFn).toHaveBeenCalledWith(7);
    expect(onReady).not.toHaveBeenCalled();
  });
});
