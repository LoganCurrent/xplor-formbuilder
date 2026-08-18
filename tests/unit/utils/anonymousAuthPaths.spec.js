import { isAnonymousAuthPath } from '@/utils/anonymousAuthPaths';

describe('anonymousAuthPaths', () => {
  it.each([
    '/callback',
    '/bridge-callback',
    '/login',
    '/legacy-login',
    '/logout',
    '/forgot-password',
    '/confirm-needed',
    '/signup',
    '/signup/pike13',
    '/select-account',
    '/demo/landing-page',
  ])('treats %s as an anonymous auth path', (path) => {
    expect(isAnonymousAuthPath(path)).toBe(true);
  });

  it.each([
    '/confirm/invitation/abc-123',
    '/confirm/email/abc-123',
    '/reset-password/token-123',
  ])('treats %s as an anonymous auth path', (path) => {
    expect(isAnonymousAuthPath(path)).toBe(true);
  });

  it.each([
    '/calendar',
    '/dashboard',
    '/settings/team',
    '/campaigns',
    '/confirm/invitation',
    '/verified-emails/confirm/abc-123',
  ])('does not treat %s as an anonymous auth path', (path) => {
    expect(isAnonymousAuthPath(path)).toBe(false);
  });
});
