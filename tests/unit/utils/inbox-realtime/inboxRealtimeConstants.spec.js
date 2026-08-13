import {
  PONG_DEADLINE_MS,
  REALTIME_DISCONNECT_GRACE_MS,
  REALTIME_FOCUS_STALE_THRESHOLD_MS,
  REALTIME_RECONCILE_INTERVAL_MS,
  REALTIME_STATUS_SHOW_LIVE,
} from '@/utils/inbox-realtime/inboxRealtimeConstants';
import { PING_INTERVAL_MS } from '@/utils/inbox-realtime/inboxRealtimeClient';

describe('inboxRealtimeConstants', () => {
  it('exports M4 timing and UX values from plan §2', () => {
    expect(REALTIME_DISCONNECT_GRACE_MS).toBe(15000);
    expect(REALTIME_FOCUS_STALE_THRESHOLD_MS).toBe(60000);
    expect(REALTIME_RECONCILE_INTERVAL_MS).toBe(300000);
    expect(REALTIME_STATUS_SHOW_LIVE).toBe(true);
  });

  it('sets the pong deadline to 2× the ping interval (plan §8 / F6)', () => {
    expect(PONG_DEADLINE_MS).toBe(60000);
    expect(PONG_DEADLINE_MS).toBe(2 * PING_INTERVAL_MS);
  });
});
