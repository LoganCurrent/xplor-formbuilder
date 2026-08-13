export type RouteHandler = (url: string, config?: unknown, body?: unknown) => unknown;

export type RouteMap = Record<string, unknown | RouteHandler>;

export type ResolveNamedRoute = (
  routes: RouteMap,
  key: string,
  url: string,
  config?: unknown,
  body?: unknown
) => unknown | undefined;
