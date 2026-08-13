import { getCurrentScope, onScopeDispose, watch } from 'vue';
import { useStore } from 'vuex';
import { resolveAccountUuid as defaultResolveAccountUuid } from '@/utils/inbox-realtime/accountUuidResolver';
import { clear as clearConversationIdIndex } from '@/utils/inbox-realtime/conversationIdIndex';
import { inboxRealtimeClient as defaultClient } from '@/utils/inbox-realtime/inboxRealtimeClient';

/**
 * Gate the realtime inbox WebSocket client on the `inboxRealtimeEnabled`
 * ConfigCat flag and the active account context.
 *
 * Behavior (plan §4, §5.1, §8):
 *   - The client only ever runs while
 *     `featureFlags.inboxRealtimeEnabled === true` (strict equality; `null`
 *     and `false` produce no client activity — no WebSocket, no token fetch).
 *   - The active account UUID is resolved via {@link resolveAccountUuid} from
 *     the account context; whenever `accountContextId` changes the client is
 *     stopped and restarted against the freshly resolved UUID. (`routeAccountId`
 *     is not watched on its own: with `multiAccountEnabled` off it can change
 *     on account-prefixed navigations while the resolved UUID stays the same.)
 *   - When the flag turns off the client is stopped immediately.
 *   - `user.is_super` is forwarded to the client for the connect URL.
 *   - In development, a structured log line is emitted when the client
 *     receives a `subscribed` frame.
 *
 * All collaborators are injectable so the composable can be unit tested without
 * a live WebSocket, and so it can be driven from a plain Vuex store.
 *
 * @param {{
 *   store?: import('vuex').Store<any>,
 *   client?: import('@/utils/inbox-realtime/inboxRealtimeClient').InboxRealtimeClient,
 *   resolveAccountUuid?: (context: { state: object, getters: object }) => Promise<string | null>,
 *   logger?: { info: Function, warn: Function, error: Function },
 *   isDev?: boolean,
 * }} [options]
 * @returns {{ restart: () => Promise<void>, stop: () => void, teardown: () => void }}
 */
export function useInboxRealtime(options = {}) {
  const store = options.store ?? useStore();
  const client = options.client ?? defaultClient;
  const resolveAccountUuid =
    options.resolveAccountUuid ?? defaultResolveAccountUuid;
  const logger = options.logger ?? console;
  const isDev = options.isDev ?? process.env.NODE_ENV !== 'production';

  // Monotonic guard so a slower resolve cannot start the client after a newer
  // account change (or a flag-off) has superseded it.
  let syncSeq = 0;

  const isEnabled = () =>
    store.getters.featureFlags?.inboxRealtimeEnabled === true;

  const isSuperUser = () => store.state.user?.is_super === true;

  function stop() {
    syncSeq += 1;
    client.stop();
  }

  async function restart() {
    const seq = ++syncSeq;

    if (!isEnabled()) {
      client.stop();
      return;
    }

    // Abort any in-flight start/connection immediately. Waiting until after
    // resolveAccountUuid would leave a superseded start free to open (and
    // briefly subscribe) against a stale account UUID.
    client.stop();
    // Index rebuild merges (plan §8 F7); clear on account-context restart so
    // mappings from the previous account cannot linger in the process singleton.
    clearConversationIdIndex();

    let accountUuid;
    try {
      accountUuid = await resolveAccountUuid({
        state: store.state,
        getters: store.getters,
      });
    } catch (error) {
      logger.error(
        '[useInboxRealtime] Failed to resolve account UUID; stopping client.',
        error
      );
      if (seq === syncSeq) {
        client.stop();
      }
      return;
    }

    // A newer restart()/stop() ran while we were resolving the UUID.
    if (seq !== syncSeq) {
      return;
    }

    if (accountUuid == null) {
      return;
    }

    await client.start(accountUuid, isSuperUser());
  }

  if (typeof client.setSubscribedListener === 'function') {
    client.setSubscribedListener((frame) => {
      if (!isDev) {
        return;
      }
      logger.info('[useInboxRealtime] Inbox realtime subscribed.', {
        accountContextId: store.getters.accountContextId ?? null,
        reconcileRequired: frame?.reconcile_required === true,
      });
    });
  }

  const stopFlagWatch = watch(
    () => store.getters.featureFlags?.inboxRealtimeEnabled === true,
    (enabled) => {
      if (enabled) {
        restart();
      } else {
        stop();
      }
    }
  );

  const stopAccountWatch = watch(
    () => store.getters.accountContextId,
    () => {
      restart();
    }
  );

  function teardown() {
    stopFlagWatch();
    stopAccountWatch();
    if (typeof client.setSubscribedListener === 'function') {
      client.setSubscribedListener(null);
    }
    stop();
  }

  if (getCurrentScope()) {
    onScopeDispose(teardown);
  }

  // Kick off the initial connection when the flag is already on at mount.
  restart();

  return { restart, stop, teardown };
}

export default useInboxRealtime;
