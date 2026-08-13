import type { ResolveNamedRoute, RouteMap } from '../types';

export function resolveContactRoutes(
  url: string,
  routes: RouteMap,
  config: unknown,
  body: unknown,
  resolveNamedRoute: ResolveNamedRoute
): unknown | undefined {
  if (url === 'contacts/lists/') {
    return resolveNamedRoute(routes, 'contacts/lists/', url, config, body);
  }

  if (url === '/campaign-contact-settings/destroy-multiple') {
    return resolveNamedRoute(
      routes,
      '/campaign-contact-settings/destroy-multiple',
      url,
      config,
      body
    );
  }

  return undefined;
}
