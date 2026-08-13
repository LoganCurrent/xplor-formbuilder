<template>
  <ApolloModal
    :isOpen="modelValue"
    size="medium"
    variant="default"
    data-test="sync-campaign-folder-modal"
    @modalClosed="closeModal"
  >
    <template #title>
      <h3 data-test="sync-campaign-folder-modal-title">
        Sync this automation group?
      </h3>
    </template>
    <template #body>
      <div data-test="sync-campaign-folder-modal-body">
        <p>This will:</p>
        <ul>
          <li>Create the group in child accounts that don’t already have it</li>
          <li>Link already-synced automations to that group when possible</li>
          <li>Match existing HQ-created groups by name</li>
        </ul>
        <p class="sync-note">Please note:</p>
        <ul>
          <li>Automations not already in a child account will not be synced</li>
          <li>Renamed groups may not match automatically</li>
          <li>
            Child-local folder assignments will be overwritten to match HQ
          </li>
        </ul>
      </div>
    </template>
    <template #secondary>
      <ApolloButton
        data-test="sync-campaign-folder-modal-cancel"
        variant="secondary"
        @click.stop="closeModal"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        data-test="sync-campaign-folder-modal-confirm"
        :loading="isLoading"
        @click="handleSync"
      >
        Sync
      </ApolloButton>
    </template>
  </ApolloModal>
</template>
<script setup>
import { ref, watch, getCurrentInstance } from 'vue';
import * as api from '@/api';
import ApolloModal from '../lib/ApolloModal.vue';
import ApolloButton from '../lib/ApolloButton.vue';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  folderId: {
    type: [Number, String],
    required: true,
  },
});

const emit = defineEmits(['update:modelValue', 'synced']);

const isLoading = ref(false);
const syncDismissed = ref(false);
const { proxy: app } = getCurrentInstance();

const dismissInFlightSyncIfNeeded = () => {
  if (isLoading.value) {
    syncDismissed.value = true;
  }
};

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) {
      dismissInFlightSyncIfNeeded();
    }
  }
);

const closeModal = () => {
  dismissInFlightSyncIfNeeded();
  emit('update:modelValue', false);
};

const handleSync = async () => {
  if (!props.folderId) {
    return;
  }

  syncDismissed.value = false;
  isLoading.value = true;
  try {
    const response = await api.syncCampaignFolder(props.folderId, {
      reconcile_assignments: true,
    });

    if (syncDismissed.value) {
      return;
    }

    app.$message({
      type: 'success',
      message: response.message || 'Folder sync initiated',
    });
    emit('synced');
    emit('update:modelValue', false);
  } catch (err) {
    if (syncDismissed.value) {
      return;
    }

    app.$message({
      type: 'error',
      message: err,
    });
  } finally {
    isLoading.value = false;
  }
};

defineExpose({ handleSync, isLoading, syncDismissed });
</script>
<style scoped>
[data-test='sync-campaign-folder-modal-body'] ul {
  list-style: disc outside;
  margin: 0.25rem 0 0;
  padding-left: 1.5rem;
}

[data-test='sync-campaign-folder-modal-body'] li {
  margin-bottom: 0.25rem;
}

.sync-note {
  margin-top: 0.75rem;
  margin-bottom: 0;
}
</style>
