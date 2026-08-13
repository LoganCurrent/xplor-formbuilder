import {
  init,
  captureConsoleIntegration,
  browserTracingIntegration,
} from '@sentry/vue';
import router from '@/router';
import { App } from 'vue';

export function initSentry(app: App) {
  if (!process.env.VUE_APP_SENTRY_DSN) return;
  init({
    app,
    dsn: process.env.VUE_APP_SENTRY_DSN,
    tracesSampler: (samplingContext) => {
      const { name } = samplingContext;
      if (typeof name === 'string' && name.startsWith('/contacts')) return 1;
      return 0.01;
    },
    integrations: [
      browserTracingIntegration({
        router,
        routeLabel: 'path',
        shouldCreateSpanForRequest: (url) => {
          return !/\.(js|vue|css|woff2?|ttf|png|jpg|svg|ico)(\?.*)?$/.test(url);
        },
      }),
      captureConsoleIntegration({
        levels: ['error'],
      }),
    ],
  });
}
