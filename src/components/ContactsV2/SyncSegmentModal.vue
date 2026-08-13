<template>
  <ApolloModal
    :isOpen="modelValue"
    size="medium"
    variant="default"
    @modalClosed="closeModal"
  >
    <template #title>
      <h3>Sync to All Child Accounts</h3>
    </template>
    <template #body>
      <p>
        {{ syncContent.subtitle }}
      </p>
      <ApolloChoicelist
        name="sync-segment-type"
        :choices="choices"
        v-model="selectedSyncType"
      />
    </template>
    <template #secondary>
      <ApolloButton
        data-testid="sync-segment-modal-cancel-button"
        variant="secondary"
        @click.stop="closeModal"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        data-testid="sync-segment-modal-create-button"
        @click="handleSync"
        :loading="isLoading"
        >Sync</ApolloButton
      >
    </template>
  </ApolloModal>
</template>
<script setup>
import { computed, ref, getCurrentInstance } from 'vue';
import * as api from '@/api';
import ApolloModal from '../lib/ApolloModal.vue';
import ApolloChoicelist from '../lib/ApolloChoicelist.vue';
import ApolloButton from '../lib/ApolloButton.vue';

const props = defineProps(['modelValue', 'syncType', 'segmentGroup']);
const emit = defineEmits(['input', 'update:modelValue', 'synced']);

const selectedSyncType = ref('sync_new_only');
const isLoading = ref(false);
const { proxy: app } = getCurrentInstance();

const choices = computed(() => {
  return [
    {
      label: syncContent.value.updateExisting,
      value: 'update_existing',
      description: 'This will override any edits made by child accounts.',
    },
    {
      label: syncContent.value.syncNewOnly.label,
      value: 'sync_new_only',
      description: syncContent.value.syncNewOnly.description,
    },
  ];
});

const syncContent = computed(() => {
  const contentMap = {
    segment_group: {
      subtitle:
        'You are about to sync this segment group to child accounts where this segment group may already exist.',
      itemText: 'segment group',
      updateExisting: 'Update existing segment group in each child account',
      syncNewOnly: {
        label:
          'Only sync segment group into child accounts where the segment group does not currently exist',
        description:
          'Child accounts who had this segment group previously synced will not be updated',
      },
    },
    segment_group_with_segments: {
      subtitle:
        'You are about to sync this segment group and its segment(s) to child accounts where they may already exist.',
      itemText: 'segment group and segment(s)',
      updateExisting:
        'Update existing segment group and segment(s) in each child account',
      syncNewOnly: {
        label:
          'Only sync segment group and segment(s) into child accounts where they do not currently exist',
        description:
          'Child accounts who had the segment group and segment(s) previously synced will not be updated',
      },
    },
  };

  return contentMap[props.syncType] || contentMap.segment_group;
});

const closeModal = () => {
  emit('input', false);
  emit('update:modelValue', false);
};

const handleSync = async () => {
  if (!selectedSyncType.value) {
    return;
  }

  isLoading.value = true;
  try {
    const syncScope =
      props.syncType === 'segment_group' ? 'group_only' : 'group_with_segments';
    const response = await api.syncSegmentGroup(
      props.segmentGroup.id,
      selectedSyncType.value,
      syncScope
    );

    app.$message({
      type: 'success',
      message: response.message || 'Sync completed successfully',
    });
    emit('synced', true);
    closeModal();
  } catch (err) {
    app.$message({
      type: 'error',
      caption: 'An error occurred during sync',
      message: err,
    });
  } finally {
    isLoading.value = false;
  }
};
</script>
<style scoped>
:deep(.xpl-checkbox-radio-container) {
  margin-bottom: 0.5rem;
}
</style>
