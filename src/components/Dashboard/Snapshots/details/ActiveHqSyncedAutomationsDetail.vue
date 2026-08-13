<template>
  <div>
    <AutomationConversionsTable
      :headers="headers"
      :data="data"
      @sort-changed="sortTable"
      :loading="loading"
    />
    <div>
      <xpl-pagination
        v-if="showPagination"
        data-test-pagination
        :total-pages="stats?.last_page"
        @pageChange="handlePageChange"
      ></xpl-pagination>
    </div>
  </div>
</template>

<script>
import { getSyncedAutomationsWithChildAccounts } from '@/api';
import AutomationConversionsTable from '../shared/Table.vue';

export default {
  name: 'ActiveHqSyncedAutomationsDetail',
  components: {
    AutomationConversionsTable,
  },
  data() {
    return {
      headers: [
        {
          key: 'name',
          label: 'Automation',
        },
        {
          key: 'child_campaigns_count',
          label: 'Number of Child Accounts',
        },
      ],
      sortField: null,
      sortOrder: null,
      page: 1,
      loading: true,
      statsData: null,
      stats: null,
    };
  },
  created() {
    this.fetchSyncedAutomationsWithChildAccounts({
      sortField: this.sortField,
      sortOrder: this.sortOrder,
      currentPage: this.page,
      perPage: 10,
    });
  },
  computed: {
    data() {
      return (
        this.statsData?.data.map((subaccount) => [
          subaccount.name,
          subaccount.child_campaigns_count,
        ]) || []
      );
    },
    showPagination() {
      return this.stats?.total > this.stats?.page_size;
    },
  },
  methods: {
    handlePageChange({ detail: page }) {
      this.page = page;
      this.fetchSyncedAutomationsWithChildAccounts({
        sortField: this.sortField,
        sortOrder: this.sortOrder,
        currentPage: this.page,
        perPage: 10,
      });
    },
    async fetchSyncedAutomationsWithChildAccounts(payload) {
      this.loading = true;
      const { currentPage, perPage, sortOrder, sortField } = payload;
      try {
        const response = await getSyncedAutomationsWithChildAccounts(
          currentPage,
          perPage,
          sortOrder,
          sortField
        );
        this.statsData = response;
        this.stats = response.pagination;
        this.loading = false;
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.loading = false;
      }
    },
    sortTable({ sortField, sortOrder }) {
      this.sortField = sortField;
      this.sortOrder = sortOrder;
      this.fetchSyncedAutomationsWithChildAccounts({
        sortField,
        sortOrder,
        currentPage: this.page,
        perPage: 10,
      });
    },
  },
};
</script>
