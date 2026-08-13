import type { ResponseMessage } from './accounts.integrations.api.types';

/** OAuth password grant */

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface OAuthTokenResponse {
  access_token: string;
  refresh_token: string;
  [key: string]: unknown;
}

/** PKCE callback tokens */

export interface AuthCallbackTokenResponse {
  accessToken: string;
  refreshToken: string;
}

/** Registration */

export interface SignupUserPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface SignupTokens {
  access_token?: string;
  refresh_token?: string;
  [key: string]: unknown;
}

export interface SignupResponse {
  user: Record<string, unknown>;
  tokens: SignupTokens;
  [key: string]: unknown;
}

/** Email / invitation confirmation */

export interface ConfirmEmailPayload {
  uuid: string;
}

export interface ConfirmInvitationPayload {
  uuid: string;
  password: string;
}

export interface WrappedApiResponse<T = unknown> {
  data: T;
}

/** Password reset */

export interface GetResetLinkPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
}

export type GetResetLinkResponse = ResponseMessage;

export type ResetPasswordResponse = ResponseMessage;

export interface BridgeHandshakeResponse {
  access_token: string;
  token_type?: string;
  expires_in?: number;
  user?: Record<string, unknown>;
  brand_context?: Record<string, unknown>;
  [key: string]: unknown;
}

/** Logout / Cognito */

export interface LogoutResponseData {
  [key: string]: unknown;
}

export interface CognitoIdTokenResponse {
  id_token: string;
}
