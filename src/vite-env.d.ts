/// <reference types="vite/client" />

import type { Router, RouteLocationNormalizedLoaded } from 'vue-router';
import type { Store } from 'vuex';

declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<object, object, unknown>;
  export default component;
}

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $store: Store<unknown>;
    $router: Router;
    $route: RouteLocationNormalizedLoaded;
  }
}
