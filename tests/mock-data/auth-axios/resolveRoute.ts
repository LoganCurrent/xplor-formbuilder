import { resolveNamedRoute } from './resolveNamedRoute';
import { resolveAccountRoutes } from './routes/accounts.routes';
import { resolveCampaignRoutes } from './routes/campaigns.routes';
import { resolveContactRoutes } from './routes/contacts.routes';
import { resolveMiscRoutes } from './routes/misc.routes';
import type { RouteMap } from './types';

function firstMatchedRouteResult(
  ...results: Array<unknown | undefined>
): unknown | undefined {
  for (const result of results) {
    if (result !== undefined) {
      return result;
    }
  }

  return undefined;
}

export function resolveRoute(
  routes: RouteMap,
  url: string,
  config?: unknown,
  body?: unknown
) {
  if (Object.prototype.hasOwnProperty.call(routes, url)) {
    const handler = routes[url];
    return typeof handler === 'function' ? handler(url, config, body) : handler;
  }

  const resolverArgs = [url, routes, config, body, resolveNamedRoute] as const;

  return firstMatchedRouteResult(
    resolveCampaignRoutes(...resolverArgs),
    resolveContactRoutes(...resolverArgs),
    resolveAccountRoutes(...resolverArgs),
    resolveMiscRoutes(...resolverArgs)
  );
}
