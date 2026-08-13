<template>
  <div>
    <AutomationConversionsTable
      :headers="headers"
      :data="data"
      :loading="loading"
      @sort-changed="sortTable"
    />
    <xpl-pagination
      v-if="showPagination"
      data-test-pagination
      :total-pages="stats?.last_page"
      @pageChange="handlePageChange"
    ></xpl-pagination>
  </div>
</template>

<script>
import { getChildAccountsDailyLandingPageSales } from '@/api';
import AutomationConversionsTable from '../shared/Table.vue';

export default {
  name: 'LandingPagesDetail',
  components: {
    AutomationConversionsTable,
  },
  data() {
    return {
      headers: [
        {
          key: 'account_name',
          label: 'Child Account',
        },
        {
          key: 'daily_sales_amount',
          label: 'Landing Page Sales',
        },
      ],
      sortField: 'account_name',
      sortOrder: 'asc',
      page: 1,
      loading: true,
      statsData: null,
      stats: null,
    };
  },
  created() {
    this.fetchChildAccountsDailyLandingPageSales({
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
          subaccount.account_name,
          subaccount.daily_sales_amount > 0
            ? this.$filters.prettyCurrency(subaccount.daily_sales_amount)
            : '-',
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
      this.fetchChildAccountsDailyLandingPageSales({
        sortField: this.sortField,
        sortOrder: this.sortOrder,
        currentPage: this.page,
        perPage: 10,
      });
    },
    async fetchChildAccountsDailyLandingPageSales(payload) {
      this.loading = true;
      const { currentPage, perPage, sortOrder, sortField } = payload;
      try {
        const response = await getChildAccountsDailyLandingPageSales(
          currentPage,
          perPage,
          sortField,
          sortOrder
        );
        this.statsData = response;
        this.stats = response.pagination;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.loading = false;
      }
    },
    sortTable({ sortField, sortOrder }) {
      this.sortField = sortField;
      this.sortOrder = sortOrder;
      this.fetchChildAccountsDailyLandingPageSales({
        sortField,
        sortOrder,
        currentPage: this.page,
        perPage: 10,
      });
    },
  },
};
</script>
