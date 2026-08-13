// @ts-nocheck — plain-axios mock via jest-mock-axios, mirrors api/index.spec.ts.
import mockAxios from 'jest-mock-axios';
import { bridgeHandshake } from '@/api/auth.api';

afterEach(() => mockAxios.reset());

describe('api.bridgeHandshake()', () => {
  const apiUrl = 'http://theapi.com/api/';

  beforeEach(() => {
    process.env.VUE_APP_API_URL = apiUrl;
  });

  it('POSTs auth/bridge with the XAS bearer header and no body', async () => {
    const payload = { access_token: 'passport-access-token' };
    mockAxios.post.mockResolvedValue({ data: payload });

    await expect(bridgeHandshake('xas.handshake.jwt')).resolves.toEqual(
      payload
    );
    expect(mockAxios.post).toHaveBeenCalledWith(
      `${apiUrl}auth/bridge`,
      undefined,
      { headers: { Authorization: 'Bearer xas.handshake.jwt' } }
    );
  });

  it('propagates handshake errors to the caller', async () => {
    const error = { response: { status: 503, data: {} } };
    mockAxios.post.mockRejectedValue(error);
    await expect(bridgeHandshake('xas.jwt')).rejects.toBe(error);
  });
});
