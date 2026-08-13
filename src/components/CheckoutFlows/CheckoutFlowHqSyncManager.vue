<template>
  <div checkout-flow-hq-sync-manager>
    <HqSyncProgress
      data-test-hq-sync-progress
      v-if="syncStatus"
      :syncStatus="syncStatus"
    />
    <div class="controls-bar">
      <XplSearch
        placeholder="Search Accounts"
        v-model="searchQuery"
        width="34.24rem"
      />
      <!-- filters are not part of phase 1 -->
      <div class="filters" style="display: none">
        <ApolloSelect
          placeholder="Filter"
          :choices="[{ label: 'not defined yet', value: '-' }]"
          style="min-width: 190px"
        />
      </div>
    </div>
    <HqSyncSnackbar
      data-test-hq-sync-snackbar
      v-if="Object.keys(selectedAccounts).length"
      :selectedAccounts="selectedAccounts"
      @unselectAll="selectedAccounts = {}"
      @updateAll="updateAllAccounts"
      @syncAll="syncAllAccounts"
      :disablePublishOption="filterEverything"
      :disableAccessOption="filterAccess"
      :disabledUnpublish="shouldUnbpublish"
    />
    <HqSyncSelectAll
      v-if="selectEverything"
      @selectAccounts="(accounts) => toggleAccountSelect(accounts, true)"
      :selectedEverything="
        totalAccounts === Object.keys(selectedAccounts).length
      "
      :totalAccounts="totalAccounts"
      :selectedOnPage="tableData.length"
    />
    <div class="bb-container" v-loading="loadingAccounts">
      <HqSyncTable
        :tableData="tableData"
        :checkoutFlowId="hqCheckoutFlow.id"
        :rowSelectModel="selectedAccounts"
        :refreshCallback="childAccountsFetcher"
        @rowSelect="toggleAccountSelect"
      />
    </div>
    <div class="bottom-controls">
      <XplPagination
        v-if="totalAccounts > PER_PAGE"
        :perPage="PER_PAGE"
        :size="totalAccounts"
        v-model="currentPage"
      />
    </div>
  </div>
</template>
<script setup>
import { CheckoutFlowsAPI } from '@/api';
import XplPagination from '@/components/lib/XplPagination.vue';
import XplSearch from '@/components/lib/XplSearch.vue';
import HqSyncSnackbar from '@/components/Forms/Form/HqSyncManager/HqSyncSnackbar.vue';
import HqSyncSelectAll from '@/components/Forms/Form/HqSyncManager/HqSyncSelectAll.vue';
import HqSyncTable from './HqSyncManager/CheckoutFlowHqSyncTable.vue';
import HqSyncProgress from '@/components/Forms/Form/HqSyncManager/HqSyncProgress.vue';
import { computed, getCurrentInstance, ref, watch } from 'vue';

const PER_PAGE = 10;

const props = defineProps(['hqCheckoutFlow']);

const { proxy: app } = getCurrentInstance();

// the search query, for the account name
const searchQuery = ref('');
// currently active page
const currentPage = ref(1);
// the table data for current page
const tableData = ref([]);
// this is the count for total accounts, for calculating page count
const totalAccounts = ref(0);
// when the fetchChildAccounts is running, we want to show loading spinner
const loadingAccounts = ref(false);
// currently selected account rows
const selectedAccounts = ref({});
// sync status for builk operation (> 1 accounts)
const syncStatus = ref(null);

/**
 * Toggle account selection (table row)
 * @param { Array.<number> } accountIds
 * @param {boolean} selected
 */
const toggleAccountSelect = (accountIds, selected) => {
  const selectedRows = { ...selectedAccounts.value };
  if (selected)
    accountIds.forEach((accountId) => (selectedRows[accountId] = true));
  else accountIds.forEach((accountId) => delete selectedRows[accountId]);
  selectedAccounts.value = selectedRows;
};

/**
 * Starts polling sync prgress when a trackingId is provided
 * polls with an interval of 1 second for first 5 tries and later with an interval of 5 seconds.
 * @param { string | number } trackingId
 */
const startPollingSyncProgress = async (trackingId) => {
  const waitFor = (time) => new Promise((resolve) => setTimeout(resolve, time));
  try {
    for (let tryCount = 1; tryCount < totalAccounts.value; tryCount++) {
      syncStatus.value =
        await CheckoutFlowsAPI.HqSyncMgmt.getSyncStatus(trackingId);
      if (syncStatus.value.completed_at) return;
      await waitFor(tryCount < 6 ? 1000 : 5000);
    }
  } catch {
    return;
  } finally {
    childAccountsFetcher.value();
  }
};

