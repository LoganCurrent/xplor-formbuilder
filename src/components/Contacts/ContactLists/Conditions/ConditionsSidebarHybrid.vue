<template>
  <div class="wrapper">
    <ConditionsSidebarUIA
      v-if="
        $store.getters.isUIAVendor ||
        $store.getters.featureFlags.multivendorsupport
      "
      :contact_list_ref="contact_list"
      :enrollment="enrollment"
      :goalList="goalList"
      :campaignItem="campaignItem"
    />
    <ConditionsSidebar
      v-else
      :contactListProp="contact_list"
      :enrollment="enrollment"
      :goalList="goalList"
      :campaignItem="campaignItem"
    />
  </div>
</template>
<script>
import ConditionsSidebar from './ConditionsSidebar.vue';
import ConditionsSidebarUIA from './UIA/ConditionsSidebar.vue';

export default {
  name: 'ConditionsSidebarHybrid',
  components: { ConditionsSidebar, ConditionsSidebarUIA },
  props: ['contact_list', 'enrollment', 'goalList', 'campaignItem'],
};
</script>

<style scoped>
.wrapper {
  background-color: rgba(48, 45, 59, 0.5);
  width: 100%;
  position: fixed;
  left: 0;
  top: 0;
  z-index: 1100;
  height: 100vh;
}
</style>
