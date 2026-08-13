import { isAnonymousAuthPath } from '@/utils/anonymousAuthPaths';

// The sign-up flow is registered as an anonymous auth path so that the
// in-app navigation stays hidden for brand-new sign-ups. However, existing
// authenticated users are also routed through `/signup` when onboarding a new
// franchisee/location (for example the MarianaTek -> Xplor Gym integration
// step, which reloads to `/signup` after creating the account). Those users
// must keep the Growth Hub navigation shell, so Growth Hub is allowed to
// initialize on `/signup` only when the user is already authenticated. A
// brand-new sign-up is never logged in yet and also lacks a Growth Hub
// session, so it correctly stays without the shell.
const AUTHENTICATED_ONLY_GROWTH_HUB_PATHS = new Set<string>(['/signup']);

export function shouldInitGrowthHub(
  pathname: string,
  isLoggedIn: boolean
): boolean {
  if (!isAnonymousAuthPath(pathname)) {
    return true;
  }

  return isLoggedIn && AUTHENTICATED_ONLY_GROWTH_HUB_PATHS.has(pathname);
}
