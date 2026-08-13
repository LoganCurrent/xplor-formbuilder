/**
 * SPA account-switch navigation helpers (multiAccountEnabled).
 */
import {
  ACCOUNT_AGNOSTIC_PATHS,
  NON_PRESERVABLE_ACCOUNT_PATHS,
  NON_RESOURCE_ROUTE_PARAMS,
  routeHasResourceParams,
  stripAccountIdPrefix,
} from '@/router/accountScopedRoutes';
import {
  isSettingsTabDenied,
  settingsTabSlugFromPath,
  type SettingsAccessContext,
} from '@/utils/settingsAccess';

export const DEFAULT_ACCOUNT_PATH = '/dashboard';
export {
  NON_PRESERVABLE_ACCOUNT_PATHS,
  NON_RESOURCE_ROUTE_PARAMS,
  routeHasResourceParams,
};

export interface BuildAccountSwitchTargetOptions {
  hasResourceParams?: boolean;
  isAccountScopedTarget?: (path: string) => boolean;
  settingsAccess?: SettingsAccessContext;
}

export function buildAccountSwitchTarget(
  accountId: number | string,
  currentPath: string,
  {
    hasResourceParams = false,
    isAccountScopedTarget,
    settingsAccess,
  }: BuildAccountSwitchTargetOptions = {}
): string {
  const agnosticPath = stripAccountIdPrefix(currentPath || '');

  const settingsTabDenied =
    settingsAccess != null &&
    isSettingsTabDenied(settingsTabSlugFromPath(agnosticPath), settingsAccess);

  const canPreserve =
    !hasResourceParams &&
    !settingsTabDenied &&
    typeof agnosticPath === 'string' &&
    agnosticPath.startsWith('/') &&
    !ACCOUNT_AGNOSTIC_PATHS.has(agnosticPath) &&
    !NON_PRESERVABLE_ACCOUNT_PATHS.has(agnosticPath) &&
    (typeof isAccountScopedTarget !== 'function' ||
      isAccountScopedTarget(`/${accountId}${agnosticPath}`));

  const targetPath = canPreserve ? agnosticPath : DEFAULT_ACCOUNT_PATH;
  return `/${accountId}${targetPath}`;
}
