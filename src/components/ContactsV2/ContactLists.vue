<template>
  <div :style="{ paddingTop: !$isGrowthHubActive ? '3.5rem' : '0' }">
    <div
      style="height: 100vh"
      v-loading="isLoading || isGroupsLoading"
      v-if="isLoading || isGroupsLoading"
    ></div>
    <BrandbotAppView v-else>
      <template #sidebar>
        <div style="height: 100%; background-color: white; font-size: 2rem">
          <ContactsSidebar
            :listGroups="listGroups"
            @add-segment-group="newGroupModal = !newGroupModal"
            @delete-list-group="deleteListGroup"
            @select-group="handleGroupSelection"
            @select-all-contacts="handleAllContactsSelection"
            v-loading="isGroupsLoading"
          />
        </div>
      </template>
      <template #default>
        <div class="main">
          <div class="main-header">
            <div>
              <span class="main-header-title" v-if="!filterGroup"
                >All Segments
              </span>
              <div v-else>
                <div class="name-cont" style="display: flex; gap: 10px">
                  <div
                    style="
                      display: flex;
                      gap: 10px;
                      overflow: hidden;
                      max-width: 30vw;
                      align-items: center;
                    "
                    @mouseover="hoverEdit = true"
                    @mouseleave="hoverEdit = false"
                  >
                    <span
                      data-test-name-input
                      autocomplete="off"
                      :class="[
                        showEdit ? 'edit-border' : 'main-header-title',
                        'main-header-title-long',
                      ]"
                      :contenteditable="showEdit"
                      ref="filterGroupName"
                      @input="limitInputLength"
                      >{{ filterGroup.name }}</span
                    >
                    <ApolloIcon
                      icon="edit"
                      :size="24"
                      @click="showEdit = true"
                      v-if="hoverEdit && !showEdit"
                    />
                  </div>
                  <ApolloButton
                    v-if="showEdit === true"
                    @click="editGroupName"
                    :disabled="
                      filterGroupName &&
                      filterGroupName.innerText.trim().length > 75
                    "
                  >
                    Save
                  </ApolloButton>
                  <ApolloButton
                    variant="secondary"
                    v-if="showEdit === true"
                    @click="handleCancelEdit"
                    data-test-cancel-edit-button
                  >
                    Cancel
                  </ApolloButton>
                  <xpl-badge
                    v-if="filterGroup && $store.getters.isHQ"
                    :variant="syncProgress.variant"
                    data-testid="synced-segments-group-badge"
                  >
                    <span v-if="syncProgress.isSegmentGroupSyncing">
                      Sync in Progress - {{ syncProgress.syncedAccounts }} of
                      {{ syncProgress.totalAccounts }} Child Accounts Complete
                    </span>
                    <span v-else>
                      Synced to {{ filterGroup?.synced_child_accounts }} Child
                      Accounts
                    </span>
                  </xpl-badge>
                  <HQBadge :data="filterGroup.metadata" />
                </div>
              </div>
            </div>
            <div class="main-header-actions">
              <div v-if="filterGroup">
                <ApolloPopover position="top-right">
                  <template #trigger>
                    <ApolloButton variant="subtle">
                      Options <ApolloIcon icon="chevron-down" :size="16" />
                    </ApolloButton>
                  </template>

                  <div>
                    <ul style="list-style: none; padding: 0; margin: 0">
                      <li
                        v-if="$store.getters.isHQ"
                        class="group-list"
                        @click.stop="openSyncModal('segment_group')"
                      >
                        Sync Segment Group
                      </li>
                      <li
                        v-if="$store.getters.isHQ"
                        class="group-list"
                        @click.stop="
                          openSyncModal('segment_group_with_segments')
                        "
                      >
                        Sync Segment Group and Segment(s)
                      </li>
                      <li
                        class="group-list"
                        style="color: #c2210f"
                        @click.stop="deleteSegmentGroup(filterGroup)"
                      >
                        Delete Segment Group
                      </li>
                    </ul>
                  </div>
                </ApolloPopover>
              </div>
              <div>
                <ApolloButton variant="primary" @click.stop="openModal()">
                  <ApolloIcon icon="plus" :size="16" />
                  Add Segment</ApolloButton
                >
              </div>
            </div>
          </div>
          <div class="main-content segments-container">
            <div style="margin: 24px 0px">
              <XplSearch data-testid="search-input" v-model="query" />
            </div>
            <div
              v-if="isActionLoading"
              style="
                display: flex;
                justify-content: center;
                align-items: center;
              "
            >
              <BBLoader height="3rem" width="3rem" />
            </div>
            <div v-else>
              <div v-if="filteredLists.length === 0" style="text-align: center">
                <span class="title-5">No segments found in this group</span>
              </div>
              <div v-else>
                <BbCard
                  v-for="list in filteredLists"
                  :key="list.id"
                  class="contact-list-card"
                  @click="handleSegmentClick(list)"
                >
                  <ContactListsSegmentItem
                    :list="list"
                    :deleteSegment="deleteSegment"
                    :handleSegmentSync="handleSegmentSync"
                    :handleMoveToSegmentGroup="handleMoveToSegmentGroup"
                    :openModal="openModal"
                    :isGroupSyncing="syncProgress.isSegmentGroupSyncing"
                  />
                </BbCard>
                <xpl-pagination
                  v-if="contactLists && totalCount > 10"
                  data-test-pagination-contact-lists
                  :total-pages="totalPages"
                  :current-page="pageNumber"
                  @pageChange="handlePageChange"
                ></xpl-pagination>
              </div>
            </div>
          </div>
        </div>
      </template>
    </BrandbotAppView>

    <CreateSegmentGroupModal
      :listGroups="listGroups"
      v-model="newGroupModal"
      @segmentGroupAdded="handleAddSegmentGroup"
    />
    <CreateSegmentModal
      v-model="showCreateSegmentModal"
      data-testid="segment-modal"
      :data="segmentData"
      @segmentUpserted="fetchContactLists"
    />

    <DeleteSegmentModal
      v-if="segmentToDelete"
      v-model="showDeleteSegmentModal"
      :hasChildAccounts="segmentToDelete?.number_of_synced_child_segments > 0"
      :isDeleting="isDeletingSegment"
      :segmentUuid="segmentToDelete.uuid"
      @confirm="handleDeleteSegmentConfirm"
    />
    <SegmentGroupSlideOut
      :listGroups="listGroups"
      :selectedSegment="selectedSegment"
      v-model="showMoveToSegment"
      @add_to_group="handleAddToGroup"
    />
    <SyncSegmentModal
      v-if="!selectiveHqSegmentSync"
      v-model="showSyncModal"
      :segmentGroup="filterGroup"
      :syncType="syncModalType"
      @synced="handleSynced"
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
      :key="syncDrawerKey"
      v-model="showSyncDrawer"
      :sync-target-type="syncDrawerContext.syncTargetType"
      :resource-id="syncDrawerContext.resourceId"
      :resource-uuid="syncDrawerContext.resourceUuid"
      :sync-scope="syncDrawerContext.syncScope"
      @synced="handleDrawerSynced"
    />
    <DeleteSegmentGroupModal
      v-model="showDeleteSegmentGroupModal"
      :hasChildAccounts="filterGroup?.synced_child_accounts > 0"
      :isDeleting="isDeletingSegmentGroup"
      :groupId="filterGroup?.id"
      @deleteSegmentGroup="handleDeleteSegmentGroup"
    />
  </div>
