import authAxios from '@/api/AuthAxios';
import { getAccountScopedUser, getCurrentUser } from '@/api/users.api';
import type { AxiosResponse } from 'axios';

jest.mock('@/api/AuthAxios');

describe('users.api', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getCurrentUser', () => {
    it('reads the v1 `user` endpoint and persists the payload', async () => {
      const user = { id: 1, email: 'a@b.com' };
      const mockResponse: Partial<AxiosResponse> = {
        data: { data: user },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse as AxiosResponse);

      const result = await getCurrentUser();

      expect(authAxios.get).toHaveBeenCalledWith('user');
      expect(result).toEqual(user);
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'user',
        JSON.stringify(user)
      );
    });
  });

  describe('getAccountScopedUser (BTQ2-98 / T46)', () => {
    it('requests the already-prefixed v2/accounts/{id}/user path (single prefix)', async () => {
      const user = { id: 1, current_account: { id: 321, good_standing: true } };
      const mockResponse: Partial<AxiosResponse> = {
        data: { data: user },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };
      jest
        .mocked(authAxios.get)
        .mockResolvedValueOnce(mockResponse as AxiosResponse);

      const result = await getAccountScopedUser(321);

      expect(authAxios.get).toHaveBeenCalledWith('v2/accounts/321/user');
      expect(result).toEqual(user);
    });

    it('does not persist to localStorage (session profile stays on v1 `user`)', async () => {
      const user = { id: 1 };
      jest.mocked(authAxios.get).mockResolvedValueOnce({
        data: { data: user },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      } as AxiosResponse);

      await getAccountScopedUser('654');

      expect(authAxios.get).toHaveBeenCalledWith('v2/accounts/654/user');
      expect(localStorage.setItem).not.toHaveBeenCalledWith(
        'user',
        expect.anything()
      );
    });
  });
});
