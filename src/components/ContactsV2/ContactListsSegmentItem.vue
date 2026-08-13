<template>
  <div
    style="
      display: grid;
      grid-template-columns: 2.75fr 1fr 1fr 1fr 1fr;
      align-items: center;
    "
  >
    <div>
      <div class="title-5 segment-name" style="color: #302d3b">
        {{ listData.name }}
        <HQBadge :data="listData.metadata" />
      </div>
      <div
        class="text-muted small"
        style="text-align: justify; margin-right: 4rem"
      >
        <div data-testid="segment-description-list">
          {{ listData.description }}
        </div>
      </div>
      <div class="text-muted small segment-timestamp">
        <div>
          Created on
          {{ $filters.humanDateDay(listData.created_at) }}
        </div>
        <div data-testid="updated-timestamp">
          Last Updated
          {{ $filters.humanDateDay(listData.updated_at, true, true) }}
        </div>
      </div>
      <div
        class="badge-synced"
        v-if="
          listData.number_of_synced_child_segments ||
          syncProgress.isSegmentSyncing
        "
      >
        <xpl-badge
          :variant.attr="badgeVariant"
          data-testid="synced-segments-badge"
        >
          <span v-if="syncProgress.isSegmentSyncing">
            Sync in Progress - {{ syncProgress.syncedAccounts }} of
            {{ syncProgress.totalAccounts }} Child Accounts Complete
          </span>
          <span v-else>
            Synced to {{ listData.number_of_synced_child_segments }}
            {{
              listData.number_of_synced_child_segments > 1
                ? 'Child Accounts'
                : 'Child Account'
            }}
          </span>
        </xpl-badge>
      </div>
    </div>

    <div style="justify-self: start">
      <xpl-badge :variant.attr="listData.smart ? 'success' : 'secondary'">{{
        listData.smart ? 'Dynamic Segment' : 'Static Segment'
      }}</xpl-badge>
    </div>
    <div style="justify-self: end">
      <div class="title-2">{{ listData.subscribed }}</div>
      <div class="title-5">Email subscribed</div>
    </div>
    <div style="justify-self: end">
      <div class="title-2">{{ listData.all }}</div>
      <div class="title-5">All contacts</div>
    </div>

    <div style="justify-self: end">
      <ApolloPopover position="top-left">
        <template #trigger>
          <ApolloButton variant="subtle">
            <ApolloIcon icon="dots-vertical" :size="16" />
          </ApolloButton>
        </template>
        <ul style="list-style: none; padding: 0; margin: 0">
          <li class="group-list" @click.stop="openModal(listData)">
            Duplicate Segment
          </li>
          <li
            v-if="$store.getters.isHQ"
            class="group-list"
            @click.stop="handleSegmentSync"
            :class="{
              disabled: syncProgress.isSegmentSyncing,
            }"
          >
            <span
              v-if="syncProgress.isSegmentSyncing"
              data-test-id="sync-segment-button-loading"
            >
              <BBLoader height="0.5rem" width="3rem" />
              Syncing...
            </span>
            <span v-else>{{ syncChildAccountsMenuLabel }}</span>
          </li>
          <li
            class="group-list"
            @click.stop="handleMoveToSegmentGroup(listData)"
          >
            Move to Segment Group
          </li>
          <li
            class="group-list"
            style="color: #c2210f"
            @click.stop="deleteSegment(listData)"
          >
            Delete Segment
          </li>
        </ul>
      </ApolloPopover>
    </div>
  </div>
</template>

