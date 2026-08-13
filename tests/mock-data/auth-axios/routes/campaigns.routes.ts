import type { ResolveNamedRoute, RouteMap } from '../types';

export function resolveCampaignRoutes(
  url: string,
  routes: RouteMap,
  config: unknown,
  body: unknown,
  resolveNamedRoute: ResolveNamedRoute
): unknown | undefined {
  if (/^campaigns\/[^/]+\/aggregate-metrics\/subaccounts$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/aggregate-metrics/subaccounts',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/daily-automation-conversions') {
    return resolveNamedRoute(
      routes,
      'campaigns/daily-automation-conversions',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/active-count') {
    return resolveNamedRoute(
      routes,
      'campaigns/active-count',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/items/sent-items-count') {
    return resolveNamedRoute(
      routes,
      'campaigns/items/sent-items-count',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+\/items\/$/.test(url)) {
    return resolveNamedRoute(routes, 'campaigns/*/items/', url, config, body);
  }

  if (/^campaigns\/items\/[^/]+$/.test(url)) {
    return resolveNamedRoute(routes, 'campaigns/items/*', url, config, body);
  }

  if (url === 'campaigns/items') {
    return resolveNamedRoute(routes, 'campaigns/items', url, config, body);
  }

  if (url === 'campaign-folders') {
    return resolveNamedRoute(routes, 'campaign-folders', url, config, body);
  }

  if (url === 'campaigns/debug') {
    return resolveNamedRoute(routes, 'campaigns/debug', url, config, body);
  }

  if (url === 'campaigns/debug/clear-buffer') {
    return resolveNamedRoute(
      routes,
      'campaigns/debug/clear-buffer',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/debug\/run-/.test(url)) {
    return resolveNamedRoute(routes, url, url, config, body);
  }

  if (url === 'campaigns/replicate') {
    return resolveNamedRoute(routes, 'campaigns/replicate', url, config, body);
  }

  if (url === 'campaigns/unarchive') {
    return resolveNamedRoute(routes, 'campaigns/unarchive', url, config, body);
  }

  if (url === 'campaigns/put-back') {
    return resolveNamedRoute(routes, 'campaigns/put-back', url, config, body);
  }

  if (url === 'campaigns/upload-contacts') {
    return resolveNamedRoute(
      routes,
      'campaigns/upload-contacts',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/mass-add') {
    return resolveNamedRoute(routes, 'campaigns/mass-add', url, config, body);
  }

  if (url === 'campaigns/small') {
    return resolveNamedRoute(routes, 'campaigns/small', url, config, body);
  }

  if (url === 'campaigns/templates') {
    return resolveNamedRoute(routes, 'campaigns/templates', url, config, body);
  }

  if (/^campaigns\/templates\/[^/]+$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/templates/*',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/order') {
    return resolveNamedRoute(routes, 'campaigns/order', url, config, body);
  }

  if (url === 'campaign-folders/link') {
    return resolveNamedRoute(
      routes,
      'campaign-folders/link',
      url,
      config,
      body
    );
  }

  if (url === 'campaign-folders/unlink') {
    return resolveNamedRoute(
      routes,
      'campaign-folders/unlink',
      url,
      config,
      body
    );
  }

  if (/^campaign-folders\/[^/]+\/order$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaign-folders/*/order',
      url,
      config,
      body
    );
  }

  if (/^campaign-folders\/[^/]+\/sync$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaign-folders/*/sync',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+\/copy$/.test(url)) {
    return resolveNamedRoute(routes, 'campaigns/*/copy', url, config, body);
  }

  if (/^campaigns\/[^/]+\/refresh-entry-rule-product-names$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/refresh-entry-rule-product-names',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/items\/[^/]+\/copy$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/items/*/copy',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/items\/[^/]+\/contacts-created-task$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/items/*/contacts-created-task',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/items\/[^/]+\/contacts-created-sms$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/items/*/contacts-created-sms',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/items\/[^/]+\/contacts-sent-sms$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/items/*/contacts-sent-sms',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/items\/[^/]+\/contacts-scheduled-email$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/items/*/contacts-scheduled-email',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+\/delete-contacts$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/delete-contacts',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/pause-all') {
    return resolveNamedRoute(routes, 'campaigns/pause-all', url, config, body);
  }

  if (url === 'campaigns/account-replicate') {
    return resolveNamedRoute(
      routes,
      'campaigns/account-replicate',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/franchise/push') {
    return resolveNamedRoute(
      routes,
      'campaigns/franchise/push',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/franchise/sync-changes') {
    return resolveNamedRoute(
      routes,
      'campaigns/franchise/sync-changes',
      url,
      config,
      body
    );
  }

  if (url === 'v2/campaigns/child-accounts-conversions') {
    return resolveNamedRoute(
      routes,
      'v2/campaigns/child-accounts-conversions',
      url,
      config,
      body
    );
  }

  if (url === 'v2/campaigns/synced-automations') {
    return resolveNamedRoute(
      routes,
      'v2/campaigns/synced-automations',
      url,
      config,
      body
    );
  }

  if (/^v2\/campaigns\/[^/]+\/franchisee-in-progress$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'v2/campaigns/*/franchisee-in-progress',
      url,
      config,
      body
    );
  }

  if (/^v2\/campaigns\/[^/]+\/content-items$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'v2/campaigns/*/content-items',
      url,
      config,
      body
    );
  }

  if (/^v2\/campaigns\/[^/]+\/sync-child$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'v2/campaigns/*/sync-child',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/manual-enroll') {
    return resolveNamedRoute(
      routes,
      'campaigns/manual-enroll',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns/export') {
    return resolveNamedRoute(routes, 'campaigns/export', url, config, body);
  }

  if (/^campaigns\/[^/]+\/aggregate-metrics$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/aggregate-metrics',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+\/skipped-contacts$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/skipped-contacts',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+\/goal-contacts$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/goal-contacts',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+\/enrolled-contacts$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/enrolled-contacts',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+\/history-contacts$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/history-contacts',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+\/contacts-in-dnd-mode$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/contacts-in-dnd-mode',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+\/removed-contacts$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'campaigns/*/removed-contacts',
      url,
      config,
      body
    );
  }

  if (/^campaigns\/[^/]+$/.test(url)) {
    return resolveNamedRoute(routes, 'campaigns/*', url, config, body);
  }

  if (
    /^campaign-folders\/[^/]+$/.test(url) &&
    !url.includes('/order') &&
    !url.includes('/sync')
  ) {
    return resolveNamedRoute(routes, 'campaign-folders/*', url, config, body);
  }

  if (/^v2\/campaigns\/[^/]+\/subaccounts$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'v2/campaigns/*/subaccounts',
      url,
      config,
      body
    );
  }

  if (url === 'campaigns' || url.startsWith('campaigns?')) {
    return resolveNamedRoute(routes, 'campaigns', url, config, body);
  }

  if (url === '/campaigns/templates') {
    return resolveNamedRoute(routes, '/campaigns/templates', url, config, body);
  }

  if (url === '/campaigns/create-all-template') {
    return resolveNamedRoute(
      routes,
      '/campaigns/create-all-template',
      url,
      config,
      body
    );
  }

  return undefined;
}
