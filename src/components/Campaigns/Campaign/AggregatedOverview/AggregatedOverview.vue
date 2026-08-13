<template>
  <div class="card">
    <div class="card-body">
      <div class="header">
        <div class="header-content">
          <div class="display-medium">Aggregated Overview</div>
          <xpl-badge
            class="badge"
            variant="inactive"
            v-if="$store.getters.isHQ"
          >
            {{ countOfSyncedChildAccounts }} synced child account{{
              countOfSyncedChildAccounts > 1 || countOfSyncedChildAccounts === 0
                ? 's'
                : ''
            }}
          </xpl-badge>
        </div>
        <button
          class="xpl-button xpl-button--secondary details-button"
          @click="toggleDetails"
          v-if="!isLoading && $store.getters.isHQ && hasSyncedAccount"
        >
          <span>Details</span>
          <ApolloIcon :icon="showDetails ? 'chevron-up' : 'chevron-down'" />
        </button>
      </div>
      <div v-if="isLoading" class="loading-container">
        <BBLoader height="0.5rem" width="3rem" />
      </div>
      <div v-else>
        <AggregatedCards :aggregated-stats="aggregatedStats" />
        <div v-if="showDetails">
          <div class="search">
            <XplSearch
              v-model="searchQuery"
              placeholder="Search"
              width="34.25rem"
            />
          </div>
          <AggregatedTable
            :tableData="subaccountsData?.subaccounts"
            :subaccountsLoading="subaccountsLoading"
            @switch-account="switchAccount"
            @sort-change="handleSortChange"
          />
          <div class="bottom-controls">
            <PerPageLimit
              :options="[5, 10, 15]"
              @change-limit="changeLimit"
              :perPage="perPage"
            />
            <xpl-pagination
              v-if="totalItems > perPage && !searchLoading"
              data-test-pagination
              :total-pages="lastPage"
              @pageChange="handlePageChange"
            ></xpl-pagination>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import {
  getAggregatedStats,
  getAggregatedSubaccounts,
  switchMembership,
} from '@/api';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';
import XplSearch from '@/components/lib/XplSearch.vue';
import PerPageLimit from '../Shared/PerPageLimit.vue';
import AggregatedCards from './AggregatedCards.vue';
import AggregatedTable from './AggregatedTable.vue';

export default {
  data() {
    return {
      showDetails: false,
      isLoading: false,
      aggregatedStats: null,
      subaccountsData: null,
      totalItems: 0,
      perPage: 10,
      currentPage: 1,
      lastPage: 1,
      subaccountsLoading: false,
      is_dropdown_open: false,
      switchLoading: false,
      searchQuery: '',
      sortOrder: null,
      sortField: null,
      searchLoading: false,
    };
  },
  props: ['campaignId', 'countOfSyncedChildAccounts'],
  name: 'AggregatedOverview',
  components: {
    AggregatedCards,

    AggregatedTable,
    PerPageLimit,
    XplSearch,
  },
  mounted() {
    this.fetchAggregatedStats();
  },
  created() {
    this.sortOrder = 'desc';
    this.sortField = 'campaign_updated_at';
  },
  watch: {
    currentPage() {
      this.fetchAggregatedStats('page-change');
    },
    perPage() {
      this.fetchAggregatedStats('limit-change');
    },
    searchQuery() {
      this.currentPage = 1;
      this.totalItems = 0;
      this.fetchAggregatedStats('search-change');
    },
  },
  computed: {
    hasSyncedAccount() {
      return Boolean(
        this.subaccountsData?.subaccounts?.find(
          (subaccount) => subaccount.campaign_updated_at !== null
        )
      );
    },
  },
  methods: {
    handlePageChange({ detail: page }) {
      this.currentPage = page;
    },
    async fetchAggregatedStats(type = 'default') {
      try {
        if (type === 'default') {
          this.isLoading = true;
          // Fetch both totals and subaccounts for initial load
          const [totalsResponse, subaccountsResponse] = await Promise.all([
            getAggregatedStats(this.campaignId),
            getAggregatedSubaccounts(
              this.campaignId,
              this.currentPage,
              this.perPage,
              this.searchQuery,
              this.sortOrder,
              this.sortField
            ),
          ]);
          this.aggregatedStats = totalsResponse;
          this.subaccountsData = subaccountsResponse;
          this.totalItems = subaccountsResponse.metadata?.total;
          this.lastPage = subaccountsResponse.metadata?.last_page;
        } else {
          // For pagination, search, and sort changes, only fetch subaccounts
          if (type === 'search-change') {
            this.searchLoading = true;
          } else {
            this.subaccountsLoading = true;
          }
          const subaccountsResponse = await getAggregatedSubaccounts(
            this.campaignId,
            this.currentPage,
            this.perPage,
            this.searchQuery,
            this.sortOrder,
            this.sortField
          );
          this.subaccountsData = subaccountsResponse;
          this.totalItems = subaccountsResponse.metadata?.total;
          this.lastPage = subaccountsResponse.metadata?.last_page;
        }
      } catch (e) {
        this.$message({ type: 'error', message: e });
      } finally {
        this.isLoading = false;
        this.subaccountsLoading = false;
        this.searchLoading = false;
      }
    },
    toggleDetails() {
      this.showDetails = !this.showDetails;
    },
    changeLimit(limit) {
      this.perPage = limit;
    },
    async switchAccount({ accountId, campaignUuid }) {
      sessionStorage.removeItem('campaignsState');
      const payload = {
        account_id: accountId,
        redirect_url: `/campaigns/${campaignUuid}`,
      };

      this.switchLoading = true;
      try {
        const response = await switchMembership(payload);
        await this.$store.dispatch('refreshUser');
        this.$message({ type: 'success', message: response });
        window.location.href = await buildAccountScopedHrefAfterSwitch(
          response.redirect_url || '/dashboard',
          { accountId }
        );
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.switchLoading = false;
      }
    },
    handleSortChange({ order, prop }) {
      this.sortOrder = order;

      if (order) {
        this.sortOrder = order === 'ascending' ? 'asc' : 'desc';
      }

      this.sortField = prop;
      this.fetchAggregatedStats('sort-change');
    },
  },
};
</script>

<style lang="scss" scoped>
.card {
  margin-bottom: 1.5rem;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.25rem;
}

.header-content {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.details-button {
  border: none;
  color: #6923f4 !important;
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 150px;
}

.bottom-controls {
  display: flex;
  justify-content: space-between;
}
xpl-pagination {
  width: auto;
}
.search {
  padding-top: 1.25rem;
}
.badge {
  color: #201e29;
  font-weight: 600;
  font-size: 12px;
  line-height: 16px;
}
</style>
