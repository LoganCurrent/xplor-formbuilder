import {
  getFanoutReceivedAt,
  stampFanoutReceivedAt,
} from '@/utils/inbox-realtime/fanoutReceiveTime';

describe('fanoutReceiveTime', () => {
  it('stamps once per frame object and never mutates the frame', () => {
    const frame = { type: 'message.received', event_id: 'evt-1' };

    stampFanoutReceivedAt(frame, 100);
    stampFanoutReceivedAt(frame, 999);

    expect(getFanoutReceivedAt(frame)).toBe(100);
    expect(frame).toEqual({ type: 'message.received', event_id: 'evt-1' });
  });

  it('ignores non-objects and non-finite timestamps', () => {
    stampFanoutReceivedAt(null, 1);
    stampFanoutReceivedAt(undefined, 1);
    const frame = {};
    stampFanoutReceivedAt(frame, Number.NaN);
    expect(getFanoutReceivedAt(frame)).toBeUndefined();
  });
});
