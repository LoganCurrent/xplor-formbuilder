import type { ResolveNamedRoute, RouteMap } from '../types';

export function resolveMiscRoutes(
  url: string,
  routes: RouteMap,
  config: unknown,
  body: unknown,
  resolveNamedRoute: ResolveNamedRoute
): unknown | undefined {
  if (url === 'access-group') {
    return resolveNamedRoute(routes, 'access-group', url, config, body);
  }

  return undefined;
}
