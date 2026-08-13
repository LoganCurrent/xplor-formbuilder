<template>
  <div class="hqsync-progress">
    <div class="sync-info">
      <div class="sync-stats">
        <span>
          <strong> {{ syncStatus.success.length }} </strong>
          of <strong> {{ syncStatus.total.length }} </strong> Accounts synced
        </span>
        <template v-if="syncStatus.failed.length">
          <span> | </span>
          <span>
            <strong>
              {{ syncStatus.failed.length }}
            </strong>
            Failed
          </span>
        </template>
        <BBLoader v-if="!syncStatus.completed_at" height="15" width="15" />
      </div>
      <div class="progress-message">
        <span v-if="syncStatus.completed_at"> Operation complete </span>
        <span v-else> Sync / update currently in progress</span>
      </div>
    </div>
    <div class="sync-progress-container">
      <div class="sync-progress-bar" :style="{ width: progress + '%' }"></div>
    </div>
  </div>
</template>
<script setup>
import { ref, watchEffect } from 'vue';
const props = defineProps(['syncStatus']);
const progress = ref(10);

watchEffect(() => {
  progress.value =
    ((props.syncStatus.success.length + props.syncStatus.failed.length) * 100) /
    props.syncStatus.total.length;
});
</script>

<style scoped>
.hqsync-progress {
  padding: 0.688rem 1rem 0 0.668rem;
  width: 100%;
  border-radius: 0.625rem;
  margin: 1rem 0;
}

.sync-progress-container {
  height: 2px;
  width: 100%;
  background-color: var(--xpl-color-gray-400);
  position: relative;
}

.sync-progress-bar {
  height: 100%;
  background-color: var(--xpl-color-purple-700);
  position: absolute;
  left: 0;
  top: 0;
  transition: width 0.5s ease-in-out;
}

.sync-info {
  display: flex;
  align-items: center;
  font-size: 0.875rem;
  margin-right: 1rem;
  gap: 0.5rem;
  color: var(--xpl-color-gray-700);
}

.sync-stats {
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.sync-stats strong {
  font-weight: 600;
  color: var(--xpl-color-purple-500);
}

.progress-message {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 10px;
  color: var(--xpl-color-gray-600);
}
</style>
