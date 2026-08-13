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
        :total-pages="statsData?.meta?.last_page"
        @pageChange="handlePageChange"
      ></xpl-pagination>
    </div>
  </div>
</template>

<script>
import AutomationConversionsTable from '../shared/Table.vue';
import { getAutomationConversionsCount } from '@/api';

export default {
  name: 'AutomationConversionsDetail',
  props: ['stats'],
  components: {
    AutomationConversionsTable,
  },
  data() {
    return {
      headers: [
        {
          key: 'account_name',
          label: 'Location',
        },
        {
          key: 'conversion_count',
          label: 'Conversion',
        },
      ],
      sortField: null,
      sortOrder: null,
      page: 1,
      loading: false,
      statsData: [],
    };
  },
  created() {
    this.statsData = this.stats;
    this.fetchAutomationConversionsCount({
      sortField: this.sortField,
      sortOrder: this.sortOrder,
      currentPage: this.page || 1,
      perPage: 10,
    });
  },
  computed: {
    data() {
      return this.statsData?.data?.map((subaccount) => [
        subaccount.account_name,
        subaccount.conversion_count,
      ]);
    },
    showPagination() {
      return this.statsData?.meta?.total > this.statsData?.meta?.per_page;
    },
  },
  methods: {
    handlePageChange({ detail: page }) {
      this.page = page;
      this.fetchAutomationConversionsCount({
        sortField: this.sortField,
        sortOrder: this.sortOrder,
        currentPage: this.page || 1,
        perPage: 10,
      });
    },
    async fetchAutomationConversionsCount(payload) {
      this.loading = true;

      const { currentPage, perPage, sortOrder, sortField } = payload;
      try {
        const response = await getAutomationConversionsCount(
          currentPage,
          perPage,
          sortOrder,
          sortField
        );
        this.statsData = response;
        this.loading = false;
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.loading = false;
      }
    },
    sortTable({ sortField, sortOrder }) {
      this.sortField = sortField;
      this.sortOrder = sortOrder;
      this.fetchAutomationConversionsCount({
        sortField: this.sortField,
        sortOrder: this.sortOrder,
        currentPage: this.page || 1,
        perPage: 10,
      });
    },
  },
};
</script>