<script setup>
import {
  computed,
  getCurrentInstance,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from 'vue';
import { syncSegmentInProgress } from '@/api';
import HQBadge from '@/components/ContactsV2/HQBadge.vue';
import EventBus from '@/event-bus';
import ApolloButton from '../lib/ApolloButton.vue';
import ApolloIcon from '../lib/ApolloIcon.vue';
import ApolloPopover from '../lib/ApolloPopover.vue';
import BBLoader from '../lib/BBLoader.vue';
import { getContactList } from '@/api';
import store from '@/store';
import { getSyncChildAccountsMenuLabel } from '@/components/ContactsV2/SegmentHqSyncDrawer/constants';

const props = defineProps({
  list: {
    type: Object,
    required: true,
  },
  deleteSegment: {
    type: Function,
    required: true,
  },
  handleSegmentSync: {
    type: Function,
    required: true,
  },
  handleMoveToSegmentGroup: {
    type: Function,
    required: true,
  },
  openModal: {
    type: Function,
    required: true,
  },
  isGroupSyncing: {
    type: Boolean,
    default: false,
  },
});

const syncProgress = ref({
  isSegmentSyncing: false,
  syncedAccounts: 0,
  totalAccounts: 0,
  percentage: 0,
});
const pollingInterval = ref(null);
const { proxy: app } = getCurrentInstance();
const listData = ref(props.list);

const badgeVariant = computed(() => {
  return syncProgress.value?.isSegmentSyncing ? 'warning' : 'inactive';
});

const syncChildAccountsMenuLabel = computed(() =>
  getSyncChildAccountsMenuLabel(
    Boolean(store.getters.featureFlags.selectiveHqSegmentSync)
  )
);

onMounted(() => {
  // Not calling sync status API on mount cz it is causing n API calls for n segments
  EventBus.$on('sync_segment.segment_synced', handleSegmentSynced);
});

onUnmounted(() => {
  EventBus.$off('sync_segment.segment_synced', handleSegmentSynced);
  clearPollingInterval();
});

const handleSegmentSynced = (item) => {
  if (item && item.id === listData.value.id) {
    startPolling(true);
  }
};

// Start polling with immediate fetch (used after initiating a sync)
const startPolling = (refetch = false) => {
  if (pollingInterval.value) {
    clearPollingInterval();
  }
  fetchSyncProgress(refetch);
  pollingInterval.value = setInterval(() => fetchSyncProgress(refetch), 5000);
};

const clearPollingInterval = () => {
  clearInterval(pollingInterval.value);
  pollingInterval.value = null;
};

const fetchSyncProgress = async (refetch = false) => {
  try {
    const response = await syncSegmentInProgress(listData.value.id);
    const { count, synced_accounts, total_accounts, percentage } = response;

    if (!count) {
      clearPollingInterval();
      syncProgress.value.isSegmentSyncing = false;
      if (refetch) {
        refetchList();
      }
    } else if (count > 0) {
      listData.value.number_of_synced_child_segments = synced_accounts;
      syncProgress.value.isSegmentSyncing = true;
      syncProgress.value.syncedAccounts = synced_accounts || 0;
      syncProgress.value.totalAccounts = total_accounts || 0;
      syncProgress.value.percentage = percentage || 0;
    }
  } catch {
    clearPollingInterval();
    syncProgress.value.isSegmentSyncing = false;
  }
};

const handleSegmentSync = () => {
  if (syncProgress.value.isSegmentSyncing) return;
  props.handleSegmentSync(props.list);
};

const refetchList = async () => {
  try {
    const response = await getContactList(listData.value.uuid);
    listData.value.number_of_synced_child_segments =
      response.contact_list.number_of_synced_child_segments;
  } catch (err) {
    app.$message({ type: 'error', message: err });
  }
};

watch(
  () => props.isGroupSyncing,
  (next, prev) => {
    // Only start polling when isGroupSyncing changes from false to true
    // This avoids redundant calls on initial mount
    if (next && prev !== undefined) {
      startPolling();
    }
  },
  { deep: true }
);
</script>
<style scoped>
.group:hover,
.group-list:hover {
  background-color: var(--xpl-color-purple-100);
  color: var(--xpl-color-purple-700);
}

.group.active,
.group-list.active {
  background-color: var(--xpl-color-purple-50);
}

.group-list {
  color: #302d3b;
  font-size: 14px;
  line-height: 20px;
  display: flex;
  padding: 8px 10px;
  justify-content: space-between;
  transition: all 150ms ease-in-out;
  cursor: pointer;

  :deep(xpl-icon) {
    color: #1d364b;
    cursor: pointer;
    transition: all 50ms ease-in-out;
    visibility: hidden;
  }

  &:hover :deep(xpl-icon) {
    visibility: visible;
  }
}

:deep(.xpl-accordion-header) {
  font-weight: 500;
}
.title-2 {
  color: #000;
  font-size: 24px;
  font-weight: 600;
  line-height: 32px;
}
.title-5 {
  color: #6a6d7d;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
}
.segment-name {
  font-size: 14px;
  font-weight: 600;
  max-width: 320px;
  line-height: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
}
:deep(.xpl-popover__content) {
  padding: 10px;
  width: 300px;
}

.segment-description-list {
  max-width: 100px;
}

.group-list.disabled {
  pointer-events: none;
  opacity: 0.5;
  cursor: not-allowed;
}
.badge-synced {
  margin-top: 10px;
}
.segment-timestamp {
  display: flex;
  flex-direction: row;
  gap: 10px;
  white-space: nowrap;
}

@media (max-width: 1440px) {
  .segment-timestamp {
    flex-direction: column;
    gap: 0;
  }
}
</style>
