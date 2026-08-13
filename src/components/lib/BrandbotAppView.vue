<template>
  <div class="brandbot-app-view">
    <div class="flex-container">
      <aside
        class="sidebar-content"
        v-if="slots.sidebar"
        :style="{ width: props.sidebarWidth }"
      >
        <slot name="sidebar"></slot>
      </aside>
      <main class="main-content">
        <slot></slot>
      </main>
    </div>
  </div>
</template>

<script setup>
import { useSlots } from 'vue';
const props = defineProps(['isRootParent', 'sidebarWidth']);
const slots = useSlots();
</script>

<style scoped>
/* this is to compensate the growth hub header height */
.brandbot-app-view {
  height: calc(100vh - 7rem);
  position: relative;
  overflow: hidden;
  padding-top: 0.3rem;
}

/* make available the rest of the container to the brandbot application */
.flex-container {
  display: flex;
  height: 100%;
}

.sidebar-content {
  width: 20rem;
  overflow-y: auto;
  height: 100%;
}

.main-content {
  flex: 1;
  overflow-y: auto;
  height: 100%;
}
</style>
