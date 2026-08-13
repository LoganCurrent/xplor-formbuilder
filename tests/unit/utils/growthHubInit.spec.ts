import { shouldInitGrowthHub } from '@/utils/growthHubInit';

describe('shouldInitGrowthHub', () => {
  it.each([
    ['/dashboard', true],
    ['/dashboard', false],
    ['/calendar', true],
    ['/settings/integrations', false],
  ])(
    'initializes Growth Hub on non-anonymous path %s (isLoggedIn=%s)',
    (path, isLoggedIn) => {
      expect(shouldInitGrowthHub(path, isLoggedIn)).toBe(true);
    }
  );

  it('initializes Growth Hub on /signup for an authenticated user (franchisee onboarding)', () => {
    expect(shouldInitGrowthHub('/signup', true)).toBe(true);
  });

  it('does not initialize Growth Hub on /signup for a brand-new (logged-out) sign-up', () => {
    expect(shouldInitGrowthHub('/signup', false)).toBe(false);
  });

  it.each([
    ['/bridge-callback', true],
    ['/login', true],
    ['/logout', true],
    ['/forgot-password', true],
    ['/signup/pike13', true],
    ['/confirm/invitation/abc-123', true],
  ])(
    'does not initialize Growth Hub on other anonymous path %s even when authenticated',
    (path, isLoggedIn) => {
      expect(shouldInitGrowthHub(path, isLoggedIn)).toBe(false);
    }
  );
});