</template>

<script setup>
import CreateSegmentModal from './CreateSegmentModal.vue';
import ContactsSidebar from './ContactsSidebar.vue';
import {
  onMounted,
  onUnmounted,
  onBeforeUnmount,
  ref,
  getCurrentInstance,
  computed,
  watch,
  nextTick,
} from 'vue';
import EventBus from '@/event-bus';
import {
  getContactLists,
  deleteListGroup as deleteListGroupApi,
  deleteContactList,
  updateTag,
  syncSegment,
  syncSegmentGroupInProgress,
} from '@/api';
import ApolloButton from '../lib/ApolloButton.vue';
import XplSearch from '../lib/XplSearch.vue';
import BbCard from '../lib/BbCard.vue';
import { useRouter, useRoute } from '@/utils/vue3-upgrade';
import { stripAccountIdPrefix } from '@/router/accountScopedRoutes';
import ApolloPopover from '../lib/ApolloPopover.vue';
import BBLoader from '../lib/BBLoader.vue';
import CreateSegmentGroupModal from './CreateSegmentGroupModal.vue';
import SegmentGroupSlideOut from './SegmentGroupSlideOut.vue';
import HQBadge from '@/components/ContactsV2/HQBadge.vue';
import SyncSegmentModal from './SyncSegmentModal.vue';
import SyncIndividualSegmentModal from '@/components/Contacts/ContactLists/SyncSegmentModal.vue';
import SegmentHqSyncDrawer from '@/components/ContactsV2/SegmentHqSyncDrawer.vue';
import DeleteSegmentGroupModal from './DeleteSegmentGroupModal.vue';
import DeleteSegmentModal from './DeleteSegmentModal.vue';
import BrandbotAppView from '../lib/BrandbotAppView.vue';
import ApolloIcon from '../lib/ApolloIcon.vue';
import ContactListsSegmentItem from './ContactListsSegmentItem.vue';
import store from '@/store';

