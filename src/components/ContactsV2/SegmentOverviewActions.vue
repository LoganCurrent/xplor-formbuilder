<template>
  <div>
    <ApolloPopover
      position="bottom-middle"
      :isOpen="isPopoverOpen"
      @update:isOpen="isPopoverOpen = $event"
    >
      <template #trigger>
        <ApolloButton variant="secondary" :loading="isLoading">
          Options <ApolloIcon icon="chevron-down" :size="16" />
        </ApolloButton>
      </template>
      <ul class="menu-options">
        <li role="button" @click.stop="handleDuplicateSegment">
          Duplicate Segment
        </li>
        <li
          role="button"
          @click.stop="handleSegmentSync"
          v-if="store.getters.isHQ"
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
        <li role="button" @click.stop="handleMoveToSegmentGroup">
          Move to Segment Group
        </li>
        <li role="button" @click.stop="handleExportSegment">Export Segment</li>
        <li
          role="button"
          style="color: var(--xpl-color-red-700)"
          @click.stop="handleDeleteSegment"
        >
          Delete Segment
        </li>
      </ul>
    </ApolloPopover>
    <CreateSegmentModal
      v-model="showCreateSegmentModal"
      :data="props.segment"
    />
    <SegmentGroupSlideOut
      :listGroups="listGroups"
      :selectedSegment="props.segment"
      v-model="showMoveToSegment"
      @add_to_group="handleAddToGroup"
    />
    <ApolloConfirm
      v-model="showDeleteConfirm"
      title="Delete Segment"
      message="Are you sure you want to delete this segment?"
      @confirmDelete="handleConfirmResult"
    />
    <SyncIndividualSegmentModal
      v-if="!selectiveHqSegmentSync"
      :isOpen="showIndividualSyncModal"
      :isRadioBtnDisabled="
        selectedSegmentForSync?.number_of_synced_child_segments > 0
      "
    />
    <SegmentHqSyncDrawer
      v-if="selectiveHqSegmentSync"
      v-model="showSyncDrawer"
      sync-target-type="segment"
      :resource-id="props.segment.id"
      :resource-uuid="props.segment.uuid"
      @synced="handleDrawerSynced"
    />
  </div>
</template>

<script setup>
import ApolloButton from '../lib/ApolloButton.vue';
import ApolloPopover from '../lib/ApolloPopover.vue';
import CreateSegmentModal from './CreateSegmentModal.vue';
import SegmentGroupSlideOut from './SegmentGroupSlideOut.vue';
import ApolloConfirm from '../lib/ApolloConfirm.vue';
import { ref, onMounted, onUnmounted, watch, computed } from 'vue';
import store from '@/store';
import { deleteContactList, syncSegment, syncSegmentInProgress } from '@/api';
import { useRouter } from '@/utils/vue3-upgrade';
import ApolloIcon from '../lib/ApolloIcon.vue';
import EventBus from '@/event-bus';
import SyncIndividualSegmentModal from '@/components/Contacts/ContactLists/SyncSegmentModal.vue';
import SegmentHqSyncDrawer from '@/components/ContactsV2/SegmentHqSyncDrawer.vue';
import { getSyncChildAccountsMenuLabel } from '@/components/ContactsV2/SegmentHqSyncDrawer/constants';
import { useToast } from '@/utils/useToast';
import BBLoader from '../lib/BBLoader.vue';

const props = defineProps(['segment', 'updateSegmentGroup']);
const emit = defineEmits(['syncProgress']);
const showCreateSegmentModal = ref(false);
const showMoveToSegment = ref(false);
const listGroups = computed(() => store.state.segmentGroups);
const showDeleteConfirm = ref(false);
let currentResolver = null;
const router = useRouter();
const isLoading = ref(false);
const selectedSegmentForSync = ref(null);
const showIndividualSyncModal = ref(false);
const showSyncDrawer = ref(false);
const isPopoverOpen = ref(false);
const selectiveHqSegmentSync = computed(() =>
  Boolean(store.getters.featureFlags.selectiveHqSegmentSync)
);
const syncChildAccountsMenuLabel = computed(() =>
  getSyncChildAccountsMenuLabel(selectiveHqSegmentSync.value)
);

const syncProgress = ref({
  isSegmentSyncing: false,
  syncedAccounts: 0,
  totalAccounts: 0,
  percentage: 0,
});
const pollingInterval = ref(null);
const { addToast, dismissToast } = useToast();
const syncToastId = ref(null);

onMounted(() => {
  EventBus.$on('sync_segment.close', handleSyncSegmentClose);
  EventBus.$on('sync_segment.save', handleSyncSegmentSave);
  void Promise.resolve(store.dispatch('getSegmentGroups')).catch(() => {});
  if (props.segment?.id && store.getters.isHQ) {
    startPolling();
  }
});
onUnmounted(() => {
  EventBus.$off('sync_segment.close', handleSyncSegmentClose);
  EventBus.$off('sync_segment.save', handleSyncSegmentSave);
  clearPollingInterval();
});

