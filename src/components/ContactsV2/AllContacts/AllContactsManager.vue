<template>
  <div
    class="contacts-manager-container"
    :class="{ 'contacts-manager-container--legacy': !useBridgeHub }"
  >
    <!-- useBridgeHub legacy layout start: delete once Bridge is the only supported layout -->
    <template v-if="!useBridgeHub">
      <div class="contacts-banner contacts-banner--legacy">
        <div class="contacts-banner-header--legacy">
          <h1 class="xpl-text-title-1" data-testid="contacts-banner-title">
            All Contacts
          </h1>

          <div class="contacts-banner-actions--legacy">
            <ApolloButton
              variant="secondary"
              @click="router.push({ name: 'UnsubscribeContacts' })"
            >
              Unsubscribe Contacts
            </ApolloButton>
            <ApolloButton
              variant="primary"
              @click="router.push({ name: 'AddContacts' })"
            >
              Add Contacts
            </ApolloButton>
          </div>
        </div>

        <ApolloTabs v-model="activeTab">
          <ApolloTab target="active"> Active Contacts </ApolloTab>
          <ApolloTab target="archived"> Archived Contacts </ApolloTab>
        </ApolloTabs>
      </div>
    </template>
    <!-- useBridgeHub legacy layout end -->

    <template v-else>
      <div class="contacts-banner">
        <div class="contacts-banner-header">
          <h1 class="xpl-text-title-1" data-testid="contacts-banner-title">
            All Contacts
          </h1>

          <div class="contacts-banner-actions">
            <ApolloButton
              variant="secondary"
              @click="router.push({ name: 'UnsubscribeContacts' })"
            >
              Unsubscribe Contacts
            </ApolloButton>
            <ApolloButton
              variant="primary"
              @click="router.push({ name: 'AddContacts' })"
            >
              Add Contacts
            </ApolloButton>
          </div>
        </div>

        <div class="contacts-tabs">
          <ApolloTabs v-model="activeTab">
            <ApolloTab target="active"> Active Contacts </ApolloTab>
            <ApolloTab target="archived"> Archived Contacts </ApolloTab>
          </ApolloTabs>
        </div>
      </div>
    </template>

    <div
      :class="useBridgeHub ? 'contacts-content' : 'contacts-content--legacy'"
    >
      <div class="controls-bar">
        <XplSearch
          :placeholder="
            'Search for ' +
            (activeTab === 'active' ? 'active' : 'archived') +
            ' contacts'
          "
          v-model="searchQuery"
          width="34.24rem"
        />
        <div>
          <span class="xpl-text-body">
            <xpl-skeleton
              v-if="loadingContacts"
              shape="rectangle"
            ></xpl-skeleton>
            <template v-else>
              {{ totalContacts.toLocaleString() }} Contacts
            </template>
          </span>
        </div>
      </div>
      <div class="filters">
        <ContactsManagerActions
          :contactsFilter="contactsFilter"
          @update:contactsFilter="contactsFilter = $event"
          :optionalColumns="optionalColumns"
          @update:optionalColumns="optionalColumns = $event"
          :loadingContacts="loadingContacts"
        />
      </div>
      <div>
        <AllContactsSnackbar
          ref="snackbarRef"
          :selectedContacts="selectedContacts"
          :selectedEverything="selectedEverything"
          @unselectAll="onSelectAllRows(false)"
          :refreshCallback="contactsFetcher"
          :totalContacts="totalContacts"
          :isArchived="contactsFilter === 'archived'"
          @pollingStatusChange="onPollingStatusChange"
          @stopPolling="onStopPolling"
        />
        <SelectAllContacts
          v-if="shouldShowSelectAllPanel || selectedEverything"
          :selectedEverything="selectedEverything"
          @update:selectedEverything="onSelectAllRows"
          :totalContacts="totalContacts"
          :selectedOnPage="tableData.length"
        />
        <PollingProgress
          v-if="isPolling"
          :status="unarchivePollingStatus"
          item-label="contacts"
          operation-label="unarchived"
          :in-progress-message="pollingMessage"
          :enable-close="!isPollingWithSelectedContacts"
          @close="handleStopPolling"
        />
        <div :class="{ 'table-disabled': isPollingWithSelectedContacts }">
          <AllContactsTable
            :tableData="tableData"
            :rowSelectModel="selectedContacts"
            @rowSelect="toggleContactSelect"
            :selectedEverything="selectedEverything"
            :optionalColumns="optionalColumns"
            :isLoading="loadingContacts && !isPolling"
            :isArchived="contactsFilter === 'archived'"
            @sortChange="(appliedSort) => (sortDirection = appliedSort.order)"
          />
        </div>
      </div>
      <div class="bottom-controls">
        <ApolloPagination
          v-if="totalContacts > rowsPerPage"
          :totalItems="totalContacts"
          :rowsPerPage="rowsPerPage"
          :currentPage="currentPage"
          @pageChange="currentPage = $event"
          :withPageControl="true"
          rowsPerPageOptions="5, 10, 25, 50, 100"
          @rowsPerPageChange="rowsPerPage = $event"
        />
      </div>
    </div>
  </div>
