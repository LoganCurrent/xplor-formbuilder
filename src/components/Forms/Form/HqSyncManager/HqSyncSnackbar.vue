<template>
  <div class="xpll-snackbar dark">
    <XplCheckbox
      data-test-bulk-checkbox
      :model-value="selectedRows.length > 0"
      @change="$emit('unselectAll')"
    />
    <span class="selected-count-text">
      <span style="font-weight: 600">
        {{ selectedRows.length }}
      </span>

      selected</span
    >
    <div class="separator"></div>
    <div class="controls">
      <ApolloSelect
        :choices="statusOptions"
        placeholder="Change Status"
        @change="(status) => $emit('updateAll', { status })"
        style="min-width: 190px"
      />
      <ApolloSelect
        data-test-bulk-access-control
        :choices="accessOptions"
        placeholder="Manage Access"
        @change="(access) => $emit('updateAll', { access })"
        style="min-width: 190px"
      />
      <button
        data-test-bulk-sync
        class="xpl-button xpl-button--secondary sync-all-button"
        @click="$emit('syncAll')"
      >
        Sync current version
      </button>
    </div>
    <button
      data-test-bulk-unselect
      @click="$emit('unselectAll')"
      class="close-button text-button"
    >
      <ApolloIcon icon="xmark" :size="20" />
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import XplCheckbox from '@/components/lib/XplCheckbox.vue';

const props = defineProps([
  'selectedAccounts',
  'disablePublishOption',
  'disabledUnpublish',
  'disableAccessOption',
]);
defineEmits(['unselectAll', 'syncAll', 'updateAll']);

const selectedRows = computed(() => Object.values(props.selectedAccounts));
const statusOptions = computed(() => [
  {
    label: 'Publish',
    value: true,
    disabled: props.disablePublishOption ? props.disablePublishOption : false,
  },
  {
    label: 'Unpublish',
    value: false,
    disabled: props.disabledUnpublish ? props.disabledUnpublish : false,
  },
]);

const accessOptions = computed(() => [
  {
    label: 'Can Edit',
    value: 'STANDARD',
    disabled: props.disableAccessOption ? props.disableAccessOption : false,
  },
  {
    label: 'View Only',
    value: 'READ_ONLY',
    disabled: props.disableAccessOption ? props.disableAccessOption : false,
  },
]);
</script>

<style scoped>
.xpll-snackbar {
  display: flex;
  padding: 0.688rem 1rem;
  background-color: var(--xpl-color-gray-700);
  width: 100%;
  height: 3.438rem;
  border-radius: 0.625rem;
  color: var(--xpl-color-gray-0);
  display: flex;
  align-items: center;
  gap: 2rem;
  margin-bottom: 1rem;
}

.xpll-snackbar .controls {
  display: flex;
  gap: 0.75rem;
}

.separator {
  height: 1.5rem;
  width: 1px;
  background-color: white;
}

.selected-count-text {
  text-wrap-mode: nowrap;
  font-weight: 500;
}

.close-button {
  cursor: pointer;
  margin-left: auto;
  font-weight: 600;
}
.text-button {
  border: none;
  background: inherit;
  color: inherit;
  padding: 0;
  line-height: 1;
  font-size: 1rem;
}

.dark .xpl-button.sync-all-button {
  color: var(--xpl-color-gray-400);
  background-color: var(--xpl-color-gray-1000);
  border-color: var(--xpl-color-gray-600);
}
</style>
