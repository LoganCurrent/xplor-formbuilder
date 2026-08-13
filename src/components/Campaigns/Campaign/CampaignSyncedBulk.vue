<template>
  <div>
    <BulkActionBar
      :selectedCampaignCount="selectedCampaignCount"
      @filter-change="handleFilterChange"
      @unselectAll="handleUnselectAll"
      v-if="displayBulkActionBar"
      :key="`bulk-action-bar-${selectedCampaignCount}`"
      :hasUnsyncedAccounts="hasUnsyncedAccounts"
      :hasContentItems="hasContentItems"
      :loading="loading"
      :pollingLoading="pollingLoading"
    />
    <SyncSelectAll
      v-if="isAllSelected"
      :totalAccounts="totalAccounts"
      :page-row-count="pageAccounts.length"
      :campaignId="campaignId"
      :filter-type="subaccountsFilterType"
      :search-query="subaccountsSearchQuery"
      :sort-param="subaccountsSortParam"
    />

    <BrandbotTable
      :data="pageAccounts"
      :showSkeletonLoading="this.loading || this.pollingLoading"
      :sticky="true"
      :externalSort="true"
      @sort:update="changeSortOrder"
      :row-class-name="isRowSelected"
    >
      <!-- row selecting checkboxes -->
      <BrandbotTableColumn prop="selected" width="48px">
        <template #header>
          <XplCheckbox
            :model-value="isAllSelected"
            :indeterminate="hasAnySelection"
            @change="handleCheckboxChange"
          />
        </template>
        <template #default="{ row }">
          <XplCheckbox
            :model-value="Boolean(rowSelectModel[row.account_id])"
            @change="(checked) => onSelect(row, checked)"
          />
        </template>
      </BrandbotTableColumn>

      <!-- Name -->
      <BrandbotTableColumn
        prop="account_name"
        width="300px"
        label="Name"
        sortable
      >
        <template #default="{ row }">
          <span
            v-if="row.push_type !== null && row.campaign_updated_at !== null"
            class="clickable-name"
            role="button"
            tabindex="0"
            @click="handleNameClick(row)"
            @keyup.enter="handleNameClick(row)"
          >
            {{ row.account_name }}
          </span>
          <span v-else>{{ row.account_name }}</span>
        </template>
      </BrandbotTableColumn>

      <!-- Sync Date -->
      <BrandbotTableColumn
        prop="sync_date"
        data-test-id="sync-date"
        label="Sync Date"
        sortable
      >
        <template #default="{ row }">
          <span v-if="row.campaign_updated_at">
            {{ row.campaign_updated_at }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- Access -->
      <BrandbotTableColumn
        prop="permissions"
        data-test-id="access"
        label="Access"
        sortable
      >
        <template #default="{ row }">
          <span v-if="row.push_type" data-test-id-push-type>
            {{ mapPushType(row.push_type) }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- Rule Status -->
      <BrandbotTableColumn
        prop="rule_status"
        data-test-id="rule-status"
        label="Rule Status"
        sortable
      >
        <template #default="{ row }">
          <span
            v-if="
              row.campaign_status &&
              row.push_type !== null &&
              row.campaign_updated_at !== null
            "
            :class="['pill', getPillStyleClass(row.campaign_status)]"
          >
            {{ row.campaign_status }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- Content Status -->
      <BrandbotTableColumn
        prop="content_status"
        data-test-id="content-status"
        label="Content Status"
        sortable
      >
        <template #default="{ row }">
          <span
            v-if="
              row.content_status &&
              row.push_type !== null &&
              row.campaign_updated_at !== null &&
              row.content_total_count
            "
            :class="['pill', getPillStyleClass(row.content_style)]"
          >
            {{ row.content_status }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>
    </BrandbotTable>
  </div>
</template>

<script>
import XplCheckbox from '@/components/lib/XplCheckbox.vue';
import BulkActionBar from '@/components/Campaigns/Campaign/BulkActionBar.vue';
import statuses from './Helpers/CampaignStatus.enum';
import SyncSelectAll from './SyncSelectAll.vue';
import { ACCESS_TYPES } from './Helpers/campaignSyncedTableConstants';
import {
  hasPartialPageSelection,
  isEveryRowSelected,
} from '@/store/modules/campaigns.selection';

export default {
  name: 'CampaignSyncedBulk',

  components: {
    XplCheckbox,
    BulkActionBar,
    SyncSelectAll,
  },

  props: [
    'loading',
    'totalAccounts',
    'campaignId',
    'hasContentItems',
    'pollingLoading',
    'subaccountsFilterType',
    'subaccountsSearchQuery',
    'subaccountsSortParam',
  ],

  emits: [
    'filter-change',
    'unsynced-status-changed',
    'selection-change',
    'switch-account',
    'sort-change',
  ],

  data() {
    return {
      sortOrder: null,
      sortField: null,
      statuses,
    };
  },
  computed: {
    rowSelectModel() {
      return this.$store.getters['campaigns/selectedAccounts'];
    },
    selectedCampaignCount() {
      return this.$store.getters['campaigns/selectedAccountsCount'];
    },
    isAllSelected() {
      return isEveryRowSelected(this.pageAccounts, this.rowSelectModel);
    },
    hasAnySelection() {
      return hasPartialPageSelection(this.pageAccounts, this.rowSelectModel);
    },
    pageAccounts() {
      return this.$store.state.campaigns.pageAccounts;
    },
    allLoadedAccounts() {
      return this.$store.state.campaigns.allLoadedAccounts;
    },

    hasUnsyncedAccounts() {
      // Get all selected account IDs
      const selectedAccountIds = Object.entries(this.rowSelectModel)
        .filter(([, isSelected]) => isSelected)
        .map(([id]) => Number(id));

      // If no accounts are selected, return false
      if (selectedAccountIds.length === 0) return false;

      // Check if any selected account is unsynced
      return selectedAccountIds.some((accountId) => {
        const account = this.allLoadedAccounts.find(
          (acc) => acc.account_id === accountId
        );
        // If account is not found in loaded accounts, consider it as unsynced
        if (!account) return true;

        // First check if push_type is null
        if (account.push_type === null) return true;

        // If push_type is not null, check campaign_updated_at
        return !account.campaign_updated_at;
      });
    },
    displayBulkActionBar() {
      return this.selectedCampaignCount > 0;
    },
  },

  methods: {
    mapPushType(type) {
      return (
        ACCESS_TYPES.find((accessType) => accessType.value === type)?.label ||
        ''
      );
    },
    onSelect(row, checked) {
      if (checked) {
        this.$store.dispatch('campaigns/selectAccount', row.account_id);
      } else {
        this.$store.dispatch('campaigns/deselectAccount', row.account_id);
      }
    },

    changeSortOrder({ order, prop }) {
      this.sortOrder = order;
      this.sortField = prop;
      this.$emit('sort-change', { order, prop: order !== null ? prop : null });
    },

    handleFilterChange({ filterKey, value }) {
      this.$emit('filter-change', { filterKey, value });
    },

    isRowSelected({ row }) {
      return this.rowSelectModel[row.account_id]
        ? 'xpl-table-row selected-row'
        : 'xpl-table-row';
    },

    handleCheckboxChange(checked) {
      const action = checked ? 'selectAccount' : 'deselectAccount';
      this.pageAccounts.forEach((account) =>
        this.$store.dispatch(`campaigns/${action}`, account.account_id)
      );
    },

    getPillStyleClass(status) {
      switch (status) {
        case this.statuses.PAUSED:
          return 'pill-paused';
        case this.statuses.LIVE:
          return 'pill-live';
        case this.statuses.DRAFT:
          return 'pill-draft';
        default:
          return '';
      }
    },

    handleUnselectAll() {
      this.$store.dispatch('campaigns/deselectAllAccounts');
    },

    handleNameClick(row) {
      this.$emit('switch-account', {
        accountId: row.account_id,
        campaignUuid: row.campaign_uuid,
      });
    },
  },
};
</script>

<style scoped>
.xpl-table-apollo {
  border-radius: 10px;
  border: 1px solid var(--xpl-color-gray-400);
  color: var(--xpl-color-gray-1100);
}

::v-deep.xpl-table-apollo .xpl-table-header th {
  background-color: var(--xpl-color-gray-50);
  text-transform: capitalize;
}

::v-deep.xpl-table-apollo table .xpl-table-header th,
::v-deep.xpl-table-apollo table .xpl-table-row td {
  border-color: var(--xpl-color-gray-400);
}

::v-deep.xpl-table-apollo table .row-select .cell,
::v-deep.xpl-table-apollo table .sync-status .cell,
::v-deep.xpl-table-apollo table .publish-status .cell {
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: visible;
  height: 1.5rem;
}

::v-deep.xpl-table-apollo table th.name-column .cell {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

::v-deep.xpl-table-apollo td.access-column .cell {
  display: flex;
}

::v-deep.xpl-table-apollo td.access-column .access-loader {
  position: absolute;
  top: 0.75rem;
  right: 3rem;
}

.sync-table {
  border-radius: 0 0 15px 15px;
}

::v-deep.xpl-table-apollo table .xpl-table-row.selected-row td,
::v-deep .bb-table-row.selected-row td {
  background-color: var(--xpl-color-purple-50);
}

.pill {
  font-size: var(--xpl-size-font-title-5);
  border: none;
}

.pill-draft {
  background-color: var(--xpl-color-gray-400);
}

.pill-live {
  background-color: var(--xpl-color-green-100);
}

.pill-paused {
  background-color: var(--xpl-color-purple-100);
}

.clickable-name {
  color: var(--xpl-color-gray-1100);
  cursor: pointer;
  text-decoration: none;
}

.clickable-name:hover {
  text-decoration: underline;
}
</style>
