import {
  REALTIME_FOCUS_STALE_THRESHOLD_MS,
  REALTIME_RECONCILE_INTERVAL_MS,
} from '@/utils/inbox-realtime/inboxRealtimeConstants';
import { createInboxReconcileScheduler } from '@/utils/inbox-realtime/inboxReconcileScheduler';

const flushPromises = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('inboxReconcileScheduler', () => {
  let scheduler;
  let reconcileFn;
  let getContext;
  let isEnabled;
  let degradedListener;
  let hidden;

  beforeEach(() => {
    jest.useFakeTimers();
    hidden = false;
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => hidden,
    });

    reconcileFn = jest.fn().mockResolvedValue(undefined);
    getContext = jest.fn(() => ({ degraded: false, disconnected: false }));
    isEnabled = jest.fn(() => true);
    degradedListener = null;
    scheduler = createInboxReconcileScheduler();
    scheduler.start({
      reconcileFn,
      getContext,
      isEnabled,
      onDegradedChange: (listener) => {
        degradedListener = listener;
        return () => {
          degradedListener = null;
        };
      },
    });
  });

  afterEach(() => {
    scheduler.stop();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  async function advance(ms) {
    jest.advanceTimersByTime(ms);
    await flushPromises();
  }

  it('advances 5 min → reconcile once with reason periodic', async () => {
    await advance(REALTIME_RECONCILE_INTERVAL_MS);
    expect(reconcileFn).toHaveBeenCalledTimes(1);
    expect(reconcileFn).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'periodic' })
    );
  });

  it('document.hidden → periodic does not fire', async () => {
    scheduler.stop();
    hidden = true;
    scheduler.start({
      reconcileFn,
      getContext,
      isEnabled,
    });
    await advance(REALTIME_RECONCILE_INTERVAL_MS * 2);
    expect(reconcileFn).not.toHaveBeenCalled();
  });

  it('visibility visible + stale → reason focus', async () => {
    await advance(REALTIME_RECONCILE_INTERVAL_MS);
    reconcileFn.mockClear();
    jest.advanceTimersByTime(REALTIME_FOCUS_STALE_THRESHOLD_MS + 1);

    hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    await flushPromises();

    expect(reconcileFn).toHaveBeenCalledTimes(1);
    expect(reconcileFn).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'focus' })
    );
  });

  it('visibility visible + healthy → interval restarted, no reconcile', async () => {
    await advance(REALTIME_RECONCILE_INTERVAL_MS);
    reconcileFn.mockClear();
    jest.advanceTimersByTime(REALTIME_FOCUS_STALE_THRESHOLD_MS - 1000);

    hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    await flushPromises();
    expect(reconcileFn).not.toHaveBeenCalled();

    await advance(REALTIME_RECONCILE_INTERVAL_MS);
    expect(reconcileFn).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'periodic' })
    );
  });

  it('focus + visibility within 1s → single reconcile', async () => {
    await advance(REALTIME_RECONCILE_INTERVAL_MS);
    reconcileFn.mockClear();
    jest.advanceTimersByTime(REALTIME_FOCUS_STALE_THRESHOLD_MS + 1);

    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    await flushPromises();

    expect(reconcileFn).toHaveBeenCalledTimes(1);
    expect(reconcileFn).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'focus' })
    );
  });

  it('degraded → resubscribe → reason disconnected_recovery once', async () => {
    degradedListener({ degraded: true, state: 'backoff' });
    await flushPromises();
    expect(reconcileFn).not.toHaveBeenCalled();

    degradedListener({ degraded: false, state: 'subscribed' });
    await flushPromises();
    expect(reconcileFn).toHaveBeenCalledTimes(1);
    expect(reconcileFn).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'disconnected_recovery' })
    );

    reconcileFn.mockClear();
    degradedListener({ degraded: false, state: 'subscribed' });
    await flushPromises();
    expect(reconcileFn).not.toHaveBeenCalled();
  });

  it('stop() clears interval and listeners', async () => {
    const removeDoc = jest.spyOn(document, 'removeEventListener');
    const removeWin = jest.spyOn(window, 'removeEventListener');

    scheduler.stop();

    expect(degradedListener).toBeNull();
    expect(removeDoc).toHaveBeenCalledWith(
      'visibilitychange',
      expect.any(Function)
    );
    expect(removeWin).toHaveBeenCalledWith('focus', expect.any(Function));

    await advance(REALTIME_RECONCILE_INTERVAL_MS * 2);
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
    await flushPromises();
    expect(reconcileFn).not.toHaveBeenCalled();
  });
});
