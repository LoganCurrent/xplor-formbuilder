import {
  getMessageStatusRank,
  isStatusRegression,
  MESSAGE_STATUS_RANK,
  shouldApplyStatusUpdate,
} from '@/utils/inbox-realtime/messageStatusRank';

describe('messageStatusRank', () => {
  describe('MESSAGE_STATUS_RANK', () => {
    it('orders terminal statuses above in-flight statuses', () => {
      expect(MESSAGE_STATUS_RANK.delivered).toBeGreaterThan(
        MESSAGE_STATUS_RANK.sent
      );
      expect(MESSAGE_STATUS_RANK.failed).toBeGreaterThan(
        MESSAGE_STATUS_RANK.queued
      );
      expect(MESSAGE_STATUS_RANK.undelivered).toBeGreaterThan(
        MESSAGE_STATUS_RANK.sending
      );
      expect(MESSAGE_STATUS_RANK.queued).toBeGreaterThan(
        MESSAGE_STATUS_RANK['message-created']
      );
    });
  });

  describe('getMessageStatusRank', () => {
    it.each([
      ['delivered', MESSAGE_STATUS_RANK.delivered],
      ['DELIVERED', MESSAGE_STATUS_RANK.delivered],
      ['message-created', MESSAGE_STATUS_RANK['message-created']],
      ['queued', MESSAGE_STATUS_RANK.queued],
      ['sent', MESSAGE_STATUS_RANK.sent],
      ['failed', MESSAGE_STATUS_RANK.failed],
      ['undelivered', MESSAGE_STATUS_RANK.undelivered],
    ])('maps %s to its rank', (status, expectedRank) => {
      expect(getMessageStatusRank(status)).toBe(expectedRank);
    });

    it('returns 0 for unknown, null, or empty statuses', () => {
      expect(getMessageStatusRank('unknown-status')).toBe(0);
      expect(getMessageStatusRank(null)).toBe(0);
      expect(getMessageStatusRank(undefined)).toBe(0);
      expect(getMessageStatusRank('')).toBe(0);
    });
  });

  describe('isStatusRegression', () => {
    it('detects regression from delivered to queued', () => {
      expect(isStatusRegression('delivered', 'queued')).toBe(true);
    });

    it('detects regression from sent to queued', () => {
      expect(isStatusRegression('sent', 'queued')).toBe(true);
    });

    it('allows progression from queued to sent to delivered', () => {
      expect(isStatusRegression('queued', 'sent')).toBe(false);
      expect(isStatusRegression('sent', 'delivered')).toBe(false);
    });

    it('allows same-rank updates', () => {
      expect(isStatusRegression('delivered', 'delivered')).toBe(false);
      expect(isStatusRegression('failed', 'undelivered')).toBe(false);
    });

    it('does not treat unknown incoming status as regression', () => {
      expect(isStatusRegression('delivered', 'mystery')).toBe(false);
    });

    it('does not treat missing current status as regression', () => {
      expect(isStatusRegression(null, 'queued')).toBe(false);
      expect(isStatusRegression(undefined, 'delivered')).toBe(false);
    });
  });

  describe('shouldApplyStatusUpdate', () => {
    it('rejects status regression', () => {
      expect(shouldApplyStatusUpdate('delivered', 'queued')).toBe(false);
    });

    it('accepts forward progress and same-rank updates', () => {
      expect(shouldApplyStatusUpdate('queued', 'sent')).toBe(true);
      expect(shouldApplyStatusUpdate('sent', 'delivered')).toBe(true);
      expect(shouldApplyStatusUpdate('delivered', 'delivered')).toBe(true);
    });
  });
});
