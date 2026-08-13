import type { RouteMap } from './types';

export function resolveNamedRoute(
  routes: RouteMap,
  key: string,
  url: string,
  config?: unknown,
  body?: unknown
) {
  if (!Object.prototype.hasOwnProperty.call(routes, key)) {
    return undefined;
  }

  const handler = routes[key];
  return typeof handler === 'function' ? handler(url, config, body) : handler;
}