const isLoading = ref(true);
const isActionLoading = ref(false);
const showCreateSegmentModal = ref(false);
const query = ref('');
const contactLists = ref([]);
const newGroupModal = ref(false);
const listGroups = computed(() => store.state.segmentGroups);
const segmentData = ref(null);
const showDeleteSegmentModal = ref(false);
const isDeletingSegment = ref(false);
const segmentToDelete = ref(null);
const hoverEdit = ref(false);
const showEdit = ref(false);
const filterGroupName = ref(null);
const showMoveToSegment = ref(false);
const selectedSegment = ref(null);
const showSyncModal = ref(false);
const syncModalType = ref(null);
const showDeleteSegmentGroupModal = ref(false);
const isDeletingSegmentGroup = ref(false);
// Individual segment sync
const showIndividualSyncModal = ref(false);
const selectedSegmentForSync = ref(null);
const inFlightSegmentSync = ref(new Set());
const showSyncDrawer = ref(false);
const syncDrawerContext = ref({
  syncTargetType: 'segment',
  resourceId: null,
  resourceUuid: '',
  syncScope: 'group_only',
});

const syncDrawerKey = computed(
  () =>
    `${syncDrawerContext.value.syncTargetType}-${syncDrawerContext.value.resourceId}-${syncDrawerContext.value.syncScope}`
);

const selectiveHqSegmentSync = computed(() =>
  Boolean(store.getters.featureFlags.selectiveHqSegmentSync)
);

let openSyncDrawerRequest = 0;

const openSyncDrawer = async (context) => {
  const requestId = ++openSyncDrawerRequest;

  if (showSyncDrawer.value) {
    showSyncDrawer.value = false;
    await nextTick();
    if (requestId !== openSyncDrawerRequest) {
      return;
    }
  }

  syncDrawerContext.value = context;
  await nextTick();
  if (requestId !== openSyncDrawerRequest) {
    return;
  }

  showSyncDrawer.value = true;
};

// Flag to prevent pageNumber watcher from firing when reset during search/sort
const isResettingPageNumber = ref(false);
// Flag to prevent query watcher from firing when filterGroup changes query
const isFilterGroupChanging = ref(false);

const pollingInterval = ref(null);
const pollingLoading = ref(false);

// TODO: Add sorting
const sortDirection = ref('');
const pageNumber = ref(1);
const totalPages = ref(1);
const totalCount = ref(0);
const isGroupsLoading = ref(false);
const syncProgress = ref({
  isSegmentGroupSyncing: false,
  syncedAccounts: 0,
  totalAccounts: 0,
  percentage: 0,
  variant: 'inactive',
});

const { proxy: app } = getCurrentInstance();
const router = useRouter();
const route = useRoute();

const filterGroup = computed(() => {
  const groupId = route.query.group ? parseInt(route.query.group) : null;
  if (groupId) {
    return listGroups.value.find((g) => g.id === groupId) || null;
  }
  return null;
});

const setupPolling = async () => {
  if (filterGroup.value && store.getters.isHQ) {
    // Check if there's a sync in progress before starting polling
    const res = await syncSegmentGroupInProgress(filterGroup.value.id);

    if (res?.count > 0) startPolling();
  }
};

const openModal = (segment = null) => {
  segmentData.value = segment;
  showCreateSegmentModal.value = true;
};

const handlePageChange = ({ detail: page }) => {
  pageNumber.value = page;
};

const handleLoadingStates = (action, loading) => {
  if (action) {
    isActionLoading.value = loading;
  } else {
    isLoading.value = loading;
  }
};

const fetchContactLists = async (afterAction = false) => {
  try {
    handleLoadingStates(afterAction, true);
    const response = await getContactLists(
      pageNumber.value,
      filterGroup.value?.id || '',
      sortDirection.value,
      query.value,
      'true'
    );
    contactLists.value = response.contact_lists;
    const { total, last_page, current_page } = response?.meta || {};
    totalCount.value = total;
    totalPages.value = last_page;
    pageNumber.value = current_page;
  } catch {
    app.$message({
      type: 'error',
      message: 'Something went wrong while fetching contact lists...',
    });
  } finally {
    handleLoadingStates(afterAction, false);
  }
};

