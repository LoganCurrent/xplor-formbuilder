<template>
  <div class="synced-segments">
    <div class="search-container">
      <XplSearch
        placeholder="Search"
        v-model="accountsQuery"
        width="40rem"
        v-if="!pollingLoading"
      />
    </div>
    <div class="table-container">
      <SyncedSegmentsTable
        :tableData="syncedAccounts"
        @switchAccount="handleSwitchAccount"
        :isLoading="isSyncedAccountsLoading || pollingLoading"
      />
      <div class="bottom-controls" v-if="totalItems > perPage">
        <PerPageLimit
          :options="[5, 10, 15]"
          @change-limit="changeLimit"
          :perPage="perPage"
        />
        <xpl-pagination
          data-test-pagination
          :total-pages="totalPages"
          @pageChange="handlePageChange"
        ></xpl-pagination>
      </div>
    </div>
  </div>
</template>

<script>
import SyncedSegmentsTable from './SyncedSegmentsTable.vue';
import PerPageLimit from '../../Campaigns/Campaign/Shared/PerPageLimit.vue';
import XplSearch from '../../lib/XplSearch.vue';
import * as api from '@/api';
import { switchMembership } from '@/api';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';

export default {
  name: 'SyncedSegments',
  props: {
    uuid: {
      type: String,
      required: true,
    },
    syncProgressData: {
      type: Object,
      required: true,
    },
  },
  components: {
    SyncedSegmentsTable,
    PerPageLimit,
    XplSearch,
  },
  data() {
    return {
      accountsQuery: '',
      perPage: 10,
      currentPage: 1,
      lastPage: 0,
      syncedAccounts: [],
      isSyncedAccountsLoading: false,
      totalItems: 0,
      select_all: false,
      selectAllValid: false,
      loadingSelectAll: false,
      switchLoading: false,
      pollingInterval: null,
      pollingLoading: false,
    };
  },
  created() {
    this.getSyncedAccountsForSegment();
  },
  watch: {
    currentPage() {
      this.getSyncedAccountsForSegment();
    },
    perPage() {
      this.getSyncedAccountsForSegment();
    },
    accountsQuery() {
      this.currentPage = 1;
      this.getSyncedAccountsForSegment();
    },
    syncProgressData: {
      handler(next) {
        if (next.isSegmentSyncing) this.startPolling();
      },
      deep: true,
      immediate: true,
    },
  },
  computed: {
    totalPages() {
      return Math.ceil(this.totalItems / this.perPage);
    },
  },
  methods: {
    handlePageChange({ detail: page }) {
      this.currentPage = page;
    },
    changeLimit(limit) {
      this.perPage = limit;
    },
    async getSyncedAccountsForSegment() {
      this.isSyncedAccountsLoading = true;
      try {
        const response = await api.getSyncedAccountsForSegment(
          this.uuid,
          this.currentPage,
          this.perPage,
          this.accountsQuery,
          this.sortOrder,
          this.sortField
        );
        this.syncedAccounts = response.child_accounts;
        this.totalItems = response.pagination?.total;
        this.lastPage = response.pagination?.offset;
      } catch (e) {
        this.$message({ type: 'error', message: e });
      } finally {
        this.isSyncedAccountsLoading = false;
      }
    },
    async switchAccount(accountId, segmentUuid) {
      const payload = {
        account_id: accountId,
        redirect_url: `/contacts/lists/${segmentUuid}`,
      };

      this.switchLoading = true;
      try {
        const response = await switchMembership(payload);
        await this.$store.dispatch('refreshUser');
        this.$message({ type: 'success', message: response });

        window.location.href = await buildAccountScopedHrefAfterSwitch(
          response.redirect_url || '/calendar',
          { accountId }
        );
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.switchLoading = false;
      }
    },

    handleSwitchAccount({ accountId, segmentUuid }) {
      this.switchAccount(accountId, segmentUuid);
    },

    clearPollingInterval() {
      if (this.pollingInterval) {
        clearInterval(this.pollingInterval);
        this.pollingInterval = null;
      }
      this.pollingLoading = false;
    },

    startPolling() {
      if (this.pollingInterval) {
        this.clearPollingInterval();
      }

      this.pollingLoading = true;
      this.fetchInProgressQueue();
      this.pollingInterval = setInterval(this.fetchInProgressQueue, 5000);
    },

    async fetchInProgressQueue() {
      if (!this.uuid) return;
      try {
        const res = await api.syncSegmentInProgress(this.uuid);
        const { count } = res;
        if (!count) {
          this.clearPollingInterval();
          this.getSyncedAccountsForSegment();
        }
      } catch {
        this.clearPollingInterval();
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.search-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  margin: 2rem 0;
}

.table-container {
  position: relative;
}

.loader-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(255, 255, 255, 0.8);
  z-index: 10;
  display: flex;
  justify-content: center;
  align-items: center;
  border-radius: 8px;
}

.loader-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.bottom-controls {
  display: flex;
  justify-content: space-between;
  margin-top: 1rem;
  margin-right: 0.35rem;
}

.xpl-pagination__pager {
  width: unset;
  z-index: 1;
}
</style>