watch(
  () => props.segment,
  (segment) => {
    if (segment?.id && store.getters.isHQ) {
      startPolling();
    }
  }
);

const showConfirmDialog = () => {
  return new Promise((resolve) => {
    showDeleteConfirm.value = true;
    currentResolver = resolve;
  });
};
const handleDuplicateSegment = () => {
  isPopoverOpen.value = false;
  showCreateSegmentModal.value = true;
};

const handleMoveToSegmentGroup = () => {
  isPopoverOpen.value = false;
  showMoveToSegment.value = true;
};

const handleAddToGroup = (group) => {
  if (group) {
    props.updateSegmentGroup(group);
  }
  showMoveToSegment.value = false;
};

const handleExportSegment = () => {
  isPopoverOpen.value = false;
  window.open(
    `${process.env.VUE_APP_API_URL}contacts/lists/export/${props.segment.id}?uuid=${store.getters.accountContextUuid}`
  );
};

const handleDeleteSegment = async () => {
  isPopoverOpen.value = false;
  const confirmed = await showConfirmDialog();
  if (confirmed) {
    isLoading.value = true;
    deleteContactList(props.segment.uuid)
      .then((response) => {
        addToast({
          variant: 'success',
          caption: response?.message || 'Deleted segment',
        });
        router.push('/contacts/lists');
      })
      .catch((err) => {
        console.error(err);
        addToast({
          variant: 'warning',
          caption: err,
        });
      })
      .finally(() => {
        isLoading.value = false;
      });
  }
};
const handleConfirmResult = (result) => {
  showDeleteConfirm.value = false;
  if (currentResolver) {
    currentResolver(result);
    currentResolver = null;
  }
};

const handleSegmentSync = () => {
  if (syncProgress.value.isSegmentSyncing) return;

  isPopoverOpen.value = false;

  if (selectiveHqSegmentSync.value) {
    showSyncDrawer.value = true;
    return;
  }

  selectedSegmentForSync.value = props.segment;

  if (props.segment.number_of_synced_child_segments > 0) {
    showIndividualSyncModal.value = true;
  } else {
    syncIndividualSegment('sync_new_only');
  }
};

const completeSegmentSync = (response, segment) => {
  const toastId = addToast({
    variant: 'success',
    caption: response.message,
  });
  syncToastId.value = toastId;
  showIndividualSyncModal.value = false;
  EventBus.$emit('sync_segment.segment_synced', segment);
  syncProgress.value.isSegmentSyncing = true;
  startPolling(true);
};

const handleDrawerSynced = ({ response }) => {
  completeSegmentSync(response, props.segment);
};

const syncIndividualSegment = async (syncType = 'sync_new_only') => {
  if (!selectedSegmentForSync.value || syncProgress.value.isSegmentSyncing) {
    return;
  }

  try {
    const response = await syncSegment(
      selectedSegmentForSync.value.id,
      syncType
    );
    completeSegmentSync(response, selectedSegmentForSync.value);
  } catch (err) {
    EventBus.$emit('sync_segment.sync_failed');
    addToast({
      variant: 'warning',
      caption: err,
    });
  } finally {
    selectedSegmentForSync.value = null;
  }
};
const handleSyncSegmentClose = () => {
  showIndividualSyncModal.value = false;
};

const handleSyncSegmentSave = (syncType) => {
  syncIndividualSegment(syncType);
};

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
    const response = await syncSegmentInProgress(props.segment.id);

    const { count, synced_accounts, total_accounts, percentage } = response;

    if (!count) {
      clearPollingInterval();
      syncProgress.value.isSegmentSyncing = false;
      dismissToast(syncToastId.value);
      syncToastId.value = null;
    } else if (count > 0) {
      syncProgress.value.isSegmentSyncing = true;
      syncProgress.value.syncedAccounts = synced_accounts || 0;
      syncProgress.value.totalAccounts = total_accounts || 0;
      syncProgress.value.percentage = percentage || 0;
    }
  } catch {
    clearPollingInterval();
    syncProgress.value.isSegmentSyncing = false;
  }
  emit(
    'syncProgress',
    syncProgress.value,
    refetch && !syncProgress.value.isSegmentSyncing
  );
};
</script>

<style scoped>
.menu-options {
  padding: 0.5rem 0;
  font-size: 0.875rem;
  width: 16.6rem;
}
.menu-options li {
  padding: 0.75rem;
  cursor: pointer;
}
.menu-options li:hover {
  background-color: var(--xpl-color-gray-100);
}
</style>
