import {
  InboxRealtimeClient,
  InboxRealtimeState,
  PING_INTERVAL_MS,
  PONG_DEADLINE_MS,
  RECONNECT_BASE_DELAY_MS,
  RECONNECT_MAX_DELAY_MS,
} from '@/utils/inbox-realtime/inboxRealtimeClient';
import { REALTIME_DISCONNECT_GRACE_MS } from '@/utils/inbox-realtime/inboxRealtimeConstants';

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

const BASE_URL = 'wss://inbox.example.com/connect';
const ID_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.payload.sig';
const ACCOUNT_UUID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

const WEBSOCKET_OPEN = 1;

/** Minimal fake WebSocket that records sent frames and exposes lifecycle hooks. */
class FakeWebSocket {
  constructor(url) {
    this.url = url;
    this.readyState = WEBSOCKET_OPEN;
    this.sent = [];
    this.closed = false;
    this.onopen = null;
    this.onmessage = null;
    this.onerror = null;
    this.onclose = null;
    FakeWebSocket.instances.push(this);
  }

  send(data) {
    this.sent.push(data);
  }

  close() {
    this.closed = true;
  }

  emitOpen() {
    this.onopen?.({});
  }

  emitMessage(frame) {
    const data = typeof frame === 'string' ? frame : JSON.stringify(frame);
    this.onmessage?.({ data });
  }

  emitError(event = {}) {
    this.onerror?.(event);
  }

  emitClose(event = {}) {
    this.onclose?.(event);
  }
}
FakeWebSocket.instances = [];

function createClock() {
  const timeouts = [];
  let nowMs = 1_700_000_000_000;
  return {
    setInterval: jest.fn(() => 'ping-timer-id'),
    clearInterval: jest.fn(),
    setTimeout: jest.fn((cb, delay) => {
      timeouts.push({ cb, delay });
      return `timeout-id-${timeouts.length}`;
    }),
    clearTimeout: jest.fn(),
    _timeouts: timeouts,
    now: () => nowMs,
  };
}

/** Invoke the most recently scheduled timeout callback. */
function fireLastTimeout(clock) {
  const entry = clock._timeouts[clock._timeouts.length - 1];
  entry.cb();
  return entry;
}

function fireGraceTimeout(clock) {
  clock._timeouts.find((t) => t.delay === REALTIME_DISCONNECT_GRACE_MS).cb();
}

function createLogger() {
  return {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  };
}

function createTelemetry() {
  return {
    connectAttempt: jest.fn(),
    connectSuccess: jest.fn(),
    connectFailure: jest.fn(),
    subscribeSuccess: jest.fn(),
    disconnect: jest.fn(),
    reconnectAttempt: jest.fn(),
    authExpiringHandled: jest.fn(),
  };
}

function buildClient(overrides = {}) {
  const clock = overrides.clock ?? createClock();
  const logger = overrides.logger ?? createLogger();
  const telemetry = overrides.telemetry ?? createTelemetry();
  const generateIdToken =
    overrides.generateIdToken ?? jest.fn().mockResolvedValue(ID_TOKEN);
  const getBaseUrl = overrides.getBaseUrl ?? jest.fn(() => BASE_URL);
  const webSocketFactory =
    overrides.webSocketFactory ?? jest.fn((url) => new FakeWebSocket(url));
  // Deterministic jitter: equal-jitter delay collapses to the full ceiling.
  const random = overrides.random ?? jest.fn(() => 1);

  const client = new InboxRealtimeClient({
    clock,
    logger,
    telemetry,
    generateIdToken,
    getBaseUrl,
    webSocketFactory,
    random,
    now: overrides.now ?? clock.now,
  });

  return {
    client,
    clock,
    logger,
    telemetry,
    generateIdToken,
    getBaseUrl,
    webSocketFactory,
    random,
  };
}

async function startSubscribed(overrides = {}) {
  const ctx = buildClient(overrides);
  await ctx.client.start(ACCOUNT_UUID, false);
  const ws = FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
  ws.emitOpen();
  ws.emitMessage({ type: 'subscribed' });
  return { ...ctx, ws };
}

