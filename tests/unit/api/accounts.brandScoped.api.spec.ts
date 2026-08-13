import axios from 'axios';
import {
  buildBrandScopedAccountsQuery,
  fetchBrandScopedAccounts,
} from '@/api/accounts.brandScoped.api';

jest.mock('axios');
jest.mock('@/auth/authHeader', () => ({
  getAuthHeader: () => ({ Authorization: 'Bearer test-token' }),
}));

const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('api/accounts.brandScoped', () => {
  describe('buildBrandScopedAccountsQuery', () => {
    it('serializes account_id selector with pagination', () => {
      const query = buildBrandScopedAccountsQuery({
        brand: { account_id: 1000 },
        limit: 500,
        offset: 0,
      });
      expect(query).toBe('brand%5Baccount_id%5D=1000&limit=500&offset=0');
    });

    it('prefers account_id and emits exactly one selector form', () => {
      const query = buildBrandScopedAccountsQuery({
        brand: { account_id: 7, uuid: 'u-1', xas_acct: 'x-1' },
      });
      expect(query).toBe('brand%5Baccount_id%5D=7');
    });

    it('falls back to uuid then xas_acct', () => {
      expect(buildBrandScopedAccountsQuery({ brand: { uuid: 'u-1' } })).toBe(
        'brand%5Buuid%5D=u-1'
      );
      expect(
        buildBrandScopedAccountsQuery({ brand: { xas_acct: 'x-1' } })
      ).toBe('brand%5Bxas_acct%5D=x-1');
    });
  });

  describe('fetchBrandScopedAccounts', () => {
    it('calls the v2/accounts collection with the Passport bearer', async () => {
      const data = {
        accounts: [],
        pagination: { limit: 500, offset: 0, total: 0 },
      };
      mockedAxios.get.mockResolvedValue({ data });

      const result = await fetchBrandScopedAccounts({
        brand: { account_id: 1000 },
        limit: 500,
      });

      expect(result).toBe(data);
      const [url, config] = mockedAxios.get.mock.calls[0];
      expect(url).toContain('v2/accounts?brand%5Baccount_id%5D=1000&limit=500');
      // Must NOT be rewritten into the account-scoped v2/accounts/{id}/… form.
      expect(url).not.toMatch(/v2\/accounts\/\d+\//);
      expect(config).toEqual({
        headers: { Authorization: 'Bearer test-token' },
      });
    });
  });
});
