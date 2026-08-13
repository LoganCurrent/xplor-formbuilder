<template>
  <div>
    <!-- Show synced segments table if this segment is synced to child accounts -->
    <SyncedSegments
      v-if="showSyncedTable"
      :uuid="props.segment.uuid"
      :syncProgressData="syncProgressData"
    />
    <!-- Show empty state only if no contacts and not synced and no search query -->
    <NoContactsFound
      v-else-if="!isOverviewLoading && showEmptyContactState && !query"
    />
    <!-- Show contacts table interface (search + table or empty search results) -->
    <template v-else>
      <div class="searchContainer newSegmentV2Tcontainer">
        <XplSearch
          placeholder="Search"
          v-model="query"
          width="40rem"
          :showSkeletonLoading="isOverviewLoading"
        />
        <div class="buttonGroup">
          <div class="column-visibility-container">
            <ApolloButton
              type="secondary"
              @click="openVisibility"
              :disabled="!hasTableData || isOverviewLoading"
            >
              Column Visibility
              <xpl-icon :size="25" icon="sliders-3"></xpl-icon>
            </ApolloButton>
            <div
              v-if="columnVisibilityOpen"
              class="column-visibility-dropdown"
              v-click-away="closeColumnVisibility"
            >
              <div class="dropdown-section">
                <h4>Default Columns</h4>
                <div class="column-option">
                  <ApolloCheckbox
                    :model-value="visibleColumns.email"
                    @change="(value) => handleColumnChange('email', value)"
                    :disabled="true"
                  >
                    Email Address
                  </ApolloCheckbox>
                </div>
                <div class="column-option">
                  <ApolloCheckbox
                    :model-value="visibleColumns.name"
                    @change="(value) => handleColumnChange('name', value)"
                    :disabled="true"
                  >
                    Name
                  </ApolloCheckbox>
                </div>
                <div class="column-option">
                  <ApolloCheckbox
                    :model-value="visibleColumns.date"
                    @change="(value) => handleColumnChange('date', value)"
                    :disabled="true"
                  >
                    Date
                  </ApolloCheckbox>
                </div>
              </div>
              <div class="dropdown-section">
                <h4>Optional Columns</h4>
                <div class="column-option">
                  <apollo-checkbox
                    :model-value="visibleColumns.source"
                    @change="(value) => handleColumnChange('source', value)"
                    data-testid="source-column-checkbox"
                  >
                    Source
                  </apollo-checkbox>
                </div>
                <div class="column-option">
                  <apollo-checkbox
                    :model-value="visibleColumns.emailSubscribed"
                    @change="
                      (value) => handleColumnChange('emailSubscribed', value)
                    "
                  >
                    Email Subscribed
                  </apollo-checkbox>
                </div>
                <div class="column-option">
                  <apollo-checkbox
                    :model-value="visibleColumns.smsSubscribed"
                    @change="
                      (value) => handleColumnChange('smsSubscribed', value)
                    "
                  >
                    SMS Subscribed
                  </apollo-checkbox>
                </div>
                <div class="column-option">
                  <apollo-checkbox
                    :model-value="visibleColumns.addedBy"
                    @change="(value) => handleColumnChange('addedBy', value)"
                  >
                    Added By
                  </apollo-checkbox>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Show empty search results if no data found for search query -->
      <div v-if="!hasTableData && query" class="empty-search-results">
        <div class="empty-state-content">
          <h4>No contacts found</h4>
          <p>No contacts match your search criteria "{{ query }}"</p>
        </div>
      </div>

      <!-- Show table container only when we have data to display -->
      <div v-else class="table-container">
        <SegmentsTableSnackbar
          v-if="selectedContacts.length || selectAllValid"
          :selectedContacts="selectedContacts"
          :selectAllReal="selectAllValid"
          :totalContacts="contact_list.total"
          @unselectAll="handleUnselectAll"
          @addToCampaign="openCampaignSlideout"
          @tagManagement="handleTagManagement"
          @subscriptionManagement="handleSubscriptionAction"
          @removeSelected="removeContacts"
        />
        <SegmentsTableSelectAll
          v-if="selectAllValid || isCurrentPageFullySelected"
          :selectedOnPage="selectedContacts.length"
          :totalContacts="contact_list.total"
          :selectedEverything="selectAllValid"
          :loading="loadingSelectAll"
          @selectEverything="onselectEverything"
          @unselectEverything="onUnselectEverything"
        />
        <SegmentsContactsTable
          :key="tableKey"
          :tableData="paginatedTableData"
          :selectAll="select_all"
          :selectAllReal="selectAllValid"
          :totalContacts="contact_list.total"
          :visibleColumns="visibleColumns"
          @toggle-contact="toggleContact"
          @select-all-toggle="selectAll"
          @select-all-real="(val) => (selectAllValid = val)"
          @unselect-all="handleUnselectAll"
          :isLoading="isOverviewLoading || isTableLoading"
        />
      </div>
      <div class="pagination-container" v-if="hasTableData">
        <div class="pagiPerCountText">
          <span style="font-weight: 400">Rows Per Page:</span>
          <div
            class="pageCountWithIcon"
            :class="{ open: rowsPerPageDropdownOpen }"
            @click="toggleRowsPerPageDropdown"
            v-click-away="closeRowsPerPageDropdown"
          >
            <span style="font-weight: 500">{{ rowsPerPage }}</span>
            <xpl-icon icon="chevron-down" size="16px"></xpl-icon>
            <div v-if="rowsPerPageDropdownOpen" class="rows-per-page-dropdown">
              <div
                v-for="option in availableRowsPerPageOptions"
                :key="option"
                class="dropdown-option"
                :class="{ active: option === rowsPerPage }"
                @click.stop="selectRowsPerPage(option)"
              >
                {{ option }}
              </div>
            </div>
          </div>
        </div>
        <div class="custom-pagination" v-if="contact_list.contacts">
          <div class="pagination-box">
            <div class="arrow left" @click="previousPage()">
              <ApolloIcon icon="arrow-left" />
            </div>
            <div class="page-info">
              {{ contact_list.contacts.current_page || 1 }} of
              {{ contact_list.contacts.last_page || 1 }}
            </div>
            <div class="arrow right" @click="nextPage()">
              <ApolloIcon icon="arrow-right" />
            </div>
          </div>
        </div>
      </div>
      <!-- Modals and Toasts for new design -->
      <ManageTagsModal
        v-if="showManageTagsModal"
        :is-open="showManageTagsModal"
        :action="currentTagAction"
        :selected-count="
          selectAllValid ? contact_list.total : selectedContacts.length
        "
        :contacts="selectedContacts"
        :all-contacts="selectAllValid"
        :contact-list-id="contact_list.id"
        @confirmTag="confirmTagManagement"
        @cancelTag="showManageTagsModal = false"
      />
      <AddToCampaignSlideout
        v-if="campaign_dropdown"
        :isOpen="addToCampaignSlideoutOpen"
        :contacts="selectedContacts"
        :allContacts="selectAllValid"
        :contactListId="contact_list.id"
        :totalContacts="contact_list.total"
        :key="campaignSlideoutKey"
        @clearSelection="handleClearSelection"
        @addToCampaignSuccess="onAddToCampaignSuccess"
        @addToCampaignError="onAddToCampaignError"
        @close="addToCampaignSlideoutOpen = false"
      />
      <EmailOptInModal
        v-if="emailOptInModalOpen"
        :is-open="emailOptInModalOpen"
        :selected-count="selectedContacts.length"
        :action="emailOptInAction"
        :is-loading="emailOptInLoading"
        @confirmEmailOptIn="onEmailOptInConfirm"
        @cancelEmailOptIn="onEmailOptInCancel"
      />
      <RemoveSelectedContactsModal
        v-if="showRemoveModal"
        :is-open="showRemoveModal"
        :selected-count="selectedContacts.length"
        @confirmRemove="confirmRemoveContacts"
        @cancelRemove="showRemoveModal = false"
      />
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import XplSearch from '../../lib/XplSearch.vue';
import SegmentsTableSnackbar from './SegmentsTableSnackbar.vue';
import SegmentsTableSelectAll from './SegmentsTableSelectAll.vue';
import SegmentsContactsTable from './SegmentsContactsTable.vue';
import ManageTagsModal from './ManageTagsModal.vue';
import AddToCampaignSlideout from './AddToCampaignSlideout.vue';
import EmailOptInModal from './EmailOptInModal.vue';
import RemoveSelectedContactsModal from './RemoveSelectedContactsModal.vue';
import { useToast } from '@/utils/useToast';
import { useSegmentOverviewLoading } from '@/utils/useSegmentOverviewLoading';
import * as api from '@/api';

