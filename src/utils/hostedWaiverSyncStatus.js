import store from '@/store';
import EventBus from '@/event-bus';

export const HOSTED_WAIVER_SYNC_STATUS_EVENT =
  'form:has-synced-children-updated';

export function emitHostedWaiverUnblockAfterSync() {
  if (!store.getters.featureFlags.enableHomeLocationsSelector) {
    return;
  }

  EventBus.$emit(HOSTED_WAIVER_SYNC_STATUS_EVENT, true);
}