/**
 * Sync the hqCheckoutFlow into all the selected child accounts
 */
const syncAllAccounts = () => updateAllAccounts({ sync: true });

/**
 * Update all selected accounts for their sync, status or access level
 * @param {{ sync?: boolean, status?: boolean, access?: 'STANDARD' | 'READ_ONLY'}} payload
 */
const updateAllAccounts = async (payload) => {
  if (totalAccounts.value === Object.keys(selectedAccounts.value).length) {
    app.$message({
      type: 'warning',
      message:
        'Only Accounts which has some product will be updated all others will be ignored',
    });
  }
  loadingAccounts.value = true;
  const { status, access, sync = false } = payload;
  const selectedAccountIds = Object.keys(selectedAccounts.value);
  try {
    const response = await CheckoutFlowsAPI.HqSyncMgmt.syncChildAccounts(
      props.hqCheckoutFlow.id,
      selectedAccountIds,
      { published: status, access, sync }
    );
    selectedAccounts.value = {};
    // if there are more than one accounts selected, the operation is async,
    // and should return us a tracking-id, to short poll the sync status
    if (selectedAccountIds.length > 1 && response.request_tracking_id)
      startPollingSyncProgress(response.request_tracking_id);
    // for single account, the operation is immediate, so we re-evalute
    else {
      app.$message({
        type: 'success',
        message:
          'The checkout flow has been successfully synced to the child account',
      });
      await childAccountsFetcher.value();
    }
  } catch (error) {
    app.$message({ type: 'error', message: error });
  } finally {
    loadingAccounts.value = false;
  }
};

/**
 * If all the accounts on the current page are selected,
 * show button to select all accounts (literally all, not just on the current page)
 */
const selectEverything = computed(
  () =>
    totalAccounts.value > tableData.value.length &&
    tableData.value.every((row) => selectedAccounts.value[row.account_id])
);

const filterEverything = computed(() => {
  if (totalAccounts.value === Object.keys(selectedAccounts.value).length) {
    return false;
  }
  let bb = tableData.value.filter(
    (row) => selectedAccounts.value[row.account_id] && row.settings?.product
  );
  if (bb.length < Object.keys(selectedAccounts.value).length) return true;
  return false;
});

const shouldUnbpublish = computed(() => {
  if (totalAccounts.value === Object.keys(selectedAccounts.value).length) {
    return false;
  }
  let bb = tableData.value.filter(
    (row) => selectedAccounts.value[row.account_id] && row.status
  );
  if (bb.length < Object.values(selectedAccounts.value).length) {
    return true;
  } else {
    return false;
  }
});

const filterAccess = computed(() => {
  if (totalAccounts.value === Object.keys(selectedAccounts.value).length) {
    return false;
  }
  let bb = tableData.value.filter(
    (row) => selectedAccounts.value[row.account_id] && row.checkoutflow_id
  );
  if (bb.length < Object.keys(selectedAccounts.value).length) return true;
  return false;
});

/**
 * A reusable method for initial load and re-evaluation/refresh of child accounts
 */
const childAccountsFetcher = computed(() => {
  return async (showLoading = true) => {
    if (showLoading) loadingAccounts.value = true;
    const payload = {
      page: currentPage.value,
      query: searchQuery.value || undefined,
      per_page: PER_PAGE,
    };
    try {
      const { accounts } = await CheckoutFlowsAPI.HqSyncMgmt.childAccounts(
        props.hqCheckoutFlow.id,
        payload
      );
      totalAccounts.value = accounts.total;
      tableData.value = accounts.data;
      loadingAccounts.value = false;
    } catch (error) {
      app.$message({ type: 'error', message: error });
    } finally {
      loadingAccounts.value = false;
    }
  };
});

// whenever search query changes, reset the active page to 1
watch(searchQuery, () => (currentPage.value = 1));

// if the searchQuery or currentPage changes, re-evaluate
watch([searchQuery, currentPage], childAccountsFetcher.value, {
  immediate: true,
});
</script>
<style scoped>
.controls-bar {
  align-items: center;
  display: flex;
  gap: 2rem;
  margin-bottom: 1rem;
}

.controls-bar .filters {
  margin-left: auto;
}

.bottom-controls {
  margin-top: 2rem;
}
</style>
