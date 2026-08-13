<template>
  <ApolloModal
    :isOpen="isOpen"
    size="medium"
    variant="default"
    @modalClosed="closeModal"
    data-test-id="sync-segment-modal"
  >
    <template #title>
      <h3>Sync to all Child Accounts</h3>
    </template>
    <template #body>
      <p>
        You are about to sync this segment to child accounts where this segment
        may already exist.
      </p>
      <ApolloChoicelist
        name="sync-segment-type"
        :choices="choices"
        v-model="selectedSyncType"
      />
    </template>
    <template #secondary>
      <ApolloButton
        variant="secondary"
        @click="closeModal"
        :disabled="isLoading"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        variant="primary"
        @click="save"
        :disabled="!selectedSyncType"
        :loading="isLoading"
      >
        Sync
      </ApolloButton>
    </template>
  </ApolloModal>
</template>
<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import EventBus from '@/event-bus';
import ApolloModal from '../../lib/ApolloModal.vue';
import ApolloChoicelist from '../../lib/ApolloChoicelist.vue';
import ApolloButton from '../../lib/ApolloButton.vue';

const props = defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  isRadioBtnDisabled: {
    type: Boolean,
    default: false,
  },
});

const selectedSyncType = ref(props.isRadioBtnDisabled ? '' : 'sync_new_only');
const isLoading = ref(false);

const choices = [
  {
    label: 'Update existing segment in each child account',
    value: 'update_existing',
    description: 'This will override any edits made by child accounts.',
  },
  {
    label:
      'Only sync segment into child accounts where segment does not currently exist',
    value: 'sync_new_only',
    description:
      'Child accounts who had this segment previously synced will not be updated',
  },
];

const closeModal = () => {
  EventBus.$emit('sync_segment.close');
};

const save = () => {
  if (!selectedSyncType.value) return;

  isLoading.value = true;
  EventBus.$emit('sync_segment.save', selectedSyncType.value);
};

const handleSegmentSynced = () => {
  isLoading.value = false;
  closeModal();
};

const handleSyncFailed = () => {
  isLoading.value = false;
  closeModal();
};

onMounted(() => {
  EventBus.$on('sync_segment.segment_synced', handleSegmentSynced);
  EventBus.$on('sync_segment.sync_failed', handleSyncFailed);
});

onUnmounted(() => {
  EventBus.$off('sync_segment.segment_synced', handleSegmentSynced);
  EventBus.$off('sync_segment.sync_failed', handleSyncFailed);
});
</script>
<style scoped>
:deep(.xpl-checkbox-radio-container) {
  margin-bottom: 0.5rem;
}
</style>
