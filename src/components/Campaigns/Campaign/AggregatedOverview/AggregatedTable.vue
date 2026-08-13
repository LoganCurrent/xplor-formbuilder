<template>
  <div class="table-header" :style="{ maxWidth: maxWidthStyle }">
    <BrandbotTable
      :data="tableData"
      :showSkeletonLoading="subaccountsLoading"
      :externalSort="true"
      @sort:update="changeSortOrder"
      :default-sort="{ prop: 'campaign_updated_at', order: 'descending' }"
    >
      <!-- Name -->
      <BrandbotTableColumn
        prop="account_name"
        width="170px"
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
        prop="campaign_updated_at"
        width="200px"
        label="Sync Date"
        sortable
      >
        <template #default="{ row }">
          <span v-if="row?.campaign_updated_at" data-test-sync-date>
            {{ row?.campaign_updated_at }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- Conversion -->
      <BrandbotTableColumn
        prop="conversion"
        width="130px"
        label="Conversion"
        sortable
      >
        <template #default="{ row }">
          <span v-if="row.metrics?.conversion">
            {{ $filters.prettyPercentage(row.metrics?.conversion) }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- All Time Enrollment -->
      <BrandbotTableColumn
        prop="all_time_enrollments"
        width="190px"
        label="All Time Enrollment"
        sortable
      >
        <template #default="{ row }">
          <span v-if="row.push_type && row.metrics?.all_time_enrollments">
            {{ row.metrics.all_time_enrollments }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- Currently Enrolled -->
      <BrandbotTableColumn
        prop="in_campaign"
        width="180px"
        label="Currently Enrolled"
        sortable
      >
        <template #default="{ row }">
          <span
            v-if="
              row.push_type &&
              row.metrics?.in_campaign &&
              row.metrics?.in_campaign !== '0'
            "
          >
            {{ row.metrics.in_campaign }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- Met Goal -->
      <BrandbotTableColumn
        prop="total_goal"
        width="110px"
        label="Met Goal"
        sortable
      >
        <template #default="{ row }">
          <span v-if="row.push_type && row.metrics?.total_goal">
            {{ row.metrics.total_goal }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- Met Alternative Exit -->
      <BrandbotTableColumn
        prop="total_alternative_exit"
        width="170px"
        label="Met Alt. Exit Rules"
        sortable
      >
        <template #default="{ row }">
          <span
            data-test-alternative-exit-stat
            v-if="row.push_type && row.metrics?.total_alternative_exit"
          >
            {{ row.metrics.total_alternative_exit }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- Do not disturb -->
      <BrandbotTableColumn
        prop="total_dnd_mode"
        width="170px"
        label="Do not disturb"
        sortable
        data-test-dnd
      >
        <template #default="{ row }">
          <span v-if="row.push_type && row.metrics?.total_dnd_mode">
            {{ row.metrics.total_dnd_mode }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>

      <!-- Skipped -->
      <BrandbotTableColumn
        prop="skipped"
        width="100px"
        label="Skipped"
        sortable
        data-test-skipped
      >
        <template #default="{ row }">
          <span v-if="row.push_type && row.metrics?.skipped">
            {{ row.metrics.skipped }}
          </span>
          <span v-else>-</span>
        </template>
      </BrandbotTableColumn>
    </BrandbotTable>
  </div>
</template>
<script>
export default {
  data() {
    return {
      sortOrder: null,
      sortField: null,
      maxWidthStyle: '980px',
    };
  },
  props: ['tableData', 'subaccountsLoading'],
  emits: ['switch-account', 'sort-change'],
  name: 'AggregatedTable',
  created() {
    this.sortOrder = 'descending';
    this.sortField = 'campaign_updated_at';
    this.maxWidthStyle = '980px';
  },
  mounted() {
    const wrapper = document.querySelector('#campaign-container');
    if (wrapper) {
      const width = wrapper.getBoundingClientRect().width;
      this.maxWidthStyle = `${width - 50}px`;
    }
  },
  methods: {
    handleNameClick(row) {
      this.$emit('switch-account', {
        accountId: row.account_id,
        campaignUuid: row.campaign_uuid,
      });
    },
    changeSortOrder({ order, prop }) {
      this.sortOrder = order;
      this.sortField = prop;

      this.$emit('sort-change', { order, prop: order !== null ? prop : null });
    },
  },
};
</script>
<style lang="scss" scoped>
.sync-table {
  border-radius: 0 0 15px 15px;
}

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

::v-deep.xpl-table-apollo table th.name-column .cell {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

::v-deep.xpl-table-apollo table .cell {
  word-break: break-word;
}

.sync-table {
  border-radius: 0;
}

.table-header {
  padding-top: 1.25rem;
  max-width: 985px;
  overflow-x: scroll;
}

.table-header::-webkit-scrollbar {
  display: none;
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
