<template>
  <div class="polling-progress">
    <div class="progress-info">
      <div class="progress-stats">
        <span data-test-progress-stats>
          <strong> {{ status.success.length }} </strong>
          of <strong> {{ status.total.length }} </strong> {{ itemLabel }}
          {{ operationLabel }}
        </span>
        <template v-if="status.failed.length">
          <span> | </span>
          <span>
            <strong>
              {{ status.failed.length }}
            </strong>
            Failed
          </span>
        </template>
        <BBLoader v-if="!status.completed_at" height="15" width="15" />
      </div>
      <div class="progress-message">
        <span v-if="status.completed_at"> Operation complete </span>
        <span v-else> {{ inProgressMessage }} </span>
      </div>
      <button
        v-if="enableClose"
        class="close-button"
        @click="handleClose"
        data-test-close-button
        type="button"
      >
        <ApolloIcon icon="xmark" :size="20" />
      </button>
    </div>
    <div class="progress-container">
      <div class="progress-bar" :style="{ width: progress + '%' }"></div>
    </div>
  </div>
</template>
<script setup>
import { ref, watchEffect } from 'vue';

const props = defineProps([
  'status',
  'itemLabel',
  'operationLabel',
  'inProgressMessage',
  'enableClose',
]);

const emit = defineEmits(['close']);

const progress = ref(10);

const handleClose = () => {
  emit('close');
};

watchEffect(() => {
  if (props.status.total.length === 0) {
    progress.value = 0;
    return;
  }
  progress.value =
    ((props.status.success.length + props.status.failed.length) * 100) /
    props.status.total.length;
});
</script>

<style scoped>
.polling-progress {
  padding: 0.688rem 1rem 0 0.668rem;
  width: 100%;
  border-radius: 0.625rem;
  margin: 1rem 0;
}

.progress-container {
  height: 2px;
  width: 100%;
  background-color: var(--xpl-color-gray-400);
  position: relative;
}

.progress-bar {
  height: 100%;
  background-color: var(--xpl-color-purple-700);
  position: absolute;
  left: 0;
  top: 0;
  transition: width 0.5s ease-in-out;
}

.progress-info {
  display: flex;
  align-items: center;
  font-size: 0.875rem;
  margin-right: 1rem;
  gap: 0.5rem;
  color: var(--xpl-color-gray-700);
}

.progress-stats {
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.progress-stats strong {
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

.close-button {
  margin-left: 0.5rem;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--xpl-color-gray-600);
  transition: color 0.2s;
}

.close-button:hover {
  color: var(--xpl-color-gray-900);
}
</style>