</template>
<script setup>
import XplSearch from '@/components/lib/XplSearch.vue';
import AllContactsTable from './AllContactsTable.vue';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';
import PollingProgress from '@/components/lib/PollingProgress.vue';
import { computed, ref, watch, inject } from 'vue';
import { getContacts } from '@/api/contacts.api';
import SelectAllContacts from './SelectAllContacts.vue';
import ContactsManagerActions from './ContactsManagerActions.vue';
import AllContactsSnackbar from './AllContactsSnackbar.vue';
import ApolloTab from '@/components/lib/ApolloTab.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import store from '@/store';
import { useRouter } from '@/utils/vue3-upgrade';
import { captureException } from '@sentry/vue';
const router = useRouter();

const useBridgeHub = computed(() => store.getters.featureFlags.useBridgeHub);

// the search query, for the contact name
const searchQuery = ref('');
// currently active page
const currentPage = ref(1);
// the table data for current page
const tableData = ref([]);
// this is the count for total contacts, for calculating page count
const totalContacts = ref(0);
// when the contactsFetcher is running, we want to show loading spinner
const loadingContacts = ref(false);
// currently selected contact rows
const selectedContacts = ref({});
// contacts filters
const contactsFilter = ref();
// rows per page for pagination
const rowsPerPage = ref(25);
// sort direction (fixed on email prop)
const sortDirection = ref(null);

const selectedEverything = ref(false);
const optionalColumns = ref([]);
const { addToast } = inject('toastService');

const activeTab = ref('active');

watch(activeTab, (tab) => {
  if (tab === 'archived') {
    contactsFilter.value = 'archived';
    if (!optionalColumns.value.includes('date')) {
      optionalColumns.value = [...optionalColumns.value, 'date'];
    }
  } else if (contactsFilter.value === 'archived') {
    contactsFilter.value = null;
  }
});

watch(contactsFilter, (filter) => {
  if (filter === 'archived') {
    activeTab.value = 'archived';
  } else if (activeTab.value === 'archived') {
    activeTab.value = 'active';
  }
});

// Polling state for unarchive progress
const snackbarRef = ref(null);
const unarchivePollingStatus = ref(null);
const isPollingWithSelectedContacts = ref(false);
const unarchivingContactIds = ref([]);

/**
 * Computed property to check if polling is active
 */
const isPolling = computed(() => {
  return !!(
    unarchivePollingStatus.value &&
    unarchivePollingStatus.value.total?.length > 0
  );
});

/**
 * Polling progress message
 */
const pollingMessage = computed(() => {
  if (isPollingWithSelectedContacts.value) {
    return 'Unarchiving selected contacts in progress.';
  }
  return 'Unarchiving contacts in progress. Some contacts may still be unarchived.';
});

/**
 * Handle polling status change from AllContactsSnackbar
 */
const onPollingStatusChange = ({
  status,
  isPollingWithSelectedContacts: isPollingSelected,
  unarchivingContactIds: contactIds = [],
}) => {
  unarchivePollingStatus.value = status;
  isPollingWithSelectedContacts.value = isPollingSelected;
  unarchivingContactIds.value = contactIds;

  // When polling starts with selected contacts, update selectedContacts to only include those being unarchived
  if (isPollingSelected && contactIds.length > 0) {
    const newSelectedContacts = {};
    contactIds.forEach((id) => {
      newSelectedContacts[id] = true;
    });
    selectedContacts.value = newSelectedContacts;
    selectedEverything.value = false;
  }
};

/**
 * Handle stop polling from AllContactsSnackbar
 */
const onStopPolling = () => {
  unarchivePollingStatus.value = null;
  isPollingWithSelectedContacts.value = false;
  unarchivingContactIds.value = [];
};

/**
 * Handle stop polling from PollingProgress close button
 */
