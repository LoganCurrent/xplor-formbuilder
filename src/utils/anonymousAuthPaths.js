import { ACCOUNT_PICKER_PATH } from '@/router/accountScopedRoutes';

const ANONYMOUS_AUTH_PATHS = new Set([
  '/callback',
  '/bridge-callback',
  '/login',
  '/legacy-login',
  '/logout',
  '/forgot-password',
  '/confirm-needed',
  '/signup',
  '/signup/pike13',
  // Authenticated users with no current_account land here; hide product chrome
  // so NavbarSettings does not read current_account and crash (T45).
  ACCOUNT_PICKER_PATH,
  '/demo/landing-page',
]);

const ANONYMOUS_AUTH_PATH_PREFIXES = [
  '/confirm/invitation/',
  '/confirm/email/',
  '/reset-password/',
];

export function isAnonymousAuthPath(pathname) {
  if (ANONYMOUS_AUTH_PATHS.has(pathname)) {
    return true;
  }

  return ANONYMOUS_AUTH_PATH_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
}
