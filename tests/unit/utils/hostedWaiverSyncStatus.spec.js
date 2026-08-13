import EventBus from '@/event-bus';
import {
  emitHostedWaiverUnblockAfterSync,
  HOSTED_WAIVER_SYNC_STATUS_EVENT,
} from '@/utils/hostedWaiverSyncStatus';

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

jest.mock('@/store', () => ({
  getters: {
    featureFlags: {
      enableHomeLocationsSelector: false,
    },
  },
}));

const mockStore = require('@/store');

describe('hostedWaiverSyncStatus', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStore.getters.featureFlags.enableHomeLocationsSelector = false;
  });

  describe('emitHostedWaiverUnblockAfterSync', () => {
    it('does not emit when enableHomeLocationsSelector is disabled', () => {
      emitHostedWaiverUnblockAfterSync();

      expect(EventBus.$emit).not.toHaveBeenCalled();
    });

    it('emits unblock event when flag is on', () => {
      mockStore.getters.featureFlags.enableHomeLocationsSelector = true;

      emitHostedWaiverUnblockAfterSync();

      expect(EventBus.$emit).toHaveBeenCalledWith(
        HOSTED_WAIVER_SYNC_STATUS_EVENT,
        true
      );
    });
  });
});