let fetchTimeout = null;
const debouncedFetchContactLists = () => {
  if (fetchTimeout) {
    clearTimeout(fetchTimeout);
  }
  fetchTimeout = setTimeout(() => {
    fetchContactLists(true);
  }, 300);
};

watch([query, sortDirection], () => {
  if (isFilterGroupChanging.value) {
    return;
  }
  isResettingPageNumber.value = true;
  pageNumber.value = 1;
  nextTick(() => {
    isResettingPageNumber.value = false;
  });
  debouncedFetchContactLists();
});

watch(pageNumber, () => {
  if (isResettingPageNumber.value) {
    return;
  }
  fetchContactLists(pageNumber.value > 1 ? true : false);
});

watch(
  filterGroup,
  () => {
    isFilterGroupChanging.value = true;
    isResettingPageNumber.value = true;
    query.value = '';
    pageNumber.value = 1;
    fetchContactLists();
    setupPolling();
    nextTick(() => {
      isFilterGroupChanging.value = false;
      isResettingPageNumber.value = false;
    });
  },
  { immediate: true }
);

watch(showMoveToSegment, (newValue) => {
  if (!newValue) {
    selectedSegment.value = null;
    fetchContactLists();
  }
});

const handleSegmentClick = (list) => {
  const groupId = list.tag_id || route.query.group;
  const queryParams = {};
  if (groupId) queryParams.group = groupId;

  router.push({
    path: `/contacts/lists/${list.uuid}`,
    query: queryParams,
  });
};

const handleAllContactsSelection = () => {
  router.push('/contacts/');
};

const handleGroupSelection = (group) => {
  const path = stripAccountIdPrefix(route.path);
  if (group === null) {
    if (path !== '/contacts/lists' || route.query.group) {
      router.push('/contacts/lists');
    }
  } else {
    const currentGroupId = route.query.group
      ? parseInt(route.query.group)
      : null;
    if (path !== '/contacts/lists' || currentGroupId !== group.id) {
      router.push(`/contacts/lists?group=${group.id}`);
    }
  }
};

onMounted(async () => {
  await fetchListGroups();
  document.title = `Segments | ${store.getters.brandName}`;

  // Event bus listeners for SyncIndividualSegmentModal
  EventBus.$on('sync_segment.close', handleSyncSegmentClose);
  EventBus.$on('sync_segment.save', handleSyncSegmentSave);
});

onUnmounted(() => {
  // Clean up event bus listeners
  EventBus.$off('sync_segment.close');
  EventBus.$off('sync_segment.save');
});

const fetchListGroups = async ({ refresh = false } = {}) => {
  try {
    isGroupsLoading.value = true;
    await store.dispatch('getSegmentGroups', { refresh });
  } catch (err) {
    app.$message({ type: 'error', message: err });
  } finally {
    isGroupsLoading.value = false;
  }
};

const filteredLists = computed(() => {
  if (filterGroup.value) {
    return contactLists.value.filter((l) => l.tag_id === filterGroup.value.id);
  }
  return contactLists.value;
});

const deleteListGroup = async () => {
  showDeleteSegmentGroupModal.value = true;
};

const deleteSegment = async (segment) => {
  segmentToDelete.value = segment;
  showDeleteSegmentModal.value = true;
};

