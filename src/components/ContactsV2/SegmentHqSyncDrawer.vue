<template>
  <div>
    <ApolloSlideOut
      :is-open="modelValue"
      :show-footer="true"
      :backdrop="true"
      :slideout-class="'segment-hq-sync-drawer'"
      data-testid="segment-hq-sync-drawer"
      @isOpenChange="handleSlideOutChange"
    >
      <template #title>{{ drawerTitle }}</template>

      <template #subtitle>
        <span class="drawer-subtitle"> Choose child accounts to sync. </span>
      </template>

      <template #search>
        <div class="search-container">
          <XplSearch
            v-model="searchQuery"
            placeholder="Search accounts"
            data-testid="segment-hq-sync-search"
            :disabled="isSearchDisabled"
          />
        </div>
      </template>

      <template #content>
        <div
          class="drawer-content"
          :class="{ 'drawer-content--submitting': isSubmitting }"
          v-loading="loadingAccounts && !isSubmitting"
        >
          <SegmentHqSyncAccountsSection
            :accounts="tableData"
            :total-accounts="totalAccounts"
            :selected-accounts="selectedAccounts"
            :loading-accounts="loadingAccounts"
            :interaction-disabled="isSubmitting"
            :has-active-search="Boolean(debouncedSearchQuery)"
            :all-rows-selected="allRowsSelected"
            :is-indeterminate="isIndeterminate"
            :account-ids="accountIds"
            :selection-summary="selectionSummary"
            :selected-count="selectedCount"
            :sync-target-type="syncTargetType"
            @toggle-select="toggleAccountSelect"
            @unselect-everything="handleUnselectEverything"
          />
        </div>
      </template>

      <template #primary>
        <ApolloButton
          data-testid="segment-hq-sync-submit"
          :disabled="isSyncActionDisabled"
          :loading="isSubmitting"
          @click="handleSync"
        >
          Sync
        </ApolloButton>
      </template>

      <template #secondary>
        <ApolloButton
          variant="secondary"
          data-testid="segment-hq-sync-cancel"
          :disabled="isSubmitting"
          @click="closeDrawer"
        >
          Cancel
        </ApolloButton>
      </template>
    </ApolloSlideOut>
  </div>
</template>

<script setup>
import {
  getSyncTargetAccountsForSegment,
  getSyncTargetAccountsForSegmentGroup,
  syncSegment,
  syncSegmentGroup,
} from '@/api/segments.api';
import SegmentHqSyncAccountsSection from '@/components/ContactsV2/SegmentHqSyncDrawer/SegmentHqSyncAccountsSection.vue';
import {
  DEFAULT_SYNC_TYPE,
  SEARCH_DEBOUNCE_MS,
} from '@/components/ContactsV2/SegmentHqSyncDrawer/constants';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloSlideOut from '@/components/lib/ApolloSlideOut.vue';
import XplSearch from '@/components/lib/XplSearch.vue';
import debounce from 'lodash/debounce';
import { computed, getCurrentInstance, ref, watch } from 'vue';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  syncTargetType: {
    type: String,
    required: true,
    validator: (value) => ['segment', 'segment_group'].includes(value),
  },
  resourceId: {
    type: [Number, String],
    required: true,
  },
  resourceUuid: {
    type: String,
    default: '',
  },
  syncScope: {
    type: String,
    default: 'group_only',
    validator: (value) => ['group_only', 'group_with_segments'].includes(value),
  },
});

const emit = defineEmits(['input', 'update:modelValue', 'synced']);

const { proxy: app } = getCurrentInstance();

const searchQuery = ref('');
const debouncedSearchQuery = ref('');
const tableData = ref([]);
const totalAccounts = ref(0);
const selectedAccounts = ref({});
const loadingAccounts = ref(false);
const isSubmitting = ref(false);
const closedBySync = ref(false);

let openSession = 0;
let fetchRequestId = 0;
let isInitializingDrawer = false;
let pendingAccountFetch = false;

const isSessionActive = (session) =>
  props.modelValue && session === openSession;

const bumpOpenSession = () => {
  openSession += 1;
};

