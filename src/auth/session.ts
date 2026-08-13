import axios from 'axios';

type ApiErrorBody = {
  error?: string;
  message?: string;
};

/** True when the API rejected the session (401 or Laravel-style Unauthenticated body). */
export function isUnauthenticatedError(err: unknown): boolean {
  if (axios.isAxiosError(err)) {
    if (err.response?.status === 401) {
      return true;
    }

    const data = err.response?.data as ApiErrorBody | undefined;
    return (
      data?.error === 'Unauthenticated.' || data?.message === 'Unauthenticated.'
    );
  }

  if (err && typeof err === 'object') {
    const record = err as ApiErrorBody;
    return (
      record.error === 'Unauthenticated.' ||
      record.message === 'Unauthenticated.'
    );
  }

  return false;
}

export function clearAuthSession(): void {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
}
