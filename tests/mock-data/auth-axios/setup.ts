import authAxios from '@/api/AuthAxios';
import { createAuthAxiosResponse } from './createAuthAxiosResponse';
import { EMPTY_INTEGRATIONS_GET_RESPONSES } from './default-get-responses';
import { resolveRoute } from './resolveRoute';
import type { RouteMap } from './types';

export function setupIntegrationsAuthAxiosGet(
  routes: RouteMap,
  { mergeDefaults = false }: { mergeDefaults?: boolean } = {}
) {
  const mergedRoutes = mergeDefaults
    ? { ...EMPTY_INTEGRATIONS_GET_RESPONSES, ...routes }
    : routes;

  jest
    .mocked(authAxios.get)
    .mockImplementation((url: string, config?: unknown) => {
      const data = resolveRoute(mergedRoutes, url, config);
      if (data !== undefined) {
        return Promise.resolve(createAuthAxiosResponse(data));
      }

      return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
    });
}

export function setupIntegrationsAuthAxiosPost(routes: RouteMap) {
  jest
    .mocked(authAxios.post)
    .mockImplementation((url: string, body?: unknown) => {
      const data = resolveRoute(routes, url, undefined, body);
      if (data !== undefined) {
        return Promise.resolve(createAuthAxiosResponse(data));
      }

      return Promise.reject(new Error(`Unexpected authAxios.post: ${url}`));
    });
}

export function setupIntegrationsAuthAxiosPut(routes: RouteMap) {
  jest
    .mocked(authAxios.put)
    .mockImplementation((url: string, body?: unknown) => {
      const data = resolveRoute(routes, url, undefined, body);
      if (data !== undefined) {
        return Promise.resolve(createAuthAxiosResponse(data));
      }

      return Promise.reject(new Error(`Unexpected authAxios.put: ${url}`));
    });
}

export function setupIntegrationsAuthAxiosDelete(routes: RouteMap) {
  jest
    .mocked(authAxios.delete)
    .mockImplementation((url: string, config?: unknown) => {
      const data = resolveRoute(routes, url, config);
      if (data !== undefined) {
        return Promise.resolve(createAuthAxiosResponse(data));
      }

      return Promise.reject(new Error(`Unexpected authAxios.delete: ${url}`));
    });
}

export function setupIntegrationsAuthAxiosPatch(routes: RouteMap) {
  jest
    .mocked(authAxios.patch)
    .mockImplementation((url: string, body?: unknown) => {
      const data = resolveRoute(routes, url, undefined, body);
      if (data !== undefined) {
        return Promise.resolve(createAuthAxiosResponse(data));
      }

      return Promise.reject(new Error(`Unexpected authAxios.patch: ${url}`));
    });
}

export function resetIntegrationsAuthAxiosMocks() {
  jest.mocked(authAxios.get).mockReset();
  jest.mocked(authAxios.post).mockReset();
  jest.mocked(authAxios.put).mockReset();
  jest.mocked(authAxios.delete).mockReset();
  jest.mocked(authAxios.patch).mockReset();
}