const drawerTitle = computed(() => {
  if (props.syncTargetType === 'segment') {
    return 'Sync segment to child accounts';
  }
  if (props.syncScope === 'group_with_segments') {
    return 'Sync segment group with segments to child accounts';
  }
  return 'Sync segment group to child accounts';
});

const selectedCount = computed(
  () => Object.keys(selectedAccounts.value).length
);

const accountIds = computed(() => tableData.value.map((row) => row.id));

const selectedVisibleCount = computed(
  () => tableData.value.filter((row) => selectedAccounts.value[row.id]).length
);

const allRowsSelected = computed(
  () =>
    tableData.value.length > 0 &&
    selectedVisibleCount.value === tableData.value.length
);

const isIndeterminate = computed(
  () =>
    selectedVisibleCount.value > 0 &&
    selectedVisibleCount.value < tableData.value.length
);

const selectionSummary = computed(() => {
  if (selectedCount.value === 0) {
    return 'None selected';
  }
  if (selectedCount.value === totalAccounts.value && totalAccounts.value > 0) {
    return `All ${totalAccounts.value} selected`;
  }
  return `${selectedCount.value} selected`;
});

const isSyncActionDisabled = computed(
  () => selectedCount.value === 0 || loadingAccounts.value
);

const isSearchDisabled = computed(
  () => loadingAccounts.value || isSubmitting.value
);

const applyDebouncedSearch = debounce((value) => {
  debouncedSearchQuery.value = value;
}, SEARCH_DEBOUNCE_MS);

watch(searchQuery, (value) => {
  applyDebouncedSearch(value);
});

watch(debouncedSearchQuery, () => {
  if (!props.modelValue || isInitializingDrawer) {
    return;
  }

  if (isSubmitting.value) {
    pendingAccountFetch = true;
    return;
  }

  pendingAccountFetch = false;
  void fetchAccounts();
});

const queueAccountFetch = () => {
  pendingAccountFetch = true;
};

const flushPendingAccountFetch = () => {
  if (!props.modelValue || isSubmitting.value || !pendingAccountFetch) {
    return;
  }

  pendingAccountFetch = false;
  void fetchAccounts();
};

const syncPendingSearchQuery = () => {
  if (searchQuery.value === debouncedSearchQuery.value) {
    return;
  }

  debouncedSearchQuery.value = searchQuery.value;
  queueAccountFetch();
};

const toggleAccountSelect = (accountIds, selected) => {
  if (isSubmitting.value) {
    return;
  }

  const selectedRows = { ...selectedAccounts.value };
  if (selected) {
    accountIds.forEach((accountId) => {
      selectedRows[accountId] = true;
    });
  } else {
    accountIds.forEach((accountId) => {
      delete selectedRows[accountId];
    });
  }
  selectedAccounts.value = selectedRows;
};

const fetchSyncTarget = async ({ search = '' } = {}) => {
  const params = { search, sort: 'asc', all: true };
  if (props.syncTargetType === 'segment') {
    return getSyncTargetAccountsForSegment(props.resourceUuid, params);
  }
  return getSyncTargetAccountsForSegmentGroup(props.resourceId, params);
};

const fetchAccounts = async () => {
  if (!props.modelValue) {
    return;
  }

  if (isSubmitting.value) {
    queueAccountFetch();
    return;
  }

  const requestId = ++fetchRequestId;
  const session = openSession;
  loadingAccounts.value = true;

  try {
    const response = await fetchSyncTarget({
      search: debouncedSearchQuery.value,
    });

    if (requestId !== fetchRequestId || !isSessionActive(session)) {
      return;
    }

    tableData.value = response.child_accounts || [];
    totalAccounts.value = response.total ?? tableData.value.length;
  } catch (error) {
    if (requestId !== fetchRequestId || !isSessionActive(session)) {
      return;
    }
    tableData.value = [];
    totalAccounts.value = 0;
    app.$message({ type: 'error', message: error });
  } finally {
    if (requestId === fetchRequestId) {
      loadingAccounts.value = false;
    }
  }
};

