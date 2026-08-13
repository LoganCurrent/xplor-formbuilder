import { http, HttpResponse } from 'msw';
import type { CognitoIdTokenResponse } from '@/api/types/auth.api.types';

/**
 * Handlers applied to every browser spec. Keep this list to endpoints that most
 * specs need; scope anything spec-specific with `worker.use(...)` instead.
 *
 * `auth/tokens/cognito` is served by generateCognitoIdToken() in
 * src/api/auth.api.ts through the authAxios instance. The path sits on
 * AuthAxios's account-scope exclusion list, so the request interceptor leaves
 * it untouched and the URL that reaches MSW is the one written here.
 */
export const handlers = [
  http.get('*/auth/tokens/cognito', () =>
    HttpResponse.json<CognitoIdTokenResponse>({ id_token: 'mock-id-token' })
  ),
];
