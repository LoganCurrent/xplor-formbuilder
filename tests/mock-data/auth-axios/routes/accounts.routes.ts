import type { ResolveNamedRoute, RouteMap } from '../types';

export function resolveAccountRoutes(
  url: string,
  routes: RouteMap,
  config: unknown,
  body: unknown,
  resolveNamedRoute: ResolveNamedRoute
): unknown | undefined {
  if (
    url.startsWith('accounts/assets/contact/') &&
    !url.includes('/document/')
  ) {
    return resolveNamedRoute(
      routes,
      'accounts/assets/contact/*',
      url,
      config,
      body
    );
  }

  if (/^accounts\/marianatek\/products\/[^/]+\/tax-rate$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'accounts/marianatek/products/*/tax-rate',
      url,
      config,
      body
    );
  }

  if (/^accounts\/assets\/contact\/[^/]+\/document\/[^/]+$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'accounts/assets/contact/*/document/*',
      url,
      config,
      body
    );
  }

  if (/^account-user\/[^/]+$/.test(url) && !url.includes('user-group')) {
    return resolveNamedRoute(routes, 'account-user/*', url, config, body);
  }

  if (/^accounts\/account-email-metadata\/[^/]+$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'accounts/account-email-metadata/*',
      url,
      config,
      body
    );
  }

  if (/^accounts\/assets\/[^/?]+$/.test(url)) {
    return resolveNamedRoute(routes, 'accounts/assets/*', url, config, body);
  }

  if (/^accounts\/billing\/invoice\/[^/]+$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'accounts/billing/invoice/*',
      url,
      config,
      body
    );
  }

  if (/^account-user\/user-group\/sync\/[^/]+$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'account-user/user-group/sync/*',
      url,
      config,
      body
    );
  }

  if (/^account-user\/user-group\/archive\/[^/]+$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'account-user/user-group/archive/*',
      url,
      config,
      body
    );
  }

  if (/^account-user\/user-group\/[^/]+$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'account-user/user-group/*',
      url,
      config,
      body
    );
  }

  if (/^accounts\/[^/]+\/add-on-configuration$/.test(url)) {
    return resolveNamedRoute(
      routes,
      'accounts/*/add-on-configuration',
      url,
      config,
      body
    );
  }

  if (
    /^accounts\/[^/]+$/.test(url) &&
    url !== 'accounts/team' &&
    !url.includes('?')
  ) {
    return resolveNamedRoute(routes, 'accounts/*', url, config, body);
  }

  if (url.startsWith('accounts/assets?')) {
    return resolveNamedRoute(routes, 'accounts/assets', url, config, body);
  }

  if (url.startsWith('v2/accounts/contacts?')) {
    return resolveNamedRoute(routes, 'v2/accounts/contacts', url, config, body);
  }

  if (url === 'v2/accounts/contacts/count') {
    return resolveNamedRoute(
      routes,
      'v2/accounts/contacts/count',
      url,
      config,
      body
    );
  }

  return undefined;
}