describe('InboxRealtimeClient', () => {
  beforeEach(() => {
    FakeWebSocket.instances = [];
  });

  describe('start / connect', () => {
    it('starts in the idle state', () => {
      const { client } = buildClient();
      expect(client.state).toBe(InboxRealtimeState.IDLE);
      expect(client.isSubscribed).toBe(false);
    });

    it('generates a token, builds the connect URL, and opens a socket', async () => {
      const { client, generateIdToken, webSocketFactory } = buildClient();

      await client.start(ACCOUNT_UUID, false);

      expect(generateIdToken).toHaveBeenCalledTimes(1);
      expect(webSocketFactory).toHaveBeenCalledTimes(1);

      const url = webSocketFactory.mock.calls[0][0];
      expect(url).toContain(`token=${ID_TOKEN}`);
      expect(url).toContain(`account_id=${ACCOUNT_UUID}`);
      expect(url).not.toContain('is_super_user');
      expect(client.state).toBe(InboxRealtimeState.CONNECTING);
    });

    it('adds is_super_user=true to the connect URL for super users', async () => {
      const { client, webSocketFactory } = buildClient();

      await client.start(ACCOUNT_UUID, true);

      expect(webSocketFactory.mock.calls[0][0]).toContain('is_super_user=true');
    });

    it('sends a subscribe frame once the socket opens', async () => {
      const { client, clock } = buildClient();
      await client.start(ACCOUNT_UUID, false);

      const ws = FakeWebSocket.instances[0];
      ws.emitOpen();

      expect(ws.sent).toHaveLength(1);
      expect(JSON.parse(ws.sent[0])).toEqual({
        action: 'subscribe',
        account_id: ACCOUNT_UUID,
      });
      expect(client.state).toBe(InboxRealtimeState.CONNECTING);

      // First-connect close before subscribed is not a disconnect episode.
      ws.emitClose();
      expect(client.state).toBe(InboxRealtimeState.BACKOFF);
      expect(client.disconnectedAt).toBeNull();
      expect(client.isDegraded).toBe(false);
      expect(
        clock._timeouts.some((t) => t.delay === REALTIME_DISCONNECT_GRACE_MS)
      ).toBe(false);
    });

    it('ignores start() when not idle', async () => {
      const { client, generateIdToken } = buildClient();

      await client.start(ACCOUNT_UUID, false);
      await client.start(ACCOUNT_UUID, false);

      expect(generateIdToken).toHaveBeenCalledTimes(1);
      expect(FakeWebSocket.instances).toHaveLength(1);
    });
  });

  describe('fail closed when base URL missing', () => {
    it.each([
      ['undefined', undefined],
      ['empty string', ''],
      ['null', null],
    ])('does not connect when base URL is %s', async (_label, value) => {
      const getBaseUrl = jest.fn(() => value);
      const { client, generateIdToken, webSocketFactory, logger } = buildClient(
        {
          getBaseUrl,
        }
      );

      await client.start(ACCOUNT_UUID, false);

      expect(generateIdToken).not.toHaveBeenCalled();
      expect(webSocketFactory).not.toHaveBeenCalled();
      expect(client.state).toBe(InboxRealtimeState.IDLE);
      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('subscribed frame handling', () => {
    it('transitions to subscribed and starts the ping timer', async () => {
      const { client, clock } = await startSubscribed();

      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(client.isSubscribed).toBe(true);
      expect(clock.setInterval).toHaveBeenCalledTimes(1);
      expect(clock.setInterval).toHaveBeenCalledWith(
        expect.any(Function),
        PING_INTERVAL_MS
      );
    });

    it('records reconcile_required acknowledgement without REST reconciliation', async () => {
      const { client } = await (async () => {
        const ctx = buildClient();
        await ctx.client.start(ACCOUNT_UUID, false);
        const ws = FakeWebSocket.instances[0];
        ws.emitOpen();
        ws.emitMessage({ type: 'subscribed', reconcile_required: true });
        return ctx;
      })();

      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(client.reconcileAcknowledged).toBe(true);
    });

    it('does not flag reconciliation when reconcile_required is absent', async () => {
      const { client } = await startSubscribed();
      expect(client.reconcileAcknowledged).toBe(false);
    });
  });

  describe('ping / pong keepalive', () => {
    it('sends a ping frame on each interval tick', async () => {
      const { ws, clock } = await startSubscribed();

      const tick = clock.setInterval.mock.calls[0][0];
      tick();
      tick();

      const pings = ws.sent
        .map((raw) => JSON.parse(raw))
        .filter((frame) => frame.action === 'ping');
      expect(pings).toHaveLength(2);
      expect(pings[0]).toEqual({ action: 'ping' });
    });

    it('records the timestamp from a pong frame', async () => {
      const { client, ws } = await startSubscribed();

      ws.emitMessage({ type: 'pong', timestamp: '2026-07-30T08:42:00Z' });

      expect(client.lastPongTimestamp).toBe('2026-07-30T08:42:00Z');
    });

    it('does not send a ping when the socket is not open', async () => {
      const { ws, clock } = await startSubscribed();
      ws.sent = [];
      ws.readyState = 3; // CLOSED

      const tick = clock.setInterval.mock.calls[0][0];
      tick();

      expect(ws.sent).toHaveLength(0);
    });

    it('triggers reconnect when pongs exceed the deadline', async () => {
      let nowMs = 1_700_000_000_000;
      const { client, clock, ws, telemetry } = await startSubscribed({
        now: () => nowMs,
      });

      nowMs += PONG_DEADLINE_MS;
      const tick = clock.setInterval.mock.calls[0][0];
      tick();

      expect(client.state).toBe(InboxRealtimeState.BACKOFF);
      expect(ws.closed).toBe(true);
      expect(telemetry.disconnect).toHaveBeenCalledWith(
        expect.objectContaining({
          account_id: ACCOUNT_UUID,
          reason: 'pong_deadline',
        })
      );
      expect(
        clock._timeouts.some((t) => t.delay === RECONNECT_BASE_DELAY_MS)
      ).toBe(true);
    });

    it('does not reconnect when a pong arrives within the deadline', async () => {
      let nowMs = 1_700_000_000_000;
      const { client, clock, ws, telemetry } = await startSubscribed({
        now: () => nowMs,
      });

      nowMs += PING_INTERVAL_MS;
      ws.emitMessage({ type: 'pong', timestamp: '2026-07-30T08:42:00Z' });

      // Still within one deadline window of the last pong.
      nowMs += PING_INTERVAL_MS;
      const tick = clock.setInterval.mock.calls[0][0];
      tick();

      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(ws.closed).toBe(false);
      expect(telemetry.disconnect).not.toHaveBeenCalled();
      expect(ws.sent.map((raw) => JSON.parse(raw))).toContainEqual({
        action: 'ping',
      });
    });

    it('triggers reconnect on reconnect_required frame', async () => {
      const { client, clock, ws, telemetry, logger } = await startSubscribed();

      ws.emitMessage({ type: 'reconnect_required' });

      expect(client.state).toBe(InboxRealtimeState.BACKOFF);
      expect(ws.closed).toBe(true);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('reconnect_required')
      );
      expect(telemetry.disconnect).toHaveBeenCalledWith(
        expect.objectContaining({
          account_id: ACCOUNT_UUID,
          reason: 'reconnect_required',
        })
      );
      expect(
        clock._timeouts.some((t) => t.delay === RECONNECT_BASE_DELAY_MS)
      ).toBe(true);
    });

    it('ignores reconnect_required on the refresh socket', async () => {
      const { client, ws } = await startSubscribed();

      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();
      expect(client.state).toBe(InboxRealtimeState.REFRESHING);

      const refreshWs = FakeWebSocket.instances[1];
      refreshWs.emitOpen();
      refreshWs.emitMessage({ type: 'reconnect_required' });

      // Active connection stays live; refresh path is not torn down by this frame.
      expect(client.state).toBe(InboxRealtimeState.REFRESHING);
      expect(ws.closed).toBe(false);
    });
  });

  describe('error frame handling', () => {
    it('logs the code and message for a generic error frame', async () => {
      const { client, logger, ws } = await startSubscribed();

      ws.emitMessage({ type: 'error', code: 'INTERNAL', message: 'boom' });

      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('INTERNAL')
      );
      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
    });

    it('enters the reconnect (backoff) path on SUBSCRIPTION_DENIED', async () => {
      const { client, clock, ws } = await startSubscribed();

      ws.emitMessage({
        type: 'error',
        code: 'SUBSCRIPTION_DENIED',
        message: 'denied',
      });

      expect(client.state).toBe(InboxRealtimeState.BACKOFF);
      expect(ws.closed).toBe(true);
      expect(clock.clearInterval).toHaveBeenCalled();
    });
  });

  describe('fanout / unknown frames', () => {
    it.each([
      'message.received',
      'message.created',
      'message.sent',
      'conversation.read_updated',
      'conversation.unread_count_updated',
      'conversation.subscription_updated',
      'conversation.assigned',
      'conversation.status_updated',
      'message.status_updated',
      'conversation.created',
      'conversation.deleted',
      'totally.unknown',
    ])('ignores the "%s" frame type', async (type) => {
      const { client, logger, ws } = await startSubscribed();
      logger.error.mockClear();

      ws.emitMessage({ type, payload: { id: 1 } });

      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(logger.error).not.toHaveBeenCalled();
    });

    it('ignores non-JSON frames without throwing', async () => {
      const { client, ws } = await startSubscribed();

      expect(() => ws.emitMessage('not-json{')).not.toThrow();
      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
    });
  });

  describe('message listeners (onMessage / offMessage)', () => {
    const FANOUT_FRAME = {
      type: 'message.received',
      payload: { conversation_id: 'c-1', message_id: 'm-1' },
    };

    it('delivers a fanout frame to a registered listener after parse', async () => {
      const { client, ws } = await startSubscribed();
      const listener = jest.fn();
      client.onMessage(listener);

      ws.emitMessage(FANOUT_FRAME);

      expect(listener).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(FANOUT_FRAME);
      // Listeners never mutate M1 lifecycle state.
      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
    });

    it('delivers lifecycle frames (subscribed, pong) to listeners too', async () => {
      const { client } = buildClient();
      const listener = jest.fn();
      client.onMessage(listener);

      await client.start(ACCOUNT_UUID, false);
      const ws = FakeWebSocket.instances[0];
      ws.emitOpen();
      ws.emitMessage({ type: 'subscribed' });
      ws.emitMessage({ type: 'pong', timestamp: '2026-07-30T08:42:00Z' });

      const receivedTypes = listener.mock.calls.map(([frame]) => frame.type);
      expect(receivedTypes).toEqual(['subscribed', 'pong']);
      // Lifecycle handling still ran unchanged.
      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(client.lastPongTimestamp).toBe('2026-07-30T08:42:00Z');
    });

    it('fans a frame out to every registered listener (multicast)', async () => {
      const { client, ws } = await startSubscribed();
      const first = jest.fn();
      const second = jest.fn();
      client.onMessage(first);
      client.onMessage(second);

      ws.emitMessage(FANOUT_FRAME);

      expect(first).toHaveBeenCalledWith(FANOUT_FRAME);
      expect(second).toHaveBeenCalledWith(FANOUT_FRAME);
    });

    it('stops delivery to a listener removed with offMessage', async () => {
      const { client, ws } = await startSubscribed();
      const listener = jest.fn();
      client.onMessage(listener);

      ws.emitMessage(FANOUT_FRAME);
      expect(listener).toHaveBeenCalledTimes(1);

      client.offMessage(listener);
      ws.emitMessage(FANOUT_FRAME);

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('isolates a throwing listener from the others and the client', async () => {
      const { client, logger, ws } = await startSubscribed();
      const throwing = jest.fn(() => {
        throw new Error('listener boom');
      });
      const healthy = jest.fn();
      client.onMessage(throwing);
      client.onMessage(healthy);

      expect(() => ws.emitMessage(FANOUT_FRAME)).not.toThrow();
      expect(healthy).toHaveBeenCalledWith(FANOUT_FRAME);
      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(logger.warn).toHaveBeenCalled();
    });

    it('never fires listeners while the client is not started (flag-off path)', () => {
      const { client, webSocketFactory } = buildClient();
      const listener = jest.fn();
      client.onMessage(listener);

      // No start() -> no socket -> no inbound frames.
      expect(webSocketFactory).not.toHaveBeenCalled();
      expect(listener).not.toHaveBeenCalled();
      expect(client.state).toBe(InboxRealtimeState.IDLE);
    });

    it('does not deliver ignored non-JSON frames to listeners', async () => {
      const { client, ws } = await startSubscribed();
      const listener = jest.fn();
      client.onMessage(listener);

      ws.emitMessage('not-json{');

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('stop', () => {
    it('closes the socket, clears the ping timer, and returns to idle', async () => {
      const { client, clock, ws } = await startSubscribed();

      client.stop();

      expect(client.state).toBe(InboxRealtimeState.IDLE);
      expect(ws.closed).toBe(true);
      expect(clock.clearInterval).toHaveBeenCalled();
    });

    it('aborts an in-flight connect when stopped before the token resolves', async () => {
      let resolveToken;
      const generateIdToken = jest.fn(
        () =>
          new Promise((resolve) => {
            resolveToken = resolve;
          })
      );
      const { client, webSocketFactory } = buildClient({ generateIdToken });

      const startPromise = client.start(ACCOUNT_UUID, false);
      client.stop();
      resolveToken(ID_TOKEN);
      await startPromise;

      expect(webSocketFactory).not.toHaveBeenCalled();
      expect(client.state).toBe(InboxRealtimeState.IDLE);
    });
  });

  describe('token generation failure', () => {
    it('fails closed to idle when token generation rejects', async () => {
      const generateIdToken = jest
        .fn()
        .mockRejectedValue(new Error('token error'));
      const { client, logger, webSocketFactory } = buildClient({
        generateIdToken,
      });

      await client.start(ACCOUNT_UUID, false);

      expect(webSocketFactory).not.toHaveBeenCalled();
      expect(client.state).toBe(InboxRealtimeState.IDLE);
      expect(logger.error).toHaveBeenCalled();
    });
  });

  describe('reconnect backoff', () => {
    it('enters backoff and schedules a reconnect on an unexpected close', async () => {
      const { client, clock, ws } = await startSubscribed();

      ws.emitClose();

      expect(client.state).toBe(InboxRealtimeState.BACKOFF);
      expect(clock.setTimeout).toHaveBeenCalled();
      expect(clock.clearInterval).toHaveBeenCalled();
    });

    it('grows the delay exponentially from 1s and caps it at 30s', async () => {
      const { client, clock, generateIdToken } = await startSubscribed();
      // random() === 1 collapses the equal-jitter delay to the full ceiling.
      const expectedDelays = [1000, 2000, 4000, 8000, 16000, 30000, 30000];

      for (let attempt = 0; attempt < expectedDelays.length; attempt += 1) {
        const activeWs =
          FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
        activeWs.emitClose();

        expect(client.state).toBe(InboxRealtimeState.BACKOFF);
        const scheduled = clock._timeouts[clock._timeouts.length - 1];
        expect(scheduled.delay).toBe(expectedDelays[attempt]);
        expect(scheduled.delay).toBeLessThanOrEqual(RECONNECT_MAX_DELAY_MS);

        fireLastTimeout(clock);
        await flushPromises();
        expect(client.state).toBe(InboxRealtimeState.CONNECTING);
      }

      expect(RECONNECT_BASE_DELAY_MS).toBe(1000);
      // one token for the initial connect + one per reconnect attempt.
      expect(generateIdToken).toHaveBeenCalledTimes(expectedDelays.length + 1);
    });

    it('reconnects (new socket + subscribe) when the backoff timer fires', async () => {
      const { client, clock, ws, webSocketFactory } = await startSubscribed();

      ws.emitClose();
      fireLastTimeout(clock);
      await flushPromises();

      expect(webSocketFactory).toHaveBeenCalledTimes(2);
      expect(client.state).toBe(InboxRealtimeState.CONNECTING);

      const reconnectWs =
        FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      reconnectWs.emitOpen();
      reconnectWs.emitMessage({ type: 'subscribed' });

      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
    });

    it('resets the backoff delay after a successful resubscribe', async () => {
      const { client, clock } = await startSubscribed();
      const lastBackoffDelay = () =>
        clock._timeouts[clock._timeouts.length - 1].delay;

      FakeWebSocket.instances[0].emitClose();
      expect(lastBackoffDelay()).toBe(1000);
      fireLastTimeout(clock);
      await flushPromises();

      const secondWs =
        FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      secondWs.emitClose();
      // Without a reset the second delay would double to 2000.
      expect(lastBackoffDelay()).toBe(2000);
      fireLastTimeout(clock);
      await flushPromises();

      const thirdWs =
        FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      thirdWs.emitOpen();
      thirdWs.emitMessage({ type: 'subscribed' });
      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);

      thirdWs.emitClose();
      expect(lastBackoffDelay()).toBe(1000);
    });

    it('schedules another attempt when a reconnect connect fails', async () => {
      const generateIdToken = jest
        .fn()
        .mockResolvedValueOnce(ID_TOKEN)
        .mockRejectedValueOnce(new Error('token error'))
        .mockResolvedValue(ID_TOKEN);
      const { client, clock, ws } = await startSubscribed({ generateIdToken });

      ws.emitClose();
      fireLastTimeout(clock);
      await flushPromises();

      // Reconnect token generation rejected -> we back off again, not idle.
      expect(client.state).toBe(InboxRealtimeState.BACKOFF);
      expect(clock.setTimeout.mock.calls.length).toBeGreaterThan(1);
    });

    it('does not reconnect after stop() disables the client', async () => {
      const { client, clock, ws, webSocketFactory } = await startSubscribed();

      ws.emitClose();
      expect(client.state).toBe(InboxRealtimeState.BACKOFF);

      client.stop();
      expect(client.state).toBe(InboxRealtimeState.IDLE);
      expect(clock.clearTimeout).toHaveBeenCalled();

      fireLastTimeout(clock);
      await flushPromises();

      expect(webSocketFactory).toHaveBeenCalledTimes(1);
      expect(client.state).toBe(InboxRealtimeState.IDLE);
    });

    it('enters backoff (with a scheduled timer) on SUBSCRIPTION_DENIED', async () => {
      const { client, clock, ws } = await startSubscribed();

      ws.emitMessage({
        type: 'error',
        code: 'SUBSCRIPTION_DENIED',
        message: 'denied',
      });

      expect(client.state).toBe(InboxRealtimeState.BACKOFF);
      expect(ws.closed).toBe(true);
      expect(clock.setTimeout).toHaveBeenCalled();
    });
  });

  describe('auth_expiring make-before-break refresh', () => {
    it('opens a fresh socket while keeping the prior one open', async () => {
      const { client, ws, clock, generateIdToken } = await startSubscribed();

      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();

      expect(client.state).toBe(InboxRealtimeState.REFRESHING);
      expect(generateIdToken).toHaveBeenCalledTimes(2);
      expect(FakeWebSocket.instances).toHaveLength(2);
      // Prior socket must stay open until the new one is subscribed.
      expect(ws.closed).toBe(false);
      // Make-before-break is not a disconnect: no grace / degraded signal.
      expect(client.disconnectedAt).toBeNull();
      expect(client.isDegraded).toBe(false);
      expect(
        clock._timeouts.some((t) => t.delay === REALTIME_DISCONNECT_GRACE_MS)
      ).toBe(false);
    });

    it('subscribes on the new socket, then closes the prior socket', async () => {
      const { client, ws, clock } = await startSubscribed();
      clock.clearInterval.mockClear();

      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();

      const refreshWs = FakeWebSocket.instances[1];
      refreshWs.emitOpen();
      expect(JSON.parse(refreshWs.sent[0])).toEqual({
        action: 'subscribe',
        account_id: ACCOUNT_UUID,
      });

      expect(ws.closed).toBe(false);
      refreshWs.emitMessage({ type: 'subscribed' });

      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(client.isSubscribed).toBe(true);
      // Prior socket is now closed and the ping timer restarted on the new one.
      expect(ws.closed).toBe(true);
      expect(clock.clearInterval).toHaveBeenCalled();
      expect(clock.setInterval).toHaveBeenCalledTimes(2);
    });

    it('routes pings to the new socket after promotion', async () => {
      const { ws, clock } = await startSubscribed();

      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();
      const refreshWs = FakeWebSocket.instances[1];
      refreshWs.emitOpen();
      refreshWs.emitMessage({ type: 'subscribed' });

      const tick = clock.setInterval.mock.calls[1][0];
      refreshWs.sent = [];
      tick();

      expect(refreshWs.sent.map((raw) => JSON.parse(raw))).toEqual([
        { action: 'ping' },
      ]);
    });

    it('serializes overlapping refreshes behind a single in-flight promise', async () => {
      const { client, ws, generateIdToken } = await startSubscribed();

      ws.emitMessage({ type: 'auth_expiring' });
      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();

      // Second frame is ignored while the first refresh is in flight.
      expect(generateIdToken).toHaveBeenCalledTimes(2);
      expect(FakeWebSocket.instances).toHaveLength(2);
      expect(client.state).toBe(InboxRealtimeState.REFRESHING);
    });

    it('allows a new refresh after the previous one completes', async () => {
      const { ws, generateIdToken } = await startSubscribed();

      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();
      const firstRefresh = FakeWebSocket.instances[1];
      firstRefresh.emitOpen();
      firstRefresh.emitMessage({ type: 'subscribed' });

      firstRefresh.emitMessage({ type: 'auth_expiring' });
      await flushPromises();

      expect(generateIdToken).toHaveBeenCalledTimes(3);
      expect(FakeWebSocket.instances).toHaveLength(3);
    });

    it('keeps the existing connection when the refresh socket closes early', async () => {
      const { client, ws } = await startSubscribed();

      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();
      const refreshWs = FakeWebSocket.instances[1];

      refreshWs.emitClose();

      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(ws.closed).toBe(false);
      expect(refreshWs.closed).toBe(true);
    });

    it('keeps the existing connection when the refresh socket is denied', async () => {
      const { client, ws } = await startSubscribed();

      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();
      const refreshWs = FakeWebSocket.instances[1];

      refreshWs.emitMessage({ type: 'error', code: 'SUBSCRIPTION_DENIED' });

      expect(client.state).toBe(InboxRealtimeState.SUBSCRIBED);
      expect(ws.closed).toBe(false);
      expect(refreshWs.closed).toBe(true);
    });

    it('does not refresh once the client is disabled', async () => {
      const { client, ws, generateIdToken } = await startSubscribed();

      client.stop();
      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();

      expect(generateIdToken).toHaveBeenCalledTimes(1);
    });
  });

  describe('stop teardown during refresh and backoff', () => {
    it('closes both sockets when stopped mid-refresh', async () => {
      const { client, ws } = await startSubscribed();

      ws.emitMessage({ type: 'auth_expiring' });
      await flushPromises();
      const refreshWs = FakeWebSocket.instances[1];

      client.stop();

      expect(client.state).toBe(InboxRealtimeState.IDLE);
      expect(ws.closed).toBe(true);
      expect(refreshWs.closed).toBe(true);
    });

    it('cancels a pending reconnect timer on stop', async () => {
      const { client, clock, ws } = await startSubscribed();

      ws.emitClose();
      client.stop();

      expect(clock.clearTimeout).toHaveBeenCalled();
      expect(client.state).toBe(InboxRealtimeState.IDLE);
    });
  });

  describe('onStateChange / disconnect grace / telemetry', () => {
    it('notifies every state transition and supports offStateChange', async () => {
      const { client, clock } = buildClient();
      const listener = jest.fn();
      client.onStateChange(listener);

      await client.start(ACCOUNT_UUID, false);
      const ws = FakeWebSocket.instances[0];
      ws.emitOpen();
      ws.emitMessage({ type: 'subscribed' });
      ws.emitClose();
      fireLastTimeout(clock);
      await flushPromises();
      const reconnectWs =
        FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      reconnectWs.emitOpen();
      reconnectWs.emitMessage({ type: 'subscribed' });

      expect(listener.mock.calls.map(([s]) => s.state)).toEqual([
        InboxRealtimeState.CONNECTING,
        InboxRealtimeState.SUBSCRIBED,
        InboxRealtimeState.BACKOFF,
        InboxRealtimeState.CONNECTING,
        InboxRealtimeState.SUBSCRIBED,
      ]);
      expect(listener).toHaveBeenCalledWith({
        state: InboxRealtimeState.BACKOFF,
        degraded: false,
        disconnectedAt: clock.now(),
      });

      client.offStateChange(listener);
      const calls = listener.mock.calls.length;
      client.stop();
      expect(listener).toHaveBeenCalledTimes(calls);
    });

    it('emits degraded after 15s grace in backoff and clears on subscribed', async () => {
      const { client, clock, ws } = await startSubscribed();
      const listener = jest.fn();
      client.onStateChange(listener);

      ws.emitClose();
      expect(client.isDegraded).toBe(false);
      expect(client.disconnectedAt).toBe(clock.now());

      fireGraceTimeout(clock);
      expect(client.isDegraded).toBe(true);
      expect(listener).toHaveBeenLastCalledWith({
        state: InboxRealtimeState.BACKOFF,
        degraded: true,
        disconnectedAt: clock.now(),
      });

      fireLastTimeout(clock);
      await flushPromises();
      const reconnectWs =
        FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      reconnectWs.emitOpen();
      reconnectWs.emitMessage({ type: 'subscribed' });

      expect(client.isDegraded).toBe(false);
      expect(client.disconnectedAt).toBeNull();
      expect(listener).toHaveBeenLastCalledWith({
        state: InboxRealtimeState.SUBSCRIBED,
        degraded: false,
        disconnectedAt: null,
      });
    });

    it('clears disconnect tracking on stop without emitting degraded', async () => {
      const { client, clock, ws } = await startSubscribed();
      ws.emitClose();
      client.stop();

      expect(client.state).toBe(InboxRealtimeState.IDLE);
      expect(client.isDegraded).toBe(false);
      expect(client.disconnectedAt).toBeNull();
      fireGraceTimeout(clock);
      expect(client.isDegraded).toBe(false);
    });

    it('emits connection lifecycle telemetry breadcrumbs', async () => {
      const account = { account_id: ACCOUNT_UUID };
      const { client, telemetry, clock } = buildClient();

      await client.start(ACCOUNT_UUID, false);
      expect(telemetry.connectAttempt).toHaveBeenCalledWith({
        ...account,
        attempt: 0,
      });
      const ws = FakeWebSocket.instances[0];
      ws.emitOpen();
      expect(telemetry.connectSuccess).toHaveBeenCalledWith(account);
      ws.emitMessage({ type: 'subscribed' });
      expect(telemetry.subscribeSuccess).toHaveBeenCalledWith(account);

      ws.emitClose();
      expect(telemetry.disconnect).toHaveBeenCalledWith({
        ...account,
        reason: 'socket_close',
      });
      fireLastTimeout(clock);
      await flushPromises();
      expect(telemetry.reconnectAttempt).toHaveBeenCalledWith({
        ...account,
        attempt: 1,
      });

      const reconnectWs =
        FakeWebSocket.instances[FakeWebSocket.instances.length - 1];
      reconnectWs.emitOpen();
      reconnectWs.emitMessage({ type: 'subscribed' });
      reconnectWs.emitMessage({ type: 'auth_expiring' });
      await flushPromises();
      expect(telemetry.authExpiringHandled).toHaveBeenCalledWith(account);

      // Active socket drop during make-before-break still emits disconnect.
      telemetry.disconnect.mockClear();
      reconnectWs.emitClose();
      expect(telemetry.disconnect).toHaveBeenCalledWith({
        ...account,
        reason: 'socket_close',
      });

      client.stop();
      const generateIdToken = jest
        .fn()
        .mockRejectedValue(new Error('token error'));
      const failing = buildClient({ generateIdToken });
      await failing.client.start(ACCOUNT_UUID, false);
      expect(failing.telemetry.connectFailure).toHaveBeenCalledWith({
        ...account,
        reason: 'token_error',
        attempt: 0,
      });
    });
  });
});
