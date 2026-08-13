<template>
  <div class="contacts-created-detail">
    <ContactsCreatedTable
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
import ContactsCreatedTable from '../shared/Table.vue';
import { getSubaccountsListWithContactsCount } from '@/api';

export default {
  name: 'ContactsCreatedDetail',
  props: ['stats'],
  components: {
    ContactsCreatedTable,
  },
  data() {
    return {
      headers: [
        {
          key: 'name',
          label: 'Location',
        },
        {
          key: 'todays_contacts_count',
          label: 'Contacts Created',
        },
      ],
      sortField: null,
      sortOrder: null,
      page: null,
      loading: false,
      statsData: [],
    };
  },
  created() {
    this.statsData = this.stats;
    this.fetchSubaccountsListWithContactsCount({
      sortField: this.sortField,
      sortOrder: this.sortOrder,
      currentPage: this.page || 1,
      perPage: 10,
    });
  },
  computed: {
    data() {
      return this.statsData?.data?.map((subaccount) => [
        subaccount.name,
        subaccount.todays_contacts_count,
      ]);
    },
    showPagination() {
      return this.statsData?.meta?.total > this.statsData?.meta?.per_page;
    },
  },
  methods: {
    handlePageChange({ detail: page }) {
      this.page = page;
      this.fetchSubaccountsListWithContactsCount({
        sortField: this.sortField,
        sortOrder: this.sortOrder,
        currentPage: this.page,
        perPage: 10,
      });
    },
    async fetchSubaccountsListWithContactsCount(payload) {
      this.loading = true;

      const { currentPage, perPage, sortOrder, sortField } = payload;
      try {
        const response = await getSubaccountsListWithContactsCount(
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
      this.fetchSubaccountsListWithContactsCount({
        sortField: this.sortField,
        sortOrder: this.sortOrder,
        currentPage: this.page,
        perPage: 10,
      });
    },
  },
};
</script>
