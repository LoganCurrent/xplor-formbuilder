<template>
  <div data-testid="segment-overview" class="view-segment-container">
    <SegmentStats :segment="segment" @refreshSegment="refreshSegment" />

    <SegmentConditionsSummary
      :segment="segment"
      @refreshSegment="refreshSegment"
    />

    <ContactsInSegment
      :segment="segment"
      :onRefreshSegment="refreshSegment"
      :syncProgressData="syncProgressData"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { provideSegmentOverviewLoading } from '@/utils/useSegmentOverviewLoading';
import SegmentStats from './SegmentStats.vue';
import SegmentConditionsSummary from './SegmentConditionsSummary.vue';
import ContactsInSegment from '../Contacts/ContactLists/ContactsInSegment.vue';

const props = defineProps({
  segment: {
    type: Object,
    required: true,
  },
  isRefreshing: {
    type: Boolean,
    default: false,
  },
  isBackfillInProgress: {
    type: Boolean,
    default: false,
  },
  syncProgressData: {
    type: Object,
    default: () => ({
      isSegmentSyncing: false,
      syncedAccounts: 0,
      totalAccounts: 0,
      percentage: 0,
    }),
  },
});

provideSegmentOverviewLoading([
  computed(() => props.isRefreshing || props.isBackfillInProgress),
]);

const emit = defineEmits(['refreshSegment']);
const refreshSegment = (data) => emit('refreshSegment', data);
</script>

<style scoped>
.view-segment-container {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.segment-info {
  background: #ffffff;
  border: 1px solid var(--xpl-color-gray-400);
  border-radius: 0.5rem;
  display: flex;
}
</style>