import NoContactsFound from './NoContactsFound.vue';
import SyncedSegments from './SyncedSegments.vue';
import store from '@/store';
const props = defineProps({
  segment: { type: Object, required: true },
  onRefreshSegment: { type: Function, default: () => {} },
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
const { addToast } = useToast();
const { isLoading: isOverviewLoading, withLoading } =
  useSegmentOverviewLoading();
// --- State ---
const contact_list = ref({
  id: props.segment.id,
  total: 0,
  contacts: { data: [], current_page: 1, last_page: 1 },
});
const query = ref('');
const select_all = ref(false);
const selectAllValid = ref(false);
const loadingSelectAll = ref(false);
const isTableLoading = ref(false);
const columnVisibilityOpen = ref(false);
const rowsPerPage = ref(10);
const rowsPerPageDropdownOpen = ref(false);
const rowsPerPageOptions = [10, 20, 30, 40, 50];
const tableKey = ref(0);
const campaign_dropdown = ref(false);
const addToCampaignSlideoutOpen = ref(false);
const campaignSlideoutKey = ref(0);
const showManageTagsModal = ref(false);
const currentTagAction = ref('');
const showRemoveModal = ref(false);
const emailOptInModalOpen = ref(false);
const emailOptInAction = ref('');
const emailOptInLoading = ref(false);
const visibleColumns = ref({
  email: true,
  name: true,
  date: true,
  source: false,
  emailSubscribed: false,
  smsSubscribed: false,
  addedBy: false,
});

// --- LocalStorage Persistence ---
function loadColumnPreferences() {
  try {
    const storedColumns = localStorage.getItem('contactListColumns');
    if (storedColumns) {
      const parsedColumns = JSON.parse(storedColumns);
      visibleColumns.value = {
        email: true,
        name: true,
        date: true,
        source: false,
        emailSubscribed: false,
        smsSubscribed: false,
        addedBy: false,
        ...parsedColumns,
      };
    } else {
      saveColumnPreferences();
    }
    // Load rows per page preference
    const storedRowsPerPage = localStorage.getItem('contactListRowsPerPage');
    if (storedRowsPerPage) {
      const parsedRowsPerPage = parseInt(storedRowsPerPage, 10);
      if (rowsPerPageOptions.includes(parsedRowsPerPage)) {
        rowsPerPage.value = parsedRowsPerPage;
      } else {
        rowsPerPage.value = 10;
        localStorage.setItem('contactListRowsPerPage', '10');
      }
    }
  } catch {
    visibleColumns.value = {
      email: true,
      name: true,
      date: true,
      source: false,
      emailSubscribed: false,
      smsSubscribed: false,
      addedBy: false,
    };
    rowsPerPage.value = 10;
  }
}
function saveColumnPreferences() {
  try {
    localStorage.setItem(
      'contactListColumns',
      JSON.stringify(visibleColumns.value)
    );
  } catch {
    // ignore
  }
}
function saveRowsPerPagePreference(val) {
  try {
    localStorage.setItem('contactListRowsPerPage', val.toString());
  } catch {
    // ignore
  }
}
// --- Fetch contacts ---
async function fetchContactListContacts(
  page = 0,
  removedCount = 0,
  { skipOverviewLoading = false } = {}
) {
  if (
    removedCount > 0 &&
    contact_list.value &&
    typeof contact_list.value.total === 'number'
  ) {
    contact_list.value.total = Math.max(
      0,
      contact_list.value.total - removedCount
    );
  }
  const loadContacts = async () => {
    try {
      const response = await api.getContactListContacts(
        props.segment.uuid,
        page,
        query.value,
        rowsPerPage.value
      );
      contact_list.value.contacts = response.contacts;
      contact_list.value.total = response.contacts?.total || 0;
      // Always initialize 'selected' property for reactivity
      if (contact_list.value.contacts && contact_list.value.contacts.data) {
        contact_list.value.contacts.data.forEach((contact) => {
          if (typeof contact.selected === 'undefined') {
            contact.selected = !!selectAllValid.value;
          } else if (selectAllValid.value) {
            contact.selected = true;
          } else if (!selectAllValid.value) {
            contact.selected = false;
          }
        });
        // Force reactivity by creating new array reference
        contact_list.value.contacts.data = [
          ...contact_list.value.contacts.data,
        ];
      }
      tableKey.value += 1;
    } catch (err) {
      addToast({ variant: 'error', title: err });
    }
  };

  if (skipOverviewLoading) {
    return loadContacts();
  }

  return withLoading(loadContacts);
}
// Polling functions for segment sync

onMounted(() => {
  loadColumnPreferences();
  fetchContactListContacts();
});
watch(query, () => {
  fetchContactListContacts();
  columnVisibilityOpen.value = false;
});

// Watch for segment changes and refetch contacts
watch(
  () => props.segment?.total,
  (newSegment) => {
    if (newSegment != null) {
      handleUnselectAll();
      // Refetch contacts for the updated segment
      fetchContactListContacts();
    }
  },
  { deep: true }
);
// --- Computed ---
const paginatedTableData = computed(() => {
  if (contact_list.value.contacts && contact_list.value.contacts.data) {
    const allData = contact_list.value.contacts.data;
    if (
      allData.length <= rowsPerPage.value ||
      allData.length === rowsPerPage.value
    ) {
      return allData;
    }
    return allData.slice(0, rowsPerPage.value);
  }
  return [];
});
const availableRowsPerPageOptions = computed(() => {
  const totalItems = contact_list.value.total || 0;
  return rowsPerPageOptions.filter(
    (option) => option === 10 || option <= totalItems
  );
});
const selectedContacts = computed(() => {
  if (
    contact_list.value &&
    contact_list.value.contacts &&
    contact_list.value.contacts.data
  ) {
    return contact_list.value.contacts.data.filter((c) => c.selected === true);
  }
  return [];
});
const isCurrentPageFullySelected = computed(() => {
  if (!paginatedTableData.value.length) return false;
  return (
    selectedContacts.value.length > 0 &&
    selectedContacts.value.length === paginatedTableData.value.length
  );
});
const hasTableData = computed(() => paginatedTableData.value.length > 0);

const showSyncedTable = computed(() => {
  return (
    (props.segment.number_of_synced_child_segments || 0) > 0 &&
    store.getters?.hqAdminPermission
  );
});
const showEmptyContactState = computed(() => {
  return (
    contact_list.value.total === 0 &&
    !(props.segment.number_of_synced_child_segments || 0)
  );
});

function openVisibility() {
  if (!hasTableData.value) return;
  columnVisibilityOpen.value = !columnVisibilityOpen.value;
}
function closeColumnVisibility() {
  columnVisibilityOpen.value = false;
}
function handleColumnChange(columnName, value) {
  visibleColumns.value[columnName] = value;
  saveColumnPreferences();
}
function toggleRowsPerPageDropdown() {
  rowsPerPageDropdownOpen.value = !rowsPerPageDropdownOpen.value;
}
function closeRowsPerPageDropdown() {
  rowsPerPageDropdownOpen.value = false;
}
function selectRowsPerPage(option) {
  rowsPerPage.value = option;
  saveRowsPerPagePreference(option);
  rowsPerPageDropdownOpen.value = false;
  fetchContactListContacts(0);
}
function previousPage() {
  if (!contact_list.value.contacts) return;
  if (contact_list.value.contacts.current_page === 1) return;
  if (!contact_list.value.contacts.prev_page_url) return;

  const page = contact_list.value.contacts.prev_page_url.split('=')[1];
  fetchContactListContacts(page);
}
function nextPage() {
  if (!contact_list.value.contacts) return;
  if (
    contact_list.value.contacts.current_page ===
    contact_list.value.contacts.last_page
  )
    return;
  if (!contact_list.value.contacts.next_page_url) return;

  const page = contact_list.value.contacts.next_page_url.split('=')[1];
  fetchContactListContacts(page);
}
function selectAll() {
  if (selectAllValid.value) {
    handleUnselectAll();
    return;
  }

  const allSelected = paginatedTableData.value.every((c) => c.selected);
  paginatedTableData.value.forEach((c) => {
    c.selected = !allSelected;
  });
  if (contact_list.value.contacts && contact_list.value.contacts.data) {
    contact_list.value.contacts.data = [...contact_list.value.contacts.data];
  }
  select_all.value = !allSelected;
  tableKey.value++;
}
function toggleContact(contact) {
  // Find the contact in the main data array by id/uuid and toggle selected
  const key = contact.id || contact.uuid;
  const arr = contact_list.value.contacts?.data || [];
  const idx = arr.findIndex(
    (c) => (c.id && c.id === key) || (c.uuid && c.uuid === key)
  );
  if (idx !== -1) {
    arr[idx].selected = !arr[idx].selected;
    contact_list.value.contacts.data = [...arr];
  }
  selectAllValid.value = false;
  select_all.value = false;
}
function handleUnselectAll() {
  // Clear all selection flags first
  selectAllValid.value = false;
  select_all.value = false;

  // Clear individual contact selections
  if (contact_list.value.contacts && contact_list.value.contacts.data) {
    contact_list.value.contacts.data.forEach((contact) => {
      contact.selected = false;
    });
    // Force reactivity by creating new array reference
    contact_list.value.contacts.data = [...contact_list.value.contacts.data];
  }

  // Force table re-render to ensure UI updates
  tableKey.value++;
}
function handleTagManagement(action) {
  currentTagAction.value = action;
  showManageTagsModal.value = true;
}
function confirmTagManagement(result) {
  showManageTagsModal.value = false;
  currentTagAction.value = '';
  if (result.message) {
    addToast({ variant: 'success', title: result.message });
    fetchContactListContacts();
    selectAllValid.value = false;
    select_all.value = false;
  } else if (result.error) {
    addToast({ variant: 'error', title: result.error });
  }
}
function openCampaignSlideout() {
  campaignSlideoutKey.value += 1;
  campaign_dropdown.value = true;
  addToCampaignSlideoutOpen.value = true;
}
function handleClearSelection() {
  handleUnselectAll();
}
function onAddToCampaignSuccess(result) {
  addToast({ variant: 'success', title: result.message });
  fetchContactListContacts();
  addToCampaignSlideoutOpen.value = false;
}
function onAddToCampaignError(result) {
  addToast({ variant: 'warning', title: result.message });
}
function onselectEverything() {
  loadingSelectAll.value = true;
  setTimeout(() => {
    selectAllValid.value = true;
    loadingSelectAll.value = false;
  }, 800);
}
function onUnselectEverything() {
  selectAllValid.value = false;
  select_all.value = false;

  if (contact_list.value.contacts && contact_list.value.contacts.data) {
    contact_list.value.contacts.data.forEach((contact) => {
      contact.selected = false;
    });
    contact_list.value.contacts.data = [...contact_list.value.contacts.data];
  }

  // Force table re-render to ensure UI updates
  tableKey.value++;
}
function handleSubscriptionAction(action) {
  emailOptInAction.value = action;
  emailOptInModalOpen.value = true;
}
async function onEmailOptInConfirm() {
  emailOptInLoading.value = true;
  isTableLoading.value = true;
  emailOptInModalOpen.value = false;
  const action = emailOptInAction.value;
  emailOptInAction.value = '';
  try {
    let payload;
    if (selectAllValid.value) {
      payload = {
        all_contacts: true,
        contact_ids: '',
      };
    } else {
      payload = {
        all_contacts: false,
        contact_ids: selectedContacts.value.map((c) => c.id).join(','),
      };
    }
    if (action === 'subscribe') {
      await api.subscribeContacts(payload);
      addToast({
        variant: 'success',
        title: `Selected ${selectedContacts.value.length} Contact${selectedContacts.value.length === 1 ? '' : 's'} Subscribed Successfully.`,
      });
    } else if (action === 'unsubscribe') {
      await api.unsubscribeContacts(payload);
      addToast({
        variant: 'success',
        title: `Selected ${selectedContacts.value.length} Contact${selectedContacts.value.length === 1 ? '' : 's'} Unsubscribed Successfully.`,
      });
    }
    await fetchContactListContacts(0, 0, { skipOverviewLoading: true });
    selectAllValid.value = false;
    select_all.value = false;
    props.onRefreshSegment();
  } catch {
    addToast({
      variant: 'warning',
      title: `Failed to ${action === 'subscribe' ? 'Subscribe' : 'Unsubscribe'} selected contacts!`,
    });
  } finally {
    emailOptInLoading.value = false;
    isTableLoading.value = false;
  }
}
function onEmailOptInCancel() {
  emailOptInModalOpen.value = false;
  emailOptInAction.value = '';
  emailOptInLoading.value = false;
}
function removeContacts() {
  showRemoveModal.value = true;
}
async function confirmRemoveContacts() {
  showRemoveModal.value = false;
  try {
    let payload;
    if (selectAllValid.value) {
      payload = {
        all_contacts: true,
        contact_ids: '',
      };
    } else {
      payload = {
        all_contacts: false,
        contact_ids: selectedContacts.value.map((c) => c.id).join(','),
      };
    }
    await api.removeContactsFromList(props.segment.id, payload); // <-- use id for removal
    addToast({
      variant: 'success',
      title: `Selected ${selectedContacts.value.length} Contact${selectedContacts.value.length === 1 ? '' : 's'} Removed Successfully.`,
    });
    fetchContactListContacts(0, selectedContacts.value.length);
    handleUnselectAll();
    // Refresh segment stats
    props.onRefreshSegment();
  } catch {
    addToast({
      variant: 'warning',
      title: `Failed to Remove selected contacts!`,
    });
  }
}
</script>

<style lang="scss" scoped>
.newSegmentV2Tcontainer {
  margin-top: 1rem;
}
.searchContainer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  margin-bottom: 1rem;
}
.buttonGroup {
  display: flex;
  gap: 0.5rem;
}
.column-visibility-container {
  position: relative;
}
.column-visibility-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  background: white;
  border: 1px solid #e1e2e8;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  padding: 1rem;
  min-width: 250px;
  z-index: 1000;
  margin-top: 0.5rem;
}
.dropdown-section {
  margin-bottom: 1rem;
}
.dropdown-section:last-child {
  margin-bottom: 0;
}
.dropdown-section h4 {
  font-size: 0.875rem;
  font-weight: 600;
  color: #1d364b;
  margin: 0 0 0.5rem 0;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #f0f0f0;
}
.column-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.5rem;
  padding: 0.25rem 0;
}
.column-option:last-child {
  margin-bottom: 0;
}
.column-option .apollo-checkbox {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0;
}
.column-option .apollo-checkbox xpl-checkbox {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  flex-direction: row;
}
.column-option .apollo-checkbox xpl-checkbox label {
  font-size: 0.875rem;
  color: #617080;
  cursor: pointer;
  margin: 0;
  user-select: none;
  font-weight: normal;
  order: 1;
  flex: 1;
  text-align: left;
}
.column-option .apollo-checkbox xpl-checkbox input[type='checkbox'] {
  order: 2;
  margin: 0;
  margin-left: auto;
}
// Deep selectors for proper styling
::v-deep .column-option .apollo-checkbox xpl-checkbox {
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  width: 100% !important;
  flex-direction: row !important;
}
::v-deep .column-option .apollo-checkbox xpl-checkbox label {
  order: 1 !important;
  flex: 1 !important;
  text-align: left !important;
  margin-right: 1rem !important;
}
::v-deep .column-option .apollo-checkbox xpl-checkbox input[type='checkbox'],
::v-deep .column-option .apollo-checkbox xpl-checkbox .checkbox-input {
  order: 2 !important;
  margin: 0 !important;
  margin-left: auto !important;
}
.table-container {
  position: relative;
}
.pagination-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 2rem;
  flex-wrap: wrap;
}
.pagiPerCountText {
  display: flex;
  gap: 1rem;
  align-items: center;
}
.pageCountWithIcon {
  display: flex;
  align-items: center;
  position: relative;
  cursor: pointer;
  min-width: 3rem;
  justify-content: space-between;
}
.pageCountWithIcon.open xpl-icon {
  transform: rotate(180deg);
}
.rows-per-page-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: white;
  border: 1px solid #e1e2e8;
  border-top: none;
  border-radius: 0 0 4px 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  max-height: 200px;
  overflow-y: auto;
}
.dropdown-option {
  padding: 0.5rem;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.2s ease;
}
.dropdown-option:last-child {
  border-bottom: none;
}
.dropdown-option:hover {
  background-color: #f8f9fa;
}
.dropdown-option.active {
  background-color: #6923f4;
  color: white;
}
.dropdown-option.active:hover {
  background-color: #5a1ed8;
}
.custom-pagination {
  display: flex;
  justify-content: center;
}
.pagination-box {
  display: flex;
  align-items: center;
  border: 1px solid #d1d5db;
  border-radius: 9999px;
  overflow: hidden;
  background-color: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}
.arrow {
  padding: 0.75rem 1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  font-size: 1rem;
  color: #111827;
}
.arrow:hover {
  background-color: #f3f4f6;
}
.arrow.left {
  border-right: 1px solid #e5e7eb;
}
.arrow.right {
  border-left: 1px solid #e5e7eb;
}
.page-info {
  padding: 0.75rem 1.5rem;
  font-weight: 500;
  font-size: 1rem;
  color: #1f2937;
  white-space: nowrap;
}
.empty-search-results {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 3rem 1rem;
  min-height: 200px;
}
.empty-state-content {
  text-align: center;
  max-width: 400px;
}
.empty-state-content h4 {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1d364b;
  margin-bottom: 0.5rem;
}
.empty-state-content p {
  color: #617080;
  margin-bottom: 1.5rem;
  font-size: 0.875rem;
}
.empty-state-content button {
  margin-top: 0.5rem;
}
::v-deep .xpl-checkbox-radio-container input + label {
  margin-bottom: unset;
  margin-top: 5px;
}
</style>
