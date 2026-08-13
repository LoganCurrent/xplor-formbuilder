import axios from 'axios';
import router from '../router';
import { getAuthHeader as getAuthHeaderFn } from './authHeader';

const API_URL = 'http://brandbot.app/api/';
const LOGIN_URL = `${API_URL}auth/token`;

export interface LoginErrors {
  bag?: unknown;
  message?: string;
}

export interface LoginContext {
  errors: LoginErrors;
}

export type LoginCredentials = Record<string, string>;

export interface AuthUser {
  authenticated: boolean;
}

export interface AuthModule {
  user: AuthUser;
  login(
    this: AuthModule,
    context: LoginContext,
    creds: LoginCredentials,
    redirect?: string | number
  ): void;
  logout(this: AuthModule): void;
  checkAuth(this: AuthModule): void;
  getAuthHeader(): ReturnType<typeof getAuthHeaderFn>;
}

const auth: AuthModule = {
  user: {
    authenticated: false,
  },
  login(context, creds, redirect) {
    axios
      .post(LOGIN_URL, creds)
      .then((response) => {
        localStorage.setItem('access_token', response.data.access_token);
        localStorage.setItem('refresh_token', response.data.refresh_token);

        this.user.authenticated = true;

        if (redirect) {
          router.go(redirect as number);
        }
      })
      .catch((err: unknown) => {
        if (!axios.isAxiosError(err) || !err.response?.data) return;
        const data = err.response.data as {
          errors?: unknown;
          message?: string;
        };
        if (data.errors) context.errors.bag = data.errors;
        if (data.message) context.errors.message = data.message;
      });
  },
  logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    this.user.authenticated = false;
  },
  checkAuth() {
    const token = localStorage.getItem('access_token');

    if (token) {
      this.user.authenticated = true;
    } else {
      this.user.authenticated = false;
    }
  },
  getAuthHeader() {
    return getAuthHeaderFn();
  },
};

export default auth;
