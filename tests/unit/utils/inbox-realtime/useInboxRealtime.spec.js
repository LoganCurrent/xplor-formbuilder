import { nextTick } from 'vue';
import { createStore } from 'vuex';
import { generateCognitoIdToken } from '@/api/auth.api';
import { getAccountScopedUser } from '@/api/users.api';
import {
  clear as clearConversationIdIndex,
  get as getConversationIdMapping,
  set as setConversationIdMapping,
} from '@/utils/inbox-realtime/conversationIdIndex';
import { inboxRealtimeClient } from '@/utils/inbox-realtime/inboxRealtimeClient';
import { useInboxRealtime } from '@/utils/inbox-realtime/useInboxRealtime';

jest.mock('@/api/auth.api', () => ({
  generateCognitoIdToken: jest.fn().mockResolvedValue('id-token'),
}));

jest.mock('@/api/users.api', () => ({
  getAccountScopedUser: jest.fn(),
}));

const SESSION_UUID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

function deferred() {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

/** Real (reactive) Vuex store mirroring the getters the composable reads. */
function makeStore({
  inboxRealtimeEnabled = null,
  multiAccountEnabled = false,
  routeAccountId = null,
  user = { is_super: false, current_account: { id: 7, uuid: SESSION_UUID } },
} = {}) {
  return createStore({
    state: {
      featureFlags: { inboxRealtimeEnabled, multiAccountEnabled },
      routeAccountId,
      user,
    },
    getters: {
      featureFlags: (state) => state.featureFlags,
      routeAccountId: (state) => state.routeAccountId ?? null,
      accountContextId: (state) => {
        if (
          state.featureFlags.multiAccountEnabled &&
          state.routeAccountId != null &&
          state.routeAccountId !== ''
        ) {
          return state.routeAccountId;
        }
        return state.user?.current_account?.id ?? null;
      },
    },
    mutations: {
      setFlag: (state, value) => {
        state.featureFlags.inboxRealtimeEnabled = value;
      },
      setRouteAccountId: (state, value) => {
        state.routeAccountId = value;
      },
    },
  });
}

/** Lightweight client double that records start/stop and captures the listener. */
function makeClient() {
  let subscribedListener = null;
  return {
    start: jest.fn().mockResolvedValue(undefined),
    stop: jest.fn(),
    setSubscribedListener: jest.fn((listener) => {
      subscribedListener = listener;
    }),
    emitSubscribed: (frame) => subscribedListener?.(frame),
  };
}

function makeLogger() {
  return { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
}

describe('useInboxRealtime', () => {
  let teardowns;

  beforeEach(() => {
    jest.clearAllMocks();
    teardowns = [];
  });

  afterEach(() => {
    teardowns.forEach((teardown) => teardown());
  });

  function build(options) {
    const rt = useInboxRealtime(options);
    teardowns.push(rt.teardown);
    return rt;
  }

  describe('flag-off parity (mandatory)', () => {
    let originalWebSocket;
    let webSocketSpy;

    beforeEach(() => {
      originalWebSocket = global.WebSocket;
      webSocketSpy = jest.fn();
      global.WebSocket = webSocketSpy;
      // Ensure the real singleton starts idle for every parity assertion.
      inboxRealtimeClient.stop();
    });

    afterEach(() => {
      inboxRealtimeClient.stop();
      inboxRealtimeClient.setSubscribedListener(null);
      global.WebSocket = originalWebSocket;
    });

    it.each([
      ['null', null],
      ['false', false],
    ])(
      'never opens a WebSocket or fetches a token when the flag is %s',
      async (_label, flagValue) => {
        const store = makeStore({ inboxRealtimeEnabled: flagValue });

        // Uses the REAL singleton client (no injected client), so a regression
        // that ignores the flag would hit the real WebSocket + token paths.
        const rt = build({ store });
        await rt.restart();
        await flushPromises();

        expect(webSocketSpy).not.toHaveBeenCalled();
        expect(generateCognitoIdToken).not.toHaveBeenCalled();
        expect(getAccountScopedUser).not.toHaveBeenCalled();
        expect(inboxRealtimeClient.state).toBe('idle');
      }
    );
  });

  describe('restart gating', () => {
    it('stops the client without resolving a UUID when the flag is off', async () => {
      const client = makeClient();
      const resolveAccountUuid = jest.fn().mockResolvedValue(SESSION_UUID);
      const store = makeStore({ inboxRealtimeEnabled: false });

      const rt = build({ store, client, resolveAccountUuid });
      await rt.restart();

      expect(client.start).not.toHaveBeenCalled();
      expect(resolveAccountUuid).not.toHaveBeenCalled();
      expect(client.stop).toHaveBeenCalled();
    });

    it('treats a non-true flag value strictly (no client activity)', async () => {
      const client = makeClient();
      const resolveAccountUuid = jest.fn().mockResolvedValue(SESSION_UUID);
      // Truthy-but-not-true values must not enable the client.
      const store = makeStore({ inboxRealtimeEnabled: 'true' });

      const rt = build({ store, client, resolveAccountUuid });
      await rt.restart();

      expect(client.start).not.toHaveBeenCalled();
      expect(resolveAccountUuid).not.toHaveBeenCalled();
    });

    it('stops then starts with the resolved UUID when the flag is on', async () => {
      const client = makeClient();
      const resolveAccountUuid = jest.fn().mockResolvedValue(SESSION_UUID);
      const store = makeStore({ inboxRealtimeEnabled: true });

      const rt = build({ store, client, resolveAccountUuid });
      await rt.restart();
      await flushPromises();

      expect(resolveAccountUuid).toHaveBeenCalled();
      const stopOrder = client.stop.mock.invocationCallOrder;
      const startOrder = client.start.mock.invocationCallOrder;
      expect(Math.min(...stopOrder)).toBeLessThan(Math.min(...startOrder));
      expect(client.start).toHaveBeenLastCalledWith(SESSION_UUID, false);
    });

    it('forwards user.is_super to the client', async () => {
      const client = makeClient();
      const resolveAccountUuid = jest.fn().mockResolvedValue(SESSION_UUID);
      const store = makeStore({
        inboxRealtimeEnabled: true,
        user: {
          is_super: true,
          current_account: { id: 7, uuid: SESSION_UUID },
        },
      });

      const rt = build({ store, client, resolveAccountUuid });
      await rt.restart();
      await flushPromises();

      expect(client.start).toHaveBeenLastCalledWith(SESSION_UUID, true);
    });

    it('does not start when the resolved UUID is null', async () => {
      const client = makeClient();
      const resolveAccountUuid = jest.fn().mockResolvedValue(null);
      const store = makeStore({ inboxRealtimeEnabled: true });

      const rt = build({ store, client, resolveAccountUuid });
      await rt.restart();
      await flushPromises();

      expect(client.start).not.toHaveBeenCalled();
      expect(client.stop).toHaveBeenCalled();
    });

    it('stops and logs when the resolver rejects', async () => {
      const client = makeClient();
      const error = new Error('boom');
      const resolveAccountUuid = jest.fn().mockRejectedValue(error);
      const logger = makeLogger();
      const store = makeStore({ inboxRealtimeEnabled: true });

      const rt = build({ store, client, resolveAccountUuid, logger });
      await rt.restart();
      await flushPromises();

      expect(client.start).not.toHaveBeenCalled();
      expect(client.stop).toHaveBeenCalled();
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Failed to resolve account UUID'),
        error
      );
    });

    it('ignores a superseded resolve (only the latest restart starts)', async () => {
      const client = makeClient();
      const queue = [deferred(), deferred(), deferred()];
      let index = 0;
      const resolveAccountUuid = jest.fn(() => queue[index++].promise);
      const store = makeStore({ inboxRealtimeEnabled: true });

      const rt = build({ store, client, resolveAccountUuid });

      // Setup already triggered restart #0 (queue[0]); add two more in flight.
      rt.restart();
      rt.restart();

      queue[0].resolve('uuid-0');
      queue[1].resolve('uuid-1');
      queue[2].resolve('uuid-2');
      await flushPromises();

      expect(client.start).toHaveBeenCalledTimes(1);
      expect(client.start).toHaveBeenCalledWith('uuid-2', false);
    });
  });

  describe('reactive watchers', () => {
    it('stops immediately when the flag flips off', async () => {
      const client = makeClient();
      const resolveAccountUuid = jest.fn().mockResolvedValue(SESSION_UUID);
      const store = makeStore({ inboxRealtimeEnabled: true });

      build({ store, client, resolveAccountUuid });
      await flushPromises();
      client.stop.mockClear();
      client.start.mockClear();

      store.commit('setFlag', false);
      await nextTick();
      await flushPromises();

      expect(client.stop).toHaveBeenCalled();
      expect(client.start).not.toHaveBeenCalled();
    });

    it('starts when the flag flips on', async () => {
      const client = makeClient();
      const resolveAccountUuid = jest.fn().mockResolvedValue(SESSION_UUID);
      const store = makeStore({ inboxRealtimeEnabled: false });

      build({ store, client, resolveAccountUuid });
      await flushPromises();
      client.stop.mockClear();
      client.start.mockClear();

      store.commit('setFlag', true);
      await nextTick();
      await flushPromises();

      expect(client.start).toHaveBeenCalledWith(SESSION_UUID, false);
    });

    it('restarts against the new UUID when the account context changes', async () => {
      const client = makeClient();
      const resolveAccountUuid = jest
        .fn()
        .mockResolvedValueOnce('uuid-initial')
        .mockResolvedValue('uuid-next');
      const store = makeStore({
        inboxRealtimeEnabled: true,
        multiAccountEnabled: true,
        routeAccountId: '10',
      });

      build({ store, client, resolveAccountUuid });
      await flushPromises();
      client.stop.mockClear();
      client.start.mockClear();

      store.commit('setRouteAccountId', '20');
      await nextTick();
      await flushPromises();

      expect(client.stop).toHaveBeenCalled();
      expect(client.start).toHaveBeenLastCalledWith('uuid-next', false);
    });

    it('clears conversationIdIndex on account-context restart (F7)', async () => {
      clearConversationIdIndex();
      setConversationIdMapping('conv-prior-account', '+15551110001');

      const client = makeClient();
      const resolveAccountUuid = jest
        .fn()
        .mockResolvedValueOnce('uuid-initial')
        .mockResolvedValue('uuid-next');
      const store = makeStore({
        inboxRealtimeEnabled: true,
        multiAccountEnabled: true,
        routeAccountId: '10',
      });

      build({ store, client, resolveAccountUuid });
      await flushPromises();
      // Initial restart already cleared the index; re-seed as if the first
      // account had learned a mapping during the session.
      setConversationIdMapping('conv-prior-account', '+15551110001');
      expect(getConversationIdMapping('conv-prior-account')).toBe(
        '+15551110001'
      );

      store.commit('setRouteAccountId', '20');
      await nextTick();
      await flushPromises();

      expect(getConversationIdMapping('conv-prior-account')).toBeUndefined();
    });
  });

  describe('subscribed dev logging', () => {
    it('logs a structured line when a subscribed frame is received in dev', async () => {
      const client = makeClient();
      const logger = makeLogger();
      const resolveAccountUuid = jest.fn().mockResolvedValue(SESSION_UUID);
      const store = makeStore({ inboxRealtimeEnabled: true });

      build({ store, client, resolveAccountUuid, logger, isDev: true });

      client.emitSubscribed({ reconcile_required: true });

      expect(client.setSubscribedListener).toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(
        expect.stringContaining('subscribed'),
        expect.objectContaining({
          accountContextId: 7,
          reconcileRequired: true,
        })
      );
    });

    it('does not log the subscribed line outside of dev', async () => {
      const client = makeClient();
      const logger = makeLogger();
      const resolveAccountUuid = jest.fn().mockResolvedValue(SESSION_UUID);
      const store = makeStore({ inboxRealtimeEnabled: true });

      build({ store, client, resolveAccountUuid, logger, isDev: false });

      client.emitSubscribed({ reconcile_required: false });

      expect(logger.info).not.toHaveBeenCalled();
    });
  });

  describe('teardown', () => {
    it('stops the client, clears the listener, and detaches watchers', async () => {
      const client = makeClient();
      const resolveAccountUuid = jest.fn().mockResolvedValue(SESSION_UUID);
      const store = makeStore({ inboxRealtimeEnabled: true });

      const rt = useInboxRealtime({ store, client, resolveAccountUuid });
      await flushPromises();

      rt.teardown();
      client.start.mockClear();
      client.stop.mockClear();

      // Watchers are detached, so store changes no longer drive the client.
      store.commit('setFlag', false);
      store.commit('setFlag', true);
      await nextTick();
      await flushPromises();

      expect(client.start).not.toHaveBeenCalled();
      expect(client.setSubscribedListener).toHaveBeenLastCalledWith(null);
    });
  });
});
