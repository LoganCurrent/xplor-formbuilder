import { getAccountScopeStore } from '@/api/accountScopeStoreRef';

export const multitabChannel = new BroadcastChannel('multitab-sync');

/**
 * When `multiAccountEnabled` is on each tab follows its own URL account context
 * (see T46/T47), so the legacy cross-tab `context::refresh` sync must be
 * disabled: switching account in one tab must not force sibling tabs to reload
 * onto the switched account. Flag off keeps today's behavior.
 *
 * Read synchronously from the store bound via `accountScopeStoreRef` (the same
 * ESM-safe, circular-import-free pattern AuthAxios uses) so this plain module
 * can consult the flag without statically importing the Vuex store.
 *
 * @returns {boolean}
 */
const isMultiAccountEnabled = () =>
  Boolean(getAccountScopeStore()?.getters?.featureFlags?.multiAccountEnabled);

multitabChannel.onmessage = (event) => {
  // Defensive: a tab running with the flag on must never be reloaded onto a
  // different account by a legacy tab still posting the refresh.
  if (isMultiAccountEnabled()) {
    return;
  }
  const { data } = event;
  console.info('context::refresh event received');
  if (data.type === 'context::refresh') {
    window.location.assign(window.location.href);
  }
};

/**
 * Refresh all tabs/windows/iframes in the current browser session.
 * This is useful when the user switches accounts in one tab and the remaining tabs remain stale.
 */
const refreshAllContexts = () => {
  // With per-tab account context (multiAccountEnabled) each tab owns its own
  // account via its URL, so do not broadcast a cross-tab refresh.
  if (isMultiAccountEnabled()) {
    return;
  }
  console.info('context::refresh has been dispatched successfully');
  multitabChannel.postMessage({
    type: 'context::refresh',
  });
};

export default refreshAllContexts;
