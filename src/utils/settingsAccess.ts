/** Settings tab gates for checkUIASettings and SPA account-switch. */
import { slugToTab } from '@/utils/settingsTabSlugs';

export interface SettingsAccessContext {
  isUIAVendor?: boolean;
  isHQ?: boolean;
  currentUserActiveVendor?: string | null;
  isBrandBotAdmin?: boolean;
}

export function isSettingsTabDenied(
  tabSlug: string | null | undefined,
  ctx: SettingsAccessContext
): boolean {
  if (!tabSlug) return false;

  const tabKey = slugToTab(tabSlug);
  const isBrandBotAdminTab =
    tabKey.startsWith('admin') || ['debug', 'feature_flag'].includes(tabKey);

  if (ctx.isUIAVendor && tabKey === 'franchise_mapping') return true;
  if (
    !ctx.isHQ &&
    ctx.currentUserActiveVendor === 'marianatek' &&
    tabKey === 'franchise_mapping'
  ) {
    return true;
  }
  if (isBrandBotAdminTab && !ctx.isBrandBotAdmin) return true;
  return false;
}

export function settingsTabSlugFromPath(
  agnosticPath: string | null | undefined
): string | null {
  if (!agnosticPath || typeof agnosticPath !== 'string') return null;
  return agnosticPath.match(/^\/settings\/([^/]+)/)?.[1] ?? null;
}