const openDrawer = async () => {
  if (!props.modelValue) {
    return;
  }

  isInitializingDrawer = true;

  try {
    resetState();
    await fetchAccounts();
  } finally {
    isInitializingDrawer = false;
  }
};

const handleDrawerClose = () => {
  if (!closedBySync.value) {
    resetState();
    return;
  }

  bumpOpenSession();
  closedBySync.value = false;
};

watch(
  () => props.modelValue,
  (isOpen, wasOpen) => {
    if (isOpen && wasOpen !== true) {
      openDrawer();
      return;
    }

    if (!isOpen && wasOpen) {
      handleDrawerClose();
    }
  },
  { immediate: true }
);

watch(
  () => [
    props.syncTargetType,
    props.resourceId,
    props.resourceUuid,
    props.syncScope,
  ],
  (next, prev) => {
    if (!props.modelValue || prev === undefined) {
      return;
    }

    const targetChanged = next.some((value, index) => value !== prev[index]);
    if (targetChanged) {
      openDrawer();
    }
  }
);

const setDrawerOpen = (isOpen) => {
  if (!isOpen) {
    bumpOpenSession();
  }

  emit('input', isOpen);
  emit('update:modelValue', isOpen);
};

const closeDrawer = () => {
  if (isSubmitting.value) {
    return;
  }

  setDrawerOpen(false);
};

const handleSlideOutChange = (isOpen) => {
  if (!isOpen && isSubmitting.value) {
    return;
  }

  setDrawerOpen(isOpen);
};

const handleUnselectEverything = () => {
  if (isSubmitting.value) {
    return;
  }

  selectedAccounts.value = {};
};

const resetState = () => {
  bumpOpenSession();
  fetchRequestId += 1;
  applyDebouncedSearch.cancel();
  searchQuery.value = '';
  debouncedSearchQuery.value = '';
  tableData.value = [];
  totalAccounts.value = 0;
  selectedAccounts.value = {};
  loadingAccounts.value = false;
  isSubmitting.value = false;
  closedBySync.value = false;
  pendingAccountFetch = false;
};

const handleSync = async () => {
  if (isSyncActionDisabled.value || isSubmitting.value) {
    return;
  }

  applyDebouncedSearch.cancel();
  syncPendingSearchQuery();

  const session = openSession;
  isSubmitting.value = true;
  const childAccountIds = Object.keys(selectedAccounts.value).map(Number);

  try {
    let response;
    if (props.syncTargetType === 'segment') {
      response = await syncSegment(
        props.resourceId,
        DEFAULT_SYNC_TYPE,
        childAccountIds
      );
    } else {
      response = await syncSegmentGroup(
        props.resourceId,
        DEFAULT_SYNC_TYPE,
        props.syncScope,
        childAccountIds
      );
    }

    if (!isSessionActive(session)) {
      return;
    }

    closedBySync.value = true;
    emit('synced', {
      response,
      syncTargetType: props.syncTargetType,
      resourceId: props.resourceId,
    });
    emit('input', false);
    emit('update:modelValue', false);
  } catch (error) {
    if (!isSessionActive(session)) {
      return;
    }
    app.$message({ type: 'error', message: error });
  } finally {
    if (session === openSession) {
      isSubmitting.value = false;
      if (props.modelValue && !closedBySync.value) {
        flushPendingAccountFetch();
      }
    }
  }
};
</script>

<style scoped>
.search-container {
  width: 100%;
}

.drawer-content {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.drawer-subtitle {
  color: var(--xpl-color-text-subdued-lm);
  font-size: 0.875rem;
  line-height: 1.25rem;
}
</style>

<!-- Unscoped: slot content is teleported via ApolloSlideOut -->
<style>
xpl-slideout.slideoutContainer .slideout .content:has(.drawer-content) {
  overflow-y: auto;
  overflow-x: hidden;
  max-height: calc(100vh - 12rem);
  padding-bottom: 0.5rem;
}

xpl-slideout.segment-hq-sync-drawer:has(.drawer-content--submitting)
  .slideout
  .header
  .title
  xpl-button.close-button {
  display: none !important;
}
</style>