const handleStopPolling = () => {
  if (snackbarRef.value) {
    snackbarRef.value.stopPolling();
  }
  onStopPolling();
};

/**
 * Toggle account selection (table row)
 * @param { Array.<number> } contactIds
 * @param {boolean} selected
 */
const toggleContactSelect = (contactIds, selected) => {
  const selectedRows = { ...selectedContacts.value };
  if (selected)
    contactIds.forEach((accountId) => (selectedRows[accountId] = true));
  else contactIds.forEach((accountId) => delete selectedRows[accountId]);
  selectedContacts.value = selectedRows;
};

const onSelectAllRows = (selectedAll) => {
  selectedEverything.value = selectedAll;
  if (!selectedAll) selectedContacts.value = {};
};

/**
 * If all the accounts on the current page are selected,
 * show button to select all accounts (literally all, not just on the current page)
 */
const shouldShowSelectAllPanel = computed(
  () =>
    totalContacts.value > tableData.value.length &&
    tableData.value.every((row) => selectedContacts.value[row.id])
);

/**
 * A reusable method for initial load and re-evaluation/refresh/filtering of available contacts
 */
const contactsFetcher = computed(() => {
  return async (showLoading = true) => {
    if (showLoading) {
      loadingContacts.value = true;
    }
    const params = {
      page: currentPage.value,
      query: searchQuery.value || undefined,
      per_page: rowsPerPage.value,
      filter: contactsFilter.value || 'all',
      sort: sortDirection.value ? `email-${sortDirection.value}` : undefined,
    };
    try {
      const { contacts } = await getContacts(params);
      totalContacts.value = contacts.total;
      tableData.value = contacts.data;
    } catch (err) {
      captureException(err, {
        tags: {
          feature: 'all-contacts',
          flow: 'list-fetch',
        },
      });
      addToast({
        title: 'Error Fetching Contacts',
        caption: err,
        variant: 'warning',
      });
    } finally {
      loadingContacts.value = false;
    }
  };
});

// whenever search query changes, reset the active page to 1
watch(
  [searchQuery, contactsFilter, rowsPerPage, sortDirection],
  () => (currentPage.value = 1)
);

// reset selected contacts when filter changes
watch([contactsFilter], () => {
  selectedContacts.value = {};
  selectedEverything.value = false;
});

// if the searchQuery or currentPage or contactsFilter changes, re-evaluate
watch(
  [searchQuery, contactsFilter, currentPage, rowsPerPage, sortDirection],
  contactsFetcher.value,
  {
    immediate: true,
  }
);
</script>
<style lang="scss" scoped>
.contacts-manager-container {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 0;
}

/* useBridgeHub legacy layout start: delete once Bridge is the only supported layout */
.contacts-manager-container--legacy {
  gap: 1.25rem;
  padding: 2.5rem 2rem;
}

.contacts-banner--legacy {
  padding-bottom: 0.5rem;

  .xpl-text-title-1 {
    font-size: 2rem;
    font-weight: 600;
  }
  .xpl-text-body xpl-skeleton {
    display: block;
    width: 10rem;
    height: 1.2rem;
  }
}

.contacts-banner-header--legacy {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.contacts-banner-actions--legacy {
  display: flex;
  gap: 1rem;
}
/* useBridgeHub legacy layout end */

.contacts-banner {
  padding: 2.5rem 2.5rem 0;

  .xpl-text-title-1 {
    font-size: 2rem;
    font-weight: 600;
  }
  .xpl-text-body xpl-skeleton {
    display: block;
    width: 10rem;
    height: 1.2rem;
  }
}

.contacts-banner-header {
  align-items: center;
  display: flex;
  gap: 1rem;
  justify-content: space-between;
  margin-bottom: 1.5rem;
}

.contacts-banner-actions {
  display: flex;
  gap: 1rem;
}

.contacts-tabs {
  width: 100%;
}

/* useBridgeHub legacy layout start: delete once Bridge is the only supported layout */
.contacts-content--legacy {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
/* useBridgeHub legacy layout end */

.contacts-content {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 1.25rem 2.5rem 2.5rem;
}
.controls-bar {
  align-items: center;
  display: flex;
  justify-content: space-between;
}

.bottom-controls {
  padding: 0.75rem 0;
}

.table-disabled {
  pointer-events: none;
  opacity: 0.6;
}

:deep(.xpl-pagination__page-select) {
  min-width: 7rem;
}
</style>
