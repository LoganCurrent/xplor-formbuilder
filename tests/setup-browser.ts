import { defineCustomElements } from '@xplortech/apollo-core/loader';
import { config } from '@vue/test-utils';
import { afterAll, afterEach, beforeAll } from 'vitest';
import ApolloComponents from '@/utils/apollo-components-plugin';
import { worker } from './msw/server';

declare global {
  // eslint-disable-next-line no-var
  var __APOLLO_DEFINED__: boolean | undefined;
}

// customElements.define throws on duplicate registration, and Vitest can reuse
// a browser context across spec files, so registration has to be idempotent.
if (!globalThis.__APOLLO_DEFINED__) {
  defineCustomElements();
  globalThis.__APOLLO_DEFINED__ = true;
}

if (!config.global.plugins.includes(ApolloComponents)) {
  config.global.plugins = [...config.global.plugins, ApolloComponents];
}

// 'error' rather than 'warn': an unmocked call in a ported spec should fail the
// spec instead of silently reaching the network. Add a scoped handler with
// worker.use(...) when a spec fires background calls it does not assert on.
beforeAll(async () => {
  await worker.start({ onUnhandledRequest: 'error' });
});

// Drops per-spec worker.use(...) overrides so handlers.ts is the baseline again.
afterEach(() => {
  worker.resetHandlers();
});

afterAll(() => {
  worker.stop();
});
