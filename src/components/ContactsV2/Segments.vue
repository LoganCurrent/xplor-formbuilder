<!--
  Laying out this component in advance such that:
  There could either be a segment list here (contacts/lists)
  or a segment (contacts/lists/:uuid) in the future, while sharing a common sidebar component.
  This way, it becomes a nested route but that won't be possible as of today,
  because of backwards compatibility concerns.
-->
<template>
  <div :style="{ paddingTop: !$isGrowthHubActive ? '3.5rem' : '0' }">
    <BrandbotAppView>
      <template #sidebar v-if="shouldShowSidebar">
        <div style="height: 100%; background-color: white; font-size: 2rem">
          <Sidebar />
        </div>
      </template>
      <template #default>
        <div class="segments-main">
          <component :is="componentMap[route.name]" />
        </div>
      </template>
    </BrandbotAppView>
  </div>
</template>

<script setup>
import BrandbotAppView from '../lib/BrandbotAppView.vue';
import store from '@/store';
import Sidebar from './Sidebar.vue';
import AsyncLoadingFallback from '@/components/Global/AsyncLoadingFallback.vue';
import { useRoute } from '@/utils/vue3-upgrade';
import { computed, defineAsyncComponent } from 'vue';
const route = useRoute();

const createAsyncComponent = (loader) =>
  defineAsyncComponent({
    loader,
    loadingComponent: AsyncLoadingFallback,
  });

const componentMap = {
  segment: createAsyncComponent(() => import('./Segment.vue')),
  contacts: createAsyncComponent(
    () => import('./AllContacts/AllContactsManager.vue')
  ),
  AddContacts: createAsyncComponent(
    () => import('./AllContacts/AddContacts.vue')
  ),
  UnsubscribeContacts: createAsyncComponent(
    () => import('./AllContacts/UnsubscribeContacts.vue')
  ),
};

// BTQ2-10: when useBridgeHub is on, All Contacts child pages render without the
// segments sidebar. Contact detail (/contacts/:uuid) and Bridge segments nav are
// out of scope for this ticket.
const BRIDGE_STANDALONE_CONTACT_ROUTE_NAMES = new Set([
  'contacts',
  'AddContacts',
  'UnsubscribeContacts',
]);

const isBridgeStandaloneContactRoute = computed(() =>
  BRIDGE_STANDALONE_CONTACT_ROUTE_NAMES.has(route.name)
);

// useBridgeHub legacy layout start: delete once Bridge is the only supported layout.
// After rollout, hide the sidebar on standalone contact routes without a flag check.
const isBridgeStandaloneLayout = computed(
  () =>
    store.getters.featureFlags.useBridgeHub &&
    isBridgeStandaloneContactRoute.value
);

const shouldShowSidebar = computed(() => {
  if (isBridgeStandaloneLayout.value) {
    return false;
  }
  // useBridgeHub legacy layout end
  if (store.getters.isHQ) {
    if (['segment'].includes(route.name)) return false;
  }
  // Show sidebar for all routes except segment (for HQ)
  return true;
});
</script>
