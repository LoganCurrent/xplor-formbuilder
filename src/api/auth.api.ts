import axios from 'axios';
import {
  get as getCookie,
  remove as removeCookie,
  set as setCookie,
} from 'es-cookie';
import pkceChallenge from 'pkce-challenge';
import authAxios from './AuthAxios';
import type {
  AuthCallbackTokenResponse,
  BridgeHandshakeResponse,
  CognitoIdTokenResponse,
  ConfirmEmailPayload,
  ConfirmInvitationPayload,
  GetResetLinkPayload,
  GetResetLinkResponse,
  LoginCredentials,
  LogoutResponseData,
  OAuthTokenResponse,
  ResetPasswordPayload,
  ResetPasswordResponse,
  SignupResponse,
  SignupUserPayload,
  WrappedApiResponse,
} from './types/auth.api.types';

const AUTH_CODE_VERIFIER_COOKIE_NAME = 'xpl-auth-code-verifier';

function getApiUrl() {
  return process.env.VUE_APP_API_URL;
}

export async function loginUser(creds: LoginCredentials) {
  const passwordClientId = process.env.VUE_APP_PASSWORD_CLIENT_ID;
  const passwordClientSecret = process.env.VUE_APP_PASSWORD_CLIENT_SECRET;
  const formData = new FormData();
  formData.append('grant_type', 'password');
  formData.append('client_id', passwordClientId);
  formData.append('client_secret', passwordClientSecret);
  formData.append('username', creds.email);
  formData.append('password', creds.password);
  formData.append('scope', '');
  const oauthBaseUrl = getApiUrl().replace('api/', '');

  const response = await axios.post<OAuthTokenResponse>(
    `${oauthBaseUrl}oauth/token`,
    formData
  );
  return response.data;
}

export function buildLoginLink() {
  const AUTH_CLIENT_ID = process.env.VUE_APP_AUTH_CLIENT_ID;
  const AUTH_AUTHORIZE_URL = process.env.VUE_APP_AUTH_AUTHORIZE_URL;
  const { code_challenge: codeChallenge, code_verifier: codeVerifier } =
    pkceChallenge(128);
  // generating a random string for the state using the pkce-challenge package
  const { code_challenge: state } = pkceChallenge();
  const redirectURI = `${window.location.origin}/callback`;

  // we don't want these to live forever
  // state also supports values needed upon returning to the app from the authorizer
  setCookie(state, JSON.stringify({}), { expires: 1 });
  setCookie(AUTH_CODE_VERIFIER_COOKIE_NAME, codeVerifier, { expires: 1 });

  const params = new URLSearchParams({
    client_id: AUTH_CLIENT_ID,
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    redirect_uri: redirectURI,
    response_type: 'code',
    state,
  });
  const url = new URL(
    `${AUTH_AUTHORIZE_URL}/oauth2/authorize?${params.toString()}`
  );

  return url.toString();
}

export async function getToken(code: string, stateKey: string) {
  const apiUrl = getApiUrl();

  const codeVerifier = getCookie(AUTH_CODE_VERIFIER_COOKIE_NAME);
  removeCookie(AUTH_CODE_VERIFIER_COOKIE_NAME);

  const state = getCookie(stateKey);

  if (state === undefined) {
    throw new Error(
      'state was either not present or it did not match with stored state'
    );
  }

  removeCookie(stateKey);

  const params = new URLSearchParams({
    code,
    code_verifier: codeVerifier,
    redirect_uri: `${window.location.origin}/callback`,
  });

  const response = await axios.get<AuthCallbackTokenResponse>(
    `${apiUrl}auth/callback?${params.toString()}`
  );
  return response.data;
}

export function buildAuth0LoginLink() {
  const AUTH_CLIENT_ID = process.env.VUE_APP_AUTH0_CLIENT_ID;
  const AUTH_AUTHORIZE_URL = process.env.VUE_APP_AUTH0_AUTHORIZE_URL;
  const { code_challenge: codeChallenge, code_verifier: codeVerifier } =
    pkceChallenge(128);
  // generating a random string for the state using the pkce-challenge package
  const { code_challenge: state } = pkceChallenge();
  const redirectURI = `${window.location.origin}/callback`;

  // we don't want these to live forever
  // state also supports values needed upon returning to the app from the authorizer
  setCookie(state, JSON.stringify({}), { expires: 1 });
  setCookie(AUTH_CODE_VERIFIER_COOKIE_NAME, codeVerifier, { expires: 1 });

  const params = new URLSearchParams({
    client_id: AUTH_CLIENT_ID,
    scope: 'openid profile email',
    code_challenge_method: 'S256',
    code_challenge: codeChallenge,
    redirect_uri: redirectURI,
    response_type: 'code',
    state,
    organization: 'xplor-growth',
  });
  const url = new URL(`${AUTH_AUTHORIZE_URL}/authorize?${params.toString()}`);

  return url.toString();
}

export async function getAuth0Token(code: string, stateKey: string) {
  const apiUrl = getApiUrl();

  const codeVerifier = getCookie(AUTH_CODE_VERIFIER_COOKIE_NAME);
  removeCookie(AUTH_CODE_VERIFIER_COOKIE_NAME);

  const state = getCookie(stateKey);

  if (state === undefined) {
    throw new Error(
      'state was either not present or it did not match with stored state'
    );
  }

  removeCookie(stateKey);

  const params = new URLSearchParams({
    code,
    code_verifier: codeVerifier,
    redirect_uri: `${window.location.origin}/callback`,
  });

  const response = await axios.get<AuthCallbackTokenResponse>(
    `${apiUrl}auth/v2/callback?${params.toString()}`
  );
  return response.data;
}

export async function bridgeHandshake(xasToken: string) {
  const response = await axios.post<BridgeHandshakeResponse>(
    `${getApiUrl()}auth/bridge`,
    undefined,
    { headers: { Authorization: `Bearer ${xasToken}` } }
  );
  return response.data;
}

export async function logoutUser() {
  const response =
    await authAxios.post<WrappedApiResponse<LogoutResponseData>>('auth/logout');
  return response.data.data;
}

export async function signup(user: SignupUserPayload) {
  const response = await axios.post<SignupResponse>(
    `${getApiUrl()}auth/register`,
    user
  );
  return response.data;
}

export async function confirmEmail(payload: ConfirmEmailPayload) {
  const response = await axios.post<WrappedApiResponse>(
    `${getApiUrl()}users/confirm/email/`,
    payload
  );
  return response.data.data;
}

export async function confirmInvitation(payload: ConfirmInvitationPayload) {
  const response = await axios.post<WrappedApiResponse>(
    `${getApiUrl()}users/confirm/invitation/`,
    payload
  );
  return response.data.data;
}

export async function getResetLink(payload: GetResetLinkPayload) {
  const response = await axios.post<GetResetLinkResponse>(
    `${getApiUrl()}auth/reset/`,
    payload
  );
  return response.data;
}

export async function resetPassword(payload: ResetPasswordPayload) {
  const response = await axios.post<ResetPasswordResponse>(
    `${getApiUrl()}auth/password/reset/`,
    payload
  );
  return response.data;
}

export async function generateCognitoIdToken() {
  const response = await authAxios.get<CognitoIdTokenResponse>(
    'auth/tokens/cognito'
  );
  return response.data.id_token;
}