const handleDeleteSegmentConfirm = async (payload) => {
  isDeletingSegment.value = true;
  try {
    const response = await deleteContactList(
      segmentToDelete.value.uuid,
      payload
    );
    app.$message({ type: 'success', message: response.message });
    fetchContactLists();
    showDeleteSegmentModal.value = false;
    segmentToDelete.value = null;
  } catch (err) {
    app.$message({ type: 'error', message: err });
  } finally {
    isDeletingSegment.value = false;
  }
};
const handleAddSegmentGroup = async (created) => {
  // Refresh groups first so we have the newly created one
  try {
    isGroupsLoading.value = true;
    await fetchListGroups({ refresh: true });

    // Find newly created group by id first (including id = 0), fallback to name
    let newlyCreatedGroup = null;
    if (created && created.id !== undefined && created.id !== null) {
      newlyCreatedGroup = listGroups.value.find((g) => g.id === created.id);
    }
    if (!newlyCreatedGroup && created && created.name) {
      newlyCreatedGroup = listGroups.value.find((g) => g.name === created.name);
    }

    const groupId = newlyCreatedGroup?.id ?? created?.id;
    if (groupId !== undefined && groupId !== null) {
      router.push(`/contacts/lists?group=${groupId}`);
    } else {
      app.$message({
        type: 'neutral',
        message: 'Created segment group. Refreshing groups...',
      });
    }
  } catch {
    app.$message({
      type: 'error',
      message: 'Something went wrong while updating segment groups...',
    });
  } finally {
    isGroupsLoading.value = false;
  }
};
function editGroupName() {
  // Add null checking to prevent runtime errors
  if (!filterGroupName.value || !filterGroup.value) {
    return;
  }

  const newName = filterGroupName.value.innerText.trim();
  if (newName && newName.length > 75) {
    app.$message({
      type: 'error',
      message: 'Name must be less than 75 characters',
    });
    return;
  }

  const payload = {
    name: newName,
  };

  updateTag(filterGroup.value.id, payload)
    .then(() => {
      app.$message({ type: 'success', message: 'Contact List Group updated' });
      showEdit.value = false;
      filterGroup.value.name = newName;
      fetchListGroups({ refresh: true });
    })
    .catch((err) => {
      app.$message({ type: 'error', message: err });
    });
}

const handleMoveToSegmentGroup = (segment) => {
  showMoveToSegment.value = true;
  selectedSegment.value = segment;
};

function handleAddToGroup() {
  showMoveToSegment.value = false;
}

function openSyncModal(type) {
  if (selectiveHqSegmentSync.value) {
    void openSyncDrawer({
      syncTargetType: 'segment_group',
      resourceId: filterGroup.value.id,
      resourceUuid: '',
      syncScope:
        type === 'segment_group_with_segments'
          ? 'group_with_segments'
          : 'group_only',
    });
    return;
  }

  syncModalType.value = type;
  showSyncModal.value = true;
}

function handleSynced() {
  fetchListGroups({ refresh: true });
  if (filterGroup.value && store.getters.isHQ) {
    startPolling();
  }
}
function deleteSegmentGroup() {
  showDeleteSegmentGroupModal.value = true;
}

function handleDeleteSegmentGroup(payload) {
  isDeletingSegmentGroup.value = true;
  deleteListGroupApi(filterGroup.value.id, payload)
    .then((response) => {
      app.$message({ type: 'success', message: response.message });
      fetchListGroups({ refresh: true });
      showDeleteSegmentGroupModal.value = false;
      filterGroup.value = null;
    })
    .catch((err) => {
      app.$message({ type: 'error', message: err });
    })
    .finally(() => {
      isDeletingSegmentGroup.value = false;
    });
}

function handleCancelEdit() {
  showEdit.value = false;
  filterGroupName.value.innerText = filterGroup.value.name;
}
watch(filterGroup, () => {
  if (filterGroupName.value && filterGroup.value) {
    filterGroupName.value.innerText = filterGroup.value.name;
  }
});

watch(showDeleteSegmentModal, (newValue) => {
  if (!newValue) {
    segmentToDelete.value = null;
  }
});

onBeforeUnmount(() => {
  clearPollingInterval();
});

function limitInputLength(event) {
  const el = event.target;
  const text = el.innerText;

  if (text.length > 75) {
    app.$message({
      type: 'error',
      message: 'Name must be less than 75 characters',
    });
    el.innerText = text.slice(0, 75);
    const range = document.createRange();
    const sel = window.getSelection();
    range.selectNodeContents(el);
    range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);
  }
}

const handleSegmentSync = (segment) => {
  if (inFlightSegmentSync.value.has(segment.id)) {
    return;
  }

  if (selectiveHqSegmentSync.value) {
    void openSyncDrawer({
      syncTargetType: 'segment',
      resourceId: segment.id,
      resourceUuid: segment.uuid,
      syncScope: 'group_only',
    });
    return;
  }

  selectedSegmentForSync.value = segment;

  if (segment.number_of_synced_child_segments > 0) {
    showIndividualSyncModal.value = true;
  } else {
    syncIndividualSegment('sync_new_only');
  }
};

const completeSegmentSync = (response, segment) => {
  app.$message({ type: 'success', message: response.message });
  showIndividualSyncModal.value = false;
  EventBus.$emit('sync_segment.segment_synced', segment);
};

const findContactListById = (resourceId) =>
  contactLists.value.find((list) => list.id === resourceId);

