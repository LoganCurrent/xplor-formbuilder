<template>
  <div
    v-if="loadingStore.state.count > 0"
    class="apollo-fullscreen-loading"
    aria-busy="true"
  >
    <div class="apollo-fullscreen-loading__inner">
      <BBLoader width="3rem" height="3rem" />
      <p class="apollo-fullscreen-loading__text">{{ loadingText }}</p>
    </div>
  </div>
</template>

<script>
import { loadingStore } from '@/utils/apollo-loading-plugin.js';

export default {
  name: 'ApolloFullscreenLoading',
  data() {
    return {
      loadingStore,
    };
  },
  computed: {
    loadingText() {
      return this.loadingStore.state.count > 0
        ? this.loadingStore.state.text
        : '';
    },
  },
};
</script>

<style scoped>
.apollo-fullscreen-loading {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: rgba(255, 255, 255, 0.6);
}

.apollo-fullscreen-loading__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.apollo-fullscreen-loading__text {
  margin: 0;
  font-size: 0.875rem;
  color: #4b5563;
}
</style>
