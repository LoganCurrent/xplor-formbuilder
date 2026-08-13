<template>
  <ApolloTooltip
    v-if="badgeConfig"
    :text="badgeConfig.tooltip"
    :position="tooltipPosition"
    data-testid="hq-managed-folder-badge-tooltip"
  >
    <ApolloBadge
      variant="inactive"
      :className="badgeClassName"
      data-testid="hq-managed-folder-badge"
    >
      {{ badgeConfig.label }}
    </ApolloBadge>
  </ApolloTooltip>
</template>

<script setup>
import { computed } from 'vue';
import store from '@/store';
import ApolloBadge from '@/components/lib/ApolloBadge.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';

const props = defineProps({
  folder: {
    type: Object,
    required: true,
  },
  tooltipPosition: {
    type: String,
    default: 'top-left',
  },
});

const badgeConfig = computed(() => {
  if (!props.folder) {
    return null;
  }

  if (store.getters.isHQ) {
    if (Number(props.folder.synced_child_count) > 0) {
      return {
        label: 'Synced',
        tooltip: 'This automation group is synced to child accounts',
      };
    }

    return null;
  }

  const folderAssignmentSync = Boolean(
    store.getters.featureFlags?.folderAssignmentSync
  );

  const isManaged = folderAssignmentSync
    ? Boolean(props.folder.is_created_by_hq || props.folder.hq_folder_id)
    : Boolean(props.folder.is_created_by_hq);

  if (!isManaged) {
    return null;
  }

  return {
    label: 'HQ',
    tooltip: 'This automation group is managed by HQ',
  };
});

const badgeClassName = computed(() =>
  badgeConfig.value?.label === 'Synced'
    ? 'hq-badge hq-badge--synced'
    : 'hq-badge'
);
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
