<template>
  <div v-if="!props.hqForm.deleted_at">
    <div class="controls-bar">
      <XplSearch
        placeholder="Search Accounts"
        v-model="searchQuery"
        width="34.24rem"
      />
      <!-- filters are not part of phase 1 -->
      <div class="filters" style="display: none">
        <ApolloSelect
          :choices="[{ label: 'not defined yet', value: '-' }]"
          placeholder="Filter"
          style="min-width: 190px"
        />
      </div>
    </div>
    <HqSyncSnackbar
      v-if="Object.keys(selectedAccounts).length"
      :selectedAccounts="selectedAccounts"
      @unselectAll="selectedAccounts = {}"
      @updateAll="updateAllAccounts"
      @syncAll="syncAllAccounts"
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
        :formId="hqForm.id"
        :rowSelectModel="selectedAccounts"
        :refreshCallback="childAccountsFetcher"
        :hasSyncedChildren="Boolean(hqForm.has_synced_children)"
        @rowSelect="toggleAccountSelect"
        @switch-account="handleSwitchAccount"
        :isWaiver="hqForm.waiver"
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
  <div v-else class="archived-wrapper">
    <h2>
      This {{ props.hqForm.waiver ? 'waiver' : 'form' }} has been archived.
    </h2>
    <p>Archived on {{ $filters.humanDateTime(props.hqForm.deleted_at) }}</p>
  </div>
</template>
<script setup>
import * as api from '@/api';
import { switchMembership } from '@/api';
import XplPagination from '@/components/lib/XplPagination.vue';
import XplSearch from '@/components/lib/XplSearch.vue';
import HqSyncSnackbar from '@/components/Forms/Form/HqSyncManager/HqSyncSnackbar.vue';
import HqSyncTable from '@/components/Forms/Form/HqSyncManager/HqSyncTable.vue';
import HqSyncSelectAll from './HqSyncManager/HqSyncSelectAll.vue';
import { computed, getCurrentInstance, ref, watch } from 'vue';
import { emitHostedWaiverUnblockAfterSync } from '@/utils/hostedWaiverSyncStatus';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';

const PER_PAGE = 10;

const props = defineProps(['hqForm']);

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
 * Sync the hqForm into all the selected child accounts
 */
const syncAllAccounts = async () => {
  loadingAccounts.value = true;
  const selectedAccountIds = Object.keys(selectedAccounts.value);
  try {
    if (app.$store.getters.featureFlags.archiveWaiver) {
      const archivedForms = await api.HqSyncMgmt.checkArchived(
        props.hqForm.id,
        selectedAccountIds
      );

      if (archivedForms && archivedForms.total_count > 0) {
        try {
          await app.$confirm(
            `Are you sure you want to proceed with syncing? There are archived ${props.hqForm.waiver ? 'waivers' : 'forms'} in the list, and they will be unarchived.`,
            'Warning',
            {
              confirmButtonText: 'Continue',
              cancelButtonText: 'Cancel',
              type: 'warning',
            }
          );
        } catch {
          loadingAccounts.value = false;
          return;
        }
      }
    }

    await api.HqSyncMgmt.syncChildAccountsBulk(
      props.hqForm.id,
      selectedAccountIds
    );
    if (!props.hqForm.has_synced_children) {
      emitHostedWaiverUnblockAfterSync();
    }
    app.$message({
      type: 'success',
      message:
        'Form will be synced in the selected accounts soon. Please check again in some time.',
    });
  } catch (error) {
    app.$message({ type: 'error', message: error });
  } finally {
    loadingAccounts.value = false;
  }
};

/**
 * Update all selected accounts for their sync status or access level
 * @param {{ status?: boolean, access?: 'STANDARD' | 'READ_ONLY'}} payload
 */
const updateAllAccounts = async (payload) => {
  loadingAccounts.value = true;
  const selectedAccountIds = Object.keys(selectedAccounts.value);
  try {
    const response = await api.HqSyncMgmt.updateChildAccountsBulk(
      props.hqForm.id,
      selectedAccountIds,
      payload
    );
    app.$message({ type: 'success', message: response });
    await childAccountsFetcher.value();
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

/**
 * A reusable method for initial load and re-evaluation/refresh of child accounts
 */
const childAccountsFetcher = computed(() => {
  return async (showLoading = true) => {
    if (!props.hqForm.deleted_at) {
      if (showLoading) {
        loadingAccounts.value = true;
      }
      const payload = {
        page: currentPage.value,
        query: searchQuery.value || undefined,
        per_page: PER_PAGE,
      };
      try {
        const { accounts } = await api.HqSyncMgmt.childAccounts(
          props.hqForm.id,
          payload
        );
        totalAccounts.value = accounts.total;
        tableData.value = accounts.data;
      } catch (error) {
        app.$message({ type: 'error', message: error });
      } finally {
        loadingAccounts.value = false;
      }
    }
  };
});

// whenever search query changes, reset the active page to 1
watch(searchQuery, () => (currentPage.value = 1));

// if the searchQuery or currentPage changes, re-evaluate
watch([searchQuery, currentPage], childAccountsFetcher.value, {
  immediate: true,
});

const handleSwitchAccount = ({ accountId, formUuid }) => {
  switchAccount(accountId, formUuid);
};

const switchAccount = async (accountId, formUuid) => {
  const formType = props.hqForm.waiver ? 'waivers' : 'forms';
  const redirectUrl = `/apps/${formType}/${formUuid}?tab=create`;

  const payload = {
    account_id: accountId,
    redirect_url: redirectUrl,
  };

  try {
    const response = await switchMembership(payload);
    await app.$store.dispatch('refreshUser');
    app.$message({ type: 'success', message: response });
    window.location.href = await buildAccountScopedHrefAfterSwitch(
      response.redirect_url || '/dashboard',
      { accountId }
    );
  } catch (err) {
    app.$message({ type: 'error', message: err });
  }
};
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

.archived-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 10%;
  width: 100%;
}
</style>
