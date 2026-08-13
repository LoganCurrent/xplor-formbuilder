jest.mock('@sentry/vue', () => ({
  __esModule: true,
  addBreadcrumb: jest.fn(),
  captureMessage: jest.fn(),
  startSpan: jest.fn((options, callback) =>
    typeof callback === 'function' ? callback() : undefined
  ),
}));

import * as Sentry from '@sentry/vue';
import {
  INBOX_REALTIME_BREADCRUMB_CATEGORY,
  INBOX_REALTIME_BREADCRUMB_MESSAGES,
  INBOX_REALTIME_MESSAGES,
  INBOX_REALTIME_SPANS,
  createInboxRealtimeTelemetry,
} from '@/utils/inbox-realtime/inboxRealtimeTelemetry';

const ACCOUNT_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

/** method → §5.2 breadcrumb message */
const BREADCRUMB_HELPERS = {
  connectAttempt: INBOX_REALTIME_BREADCRUMB_MESSAGES.CONNECT_ATTEMPT,
  connectSuccess: INBOX_REALTIME_BREADCRUMB_MESSAGES.CONNECT_SUCCESS,
  connectFailure: INBOX_REALTIME_BREADCRUMB_MESSAGES.CONNECT_FAILURE,
  subscribeSuccess: INBOX_REALTIME_BREADCRUMB_MESSAGES.SUBSCRIBE_SUCCESS,
  disconnect: INBOX_REALTIME_BREADCRUMB_MESSAGES.DISCONNECT,
  reconnectAttempt: INBOX_REALTIME_BREADCRUMB_MESSAGES.RECONNECT_ATTEMPT,
  authExpiringHandled: INBOX_REALTIME_BREADCRUMB_MESSAGES.AUTH_EXPIRING_HANDLED,
  reconcileStarted: INBOX_REALTIME_BREADCRUMB_MESSAGES.RECONCILE_STARTED,
  reconcileCompleted: INBOX_REALTIME_BREADCRUMB_MESSAGES.RECONCILE_COMPLETED,
  dedupeSuppressed: INBOX_REALTIME_BREADCRUMB_MESSAGES.DEDUPE_SUPPRESSED,
};

describe('inboxRealtimeTelemetry', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('no-ops all Sentry calls when inboxRealtimeEnabled !== true', () => {
    const telemetry = createInboxRealtimeTelemetry({
      inboxRealtimeEnabled: false,
    });
    const callback = jest.fn(() => 'ran');

    Object.keys(BREADCRUMB_HELPERS).forEach((method) => {
      telemetry[method]({ account_id: ACCOUNT_ID });
    });
    telemetry.updateLatency({ account_id: ACCOUNT_ID, latency_ms: 1 });
    telemetry.reconcile({ account_id: ACCOUNT_ID, outcome: 'success' });
    expect(telemetry.startReconcileSpan(callback)).toBe('ran');

    expect(Sentry.addBreadcrumb).not.toHaveBeenCalled();
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
    expect(Sentry.startSpan).not.toHaveBeenCalled();
  });

  it('emits §5.2 breadcrumbs/messages with allowlisted data when enabled', () => {
    const telemetry = createInboxRealtimeTelemetry({
      inboxRealtimeEnabled: true,
    });
    const payload = {
      account_id: ACCOUNT_ID,
      event_id: 'evt-1',
      event_type: 'message.received',
      latency_ms: 42,
      body: 'secret',
      phone: '+15550000',
      name: 'PII',
    };
    const expectedData = {
      account_id: ACCOUNT_ID,
      event_id: 'evt-1',
      event_type: 'message.received',
      latency_ms: 42,
    };

    Object.entries(BREADCRUMB_HELPERS).forEach(([method, message]) => {
      telemetry[method](payload);
      expect(Sentry.addBreadcrumb).toHaveBeenLastCalledWith({
        category: INBOX_REALTIME_BREADCRUMB_CATEGORY,
        message,
        level: 'info',
        data: expectedData,
      });
    });

    telemetry.updateLatency(payload);
    expect(Sentry.captureMessage).toHaveBeenLastCalledWith(
      INBOX_REALTIME_MESSAGES.UPDATE_LATENCY,
      { level: 'info', extra: expectedData }
    );

    telemetry.reconcile({
      account_id: ACCOUNT_ID,
      reason: 'interval',
      duration_ms: 80,
      outcome: 'success',
      threads_added: 2,
      threads_updated: 1,
      error_class: 'http_503',
      name: 'PII',
    });
    expect(Sentry.captureMessage).toHaveBeenLastCalledWith(
      INBOX_REALTIME_MESSAGES.RECONCILE,
      {
        level: 'info',
        extra: {
          account_id: ACCOUNT_ID,
          reason: 'interval',
          duration_ms: 80,
          outcome: 'success',
          threads_added: 2,
          threads_updated: 1,
          error_class: 'http_503',
        },
      }
    );
  });

  it('span helpers use §5.2 names and fail open when Sentry is unavailable', () => {
    const enabled = createInboxRealtimeTelemetry({
      inboxRealtimeEnabled: true,
    });
    const work = jest.fn(() => 'ok');

    expect(enabled.startReconcileSpan(work, { account_id: ACCOUNT_ID })).toBe(
      'ok'
    );
    expect(Sentry.startSpan).toHaveBeenCalledWith(
      {
        name: INBOX_REALTIME_SPANS.RECONCILE,
        op: INBOX_REALTIME_BREADCRUMB_CATEGORY,
        attributes: { account_id: ACCOUNT_ID },
      },
      expect.any(Function)
    );
    expect(work).toHaveBeenCalledTimes(1);

    expect(enabled.startAuthRefreshSpan(work, { account_id: ACCOUNT_ID })).toBe(
      'ok'
    );
    expect(Sentry.startSpan).toHaveBeenLastCalledWith(
      {
        name: INBOX_REALTIME_SPANS.AUTH_REFRESH,
        op: INBOX_REALTIME_BREADCRUMB_CATEGORY,
        attributes: { account_id: ACCOUNT_ID },
      },
      expect.any(Function)
    );
    expect(work).toHaveBeenCalledTimes(2);

    // startSpan fails before invoking the callback → run work once (fail open).
    Sentry.startSpan.mockImplementationOnce(() => {
      throw new Error('sentry unavailable');
    });
    const fallback = jest.fn(() => 'fallback');
    expect(enabled.startReconcileSpan(fallback)).toBe('fallback');
    expect(fallback).toHaveBeenCalledTimes(1);

    const noSpanSdk = createInboxRealtimeTelemetry({
      inboxRealtimeEnabled: true,
      sentry: { addBreadcrumb: jest.fn(), captureMessage: jest.fn() },
    });
    expect(noSpanSdk.startAuthRefreshSpan(() => 'no-span')).toBe('no-span');
  });
});
