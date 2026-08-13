import authAxios from '@/api/AuthAxios';
import { EmailMetricsService } from '@/store/email-metrics';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('EmailMetricsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    EmailMetricsService.clearCache();
    resetIntegrationsAuthAxiosMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('getMetrics', () => {
    it('fetches metrics from the API and caches the stats', async () => {
      const stats = { opens: 10, clicks: 2 };
      setupIntegrationsAuthAxiosGet({
        'emails/email-uuid/performance': { stats },
      });

      await expect(
        EmailMetricsService.getMetrics('email-uuid')
      ).resolves.toEqual(stats);
      expect(authAxios.get).toHaveBeenCalledWith('emails/email-uuid/performance');
      expect(EmailMetricsService.hasMetrics('email-uuid')).toBe(true);
    });

    it('returns cached metrics without calling the API again', async () => {
      const stats = { opens: 5 };
      setupIntegrationsAuthAxiosGet({
        'emails/cached-uuid/performance': { stats },
      });

      await EmailMetricsService.getMetrics('cached-uuid');
      await EmailMetricsService.getMetrics('cached-uuid');

      expect(authAxios.get).toHaveBeenCalledTimes(1);
    });

    it('deduplicates concurrent requests for the same uuid', async () => {
      let resolveRequest;
      const pending = new Promise((resolve) => {
        resolveRequest = resolve;
      });
      jest.mocked(authAxios.get).mockReturnValue(pending);

      const first = EmailMetricsService.getMetrics('pending-uuid');
      const second = EmailMetricsService.getMetrics('pending-uuid');

      resolveRequest({ data: { stats: { opens: 1 } } });

      await expect(first).resolves.toEqual({ opens: 1 });
      await expect(second).resolves.toEqual({ opens: 1 });
      expect(authAxios.get).toHaveBeenCalledTimes(1);
    });
  });

  describe('hasMetrics', () => {
    it('returns false when the uuid is not cached', () => {
      expect(EmailMetricsService.hasMetrics('missing-uuid')).toBe(false);
    });
  });

  describe('clearCache', () => {
    it('removes all cached metrics', async () => {
      setupIntegrationsAuthAxiosGet({
        'emails/clear-me/performance': { stats: { opens: 1 } },
      });

      await EmailMetricsService.getMetrics('clear-me');
      expect(EmailMetricsService.hasMetrics('clear-me')).toBe(true);

      EmailMetricsService.clearCache();

      expect(EmailMetricsService.hasMetrics('clear-me')).toBe(false);
    });
  });
});
