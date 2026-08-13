import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import store from './store';
// Import Apollo Core web components using the loader (recommended for bundlers)
import { defineCustomElements } from '@xplortech/apollo-core/loader';
defineCustomElements();
import './scss/styles.scss';

import * as filters from '@/utils/filters.js';
import ApolloComponents from '@/utils/apollo-components-plugin';
import CopyTextPlugin from '@/utils/copy-text-plugin';
import { reloadOnceForChunkError } from '@/utils/chunkReload';
import { initSentry } from '@/utils/reporting-tools';

// Vite fires this when a lazy route chunk (JS or CSS) fails to load, typically
// because the hashed asset was removed by a newer deploy. Reload once to pull
// the freshly deployed index.html instead of leaving the user on a blank screen
// (which also blanks the embedded Growth Hub nav). Suppress Vite's default
// re-throw only when we actually reload, so the failure still surfaces (and is
// reported) for the rare case where no recovery happens.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnceForChunkError()) {
    event.preventDefault();
  }
});

const app = createApp(App);

// Router and store must be installed early for injection into components
app.use(router);
app.use(store);
initSentry(app);

app.config.globalProperties.$filters = filters;
// isCustomElement is configured in vite.config.js for the compiler (runtime-only build)
app.use(CopyTextPlugin);
app.use(ApolloComponents);

if (process.env.NODE_ENV === 'production') {
  app.config.globalProperties.$log = function $log() {};
} else {
  // eslint-disable-next-line no-console
  app.config.globalProperties.$log = console.log;
}

window.toCanonicalHost = function (host) {
  const iframe = document.createElement('iframe');
  document.body.appendChild(iframe);
  iframe.id = 'canonicaliframe';
  iframe.width = '1';
  iframe.height = '1';
  iframe.style.width = '1px';
  iframe.style.height = '1px';
  iframe.src =
    document.location.protocol +
    '//' +
    host +
    '/static/local-storage-sync.html';
};

window.addEventListener(
  'message',
  function (e) {
    if (e.data.replaceByCanonicalUrl) {
      // localStorage.clear();
      window.location.replace(window.$vm.toCanonicalUrl);
    }
    if (e.data.iframeLoaded) {
      const iframe = document.getElementById('canonicaliframe');
      iframe?.contentWindow.postMessage(
        { localStorage: JSON.stringify(localStorage) },
        '*'
      );
    }
  },
  false
);

window.sleep = function (ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

app.mixin({
  computed: {
    $isGrowthHubActive() {
      return store.getters.featureFlags.isGrowthHubActive || false;
    },
  },
});

app.mount('growth-hub');

// Expose store getters for message handler (e.g. toCanonicalUrl)
window.$vm = {
  get toCanonicalUrl() {
    return store.getters.toCanonicalUrl;
  },
};
