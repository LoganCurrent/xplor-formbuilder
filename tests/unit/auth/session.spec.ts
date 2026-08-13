import {
  clearAuthSession,
  isUnauthenticatedError,
} from '@/auth/session';

function axiosError(
  status: number,
  data: Record<string, unknown> = {}
): import('axios').AxiosError {
  return {
    isAxiosError: true as const,
    name: 'AxiosError',
    message: String(status),
    response: {
      status,
      statusText: status === 401 ? 'Unauthorized' : 'Error',
      data,
      headers: {},
    },
    toJSON: () => ({}),
  } as unknown as import('axios').AxiosError;
}

describe('isUnauthenticatedError', () => {
  it('returns true for axios 401 responses', () => {
    expect(isUnauthenticatedError(axiosError(401))).toBe(true);
  });

  it('returns true for axios responses with Unauthenticated body', () => {
    expect(
      isUnauthenticatedError(
        axiosError(403, { error: 'Unauthenticated.' })
      )
    ).toBe(true);
  });

  it('returns true for legacy rejected API error objects', () => {
    expect(isUnauthenticatedError({ error: 'Unauthenticated.' })).toBe(true);
  });

  it('returns false for unrelated errors', () => {
    expect(isUnauthenticatedError(new Error('network'))).toBe(false);
    expect(isUnauthenticatedError({ error: 'Server Error' })).toBe(false);
  });
});

describe('clearAuthSession', () => {
  it('removes auth keys from localStorage', () => {
    localStorage.setItem('access_token', 'x');
    localStorage.setItem('refresh_token', 'y');
    localStorage.setItem('user', '{}');

    clearAuthSession();

    expect(localStorage.getItem('access_token')).toBeFalsy();
    expect(localStorage.getItem('refresh_token')).toBeFalsy();
    expect(localStorage.getItem('user')).toBeFalsy();
  });
});
