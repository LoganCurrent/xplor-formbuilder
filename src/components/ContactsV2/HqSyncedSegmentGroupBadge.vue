<template>
  <ApolloTooltip
    v-if="showSyncedBadge"
    text="This segment group is synced to child accounts"
    :position="tooltipPosition"
    data-testid="hq-synced-segment-group-badge-tooltip"
  >
    <ApolloBadge
      variant="inactive"
      className="hq-badge hq-badge--synced"
      data-testid="hq-synced-segment-group-badge"
    >
      Synced
    </ApolloBadge>
  </ApolloTooltip>
</template>

<script setup>
import { computed } from 'vue';
import store from '@/store';
import ApolloBadge from '@/components/lib/ApolloBadge.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';

const props = defineProps({
  group: {
    type: Object,
    required: true,
  },
  tooltipPosition: {
    type: String,
    default: 'top-left',
  },
});

const showSyncedBadge = computed(() => {
  if (!props.group || !store.getters.isHQ) {
    return false;
  }

  return Number(props.group.synced_child_accounts) > 0;
});
</script>

<style scoped>
.hq-badge {
  margin-left: 10px;
  margin-right: 10px;
}

.hq-badge :deep(.xpl-badge) {
  font-weight: 600;
  font-size: 13px;
  padding-left: 10px;
  padding-right: 10px;
}

.hq-badge--synced :deep(.xpl-badge) {
  font-size: 10px;
  padding-left: 5px;
  padding-right: 5px;
}
</style>