const handleDrawerSynced = ({ response, syncTargetType, resourceId }) => {
  if (syncTargetType === 'segment_group') {
    app.$message({ type: 'success', message: response.message });
    handleSynced();
    return;
  }

  const segment = findContactListById(resourceId) ?? { id: resourceId };

  completeSegmentSync(response, segment);
};

const syncIndividualSegment = async (syncType = 'sync_new_only') => {
  if (!selectedSegmentForSync.value) {
    return;
  }
  const id = selectedSegmentForSync.value.id;
  if (inFlightSegmentSync.value.has(id)) {
    return;
  }
  inFlightSegmentSync.value.add(id);

  try {
    const response = await syncSegment(
      selectedSegmentForSync.value.id,
      syncType
    );
    completeSegmentSync(response, selectedSegmentForSync.value);
  } catch (err) {
    app.$message({ type: 'error', message: err });
    EventBus.$emit('sync_segment.sync_failed');
  } finally {
    selectedSegmentForSync.value = null;
    inFlightSegmentSync.value.delete(id);
  }
};

// Event bus handlers for SyncIndividualSegmentModal
const handleSyncSegmentClose = () => {
  showIndividualSyncModal.value = false;
};

const handleSyncSegmentSave = (syncType) => {
  syncIndividualSegment(syncType);
};

// Polling functions
const fetchInProgressQueue = async () => {
  try {
    const res = await syncSegmentGroupInProgress(filterGroup.value.id);
    const { count, synced_accounts, total_accounts, percentage } = res;

    if (!count) {
      clearPollingInterval();
      setSyncProgress({
        isSegmentGroupSyncing: false,
      });
      fetchContactLists();
      // Delayed refresh to update synced counts without triggering polling restart
      setTimeout(() => fetchListGroups({ refresh: true }), 500);
    } else if (count > 0) {
      setSyncProgress({
        isSegmentGroupSyncing: true,
        variant: 'warning',
        syncedAccounts: synced_accounts || 0,
        totalAccounts: total_accounts || 0,
        percentage: percentage || 0,
      });
    }
  } catch {
    clearPollingInterval();
  }
};

const startPolling = () => {
  if (pollingInterval.value) {
    clearPollingInterval();
  }

  pollingLoading.value = true;
  fetchInProgressQueue();
  pollingInterval.value = setInterval(fetchInProgressQueue, 3000);
};

const clearPollingInterval = () => {
  clearInterval(pollingInterval.value);
  pollingInterval.value = null;
  pollingLoading.value = false;
};

const setSyncProgress = (progress) => {
  syncProgress.value.isSegmentGroupSyncing = progress.isSegmentGroupSyncing;
  syncProgress.value.syncedAccounts = progress.syncedAccounts || 0;
  syncProgress.value.totalAccounts = progress.totalAccounts || 0;
  syncProgress.value.percentage = progress.percentage || 0;
  syncProgress.value.variant = progress.variant || 'inactive';
};
</script>

<style scoped>
.main {
  padding: 40px 32px;
}
.group {
  padding: 8px 20px;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: #1d364b;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 150ms ease-in-out;
}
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

.main-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.main-header-title {
  font-size: 32px;
  font-weight: 600;
  line-height: 36px;
  color: #1d364b;
}
.title-5 {
  color: #6a6d7d;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
}
:deep(.xpl-popover__content) {
  padding: 10px;
  width: 300px;
}

.contact-list-card {
  margin: 10px 0px;
  border-radius: 8px;
  cursor: pointer;
}
.edit-border {
  font-size: 32px;
  font-weight: 600;
  line-height: 36px;
  color: #1d364b;
  outline: none !important;
  border-bottom: solid 1px #e1e2e8 !important;
  padding: 8px;
  overflow: hidden;
  cursor: text !important;

  &:focus {
    border-bottom: 1px solid #6923f4 !important;
  }
}
.add-segment-group {
  color: var(--text-default, #302d3b);
  font-weight: 600;
}

.main-header-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 2rem;
}
.main-header-title-long {
  max-width: 30vw;
  max-height: 90px;
  overflow: hidden;
  overflow-y: scroll;
  cursor: default;
  text-overflow: ellipsis;
  scrollbar-width: none;
  -ms-overflow-style: none;
  overflow: auto;
}

.group-list.disabled {
  pointer-events: none;
  opacity: 0.5;
  cursor: not-allowed;
}
.main-header-title-long::-webkit-scrollbar {
  display: none;
}

.segments-container {
  padding-bottom: 80px;
}
</style>
