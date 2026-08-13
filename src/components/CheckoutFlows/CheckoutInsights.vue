<template>
  <div>
    <div
      class="display-medium title"
      data-test-main-header
      style="margin-bottom: 2rem"
    >
      Checkout Insights
      <ApolloButton
        data-test-export-button
        variant="secondary"
        @click="fetchExport"
        :loading="exportLoading"
        >Export to CSV</ApolloButton
      >
    </div>

    <div class="bb-row quick">
      <div class="bb-col" style="width: 29.17%">
        <BbCard
          v-loading="loading"
          :class="['bb-card', show === 'amount' ? 'active' : '']"
        >
          <div @click="toggleStats('amount')">
            <div class="text-center display-medium">
              {{ $filters.prettyCurrency(amount) }}
            </div>
            <div class="text-center display-caption subdued">
              Purchased Amount
            </div>
          </div>
        </BbCard>
      </div>
      <div class="bb-col" style="width: 29.17%; margin-left: 4.17%">
        <BbCard
          v-loading="loading"
          :class="['bb-card', show === 'incomplete' ? 'active' : '']"
        >
          <div @click="toggleStats('incomplete')">
            <div class="text-center display-medium">
              {{ $filters.prettyNumber(incomplete) }}
            </div>
            <div class="text-center display-caption subdued">
              Started but Did not Finish
            </div>
          </div>
        </BbCard>
      </div>
      <div class="bb-col" style="width: 29.17%; margin-left: 4.17%">
        <BbCard
          v-loading="loading"
          :class="['bb-card', show === 'recovered' ? 'active' : '']"
        >
          <div @click="toggleStats('recovered')">
            <div class="text-center display-medium">
              {{ $filters.prettyCurrency(recovered) }}
            </div>
            <div class="text-center display-caption subdued">
              Recovered Sales
            </div>
          </div>
        </BbCard>
      </div>
    </div>

    <div class="bb-row" style="margin-top: 2rem" v-if="show">
      <div class="bb-col" style="width: 95.83%">
        <BbCard class="bb-card">
          <BrandbotTable :data="tableData.data">
            <BrandbotTableColumn
              label="Contact"
              :width="show === 'recovered' ? '' : '300px'"
            >
              <template #default="scope">
                <a
                  :href="'/contacts/' + scope.row.uuid"
                  target="_blank"
                  v-if="scope.row.first_name"
                  >{{ scope.row.first_name }} {{ scope.row.last_name }}</a
                >
                <a
                  :href="'/contacts/' + scope.row.uuid"
                  target="_blank"
                  v-else
                  >{{ scope.row.email }}</a
                >
              </template>
            </BrandbotTableColumn>
            <BrandbotTableColumn
              label="Purchased On"
              v-if="show === 'amount'"
              identifier="amountColumn"
            >
              <template #default="scope">
                {{ $filters.humanDateTime(scope.row.created_at) }}
              </template>
            </BrandbotTableColumn>
            <BrandbotTableColumn
              label="Started On"
              v-if="show === 'incomplete'"
              identifier="startedOnColumn"
            >
              <template #default="scope">
                {{ $filters.humanDateTime(scope.row.created_at) }}
              </template>
            </BrandbotTableColumn>
          </BrandbotTable>
          <div style="margin-top: 2rem">
            <ApolloPagination
              :totalItems="tableData.total"
              :rowsPerPage="tableData.per_page"
              :currentPage="tableData.current_page"
              @pageChange="currentPage"
            />
          </div>
        </BbCard>
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';

export default {
  components: {
    BrandbotTable,
    BrandbotTableColumn,
    ApolloPagination,
  },
  props: ['checkoutflow'],
  data() {
    return {
      loading: false,
      exportLoading: false,
      amount: null,
      incomplete: null,
      recovered: null,
      show: false,
      tableData: {
        data: [],
        total: 100,
        per_page: 25,
      },
    };
  },
  created() {
    this.fetchStatsNumbers();
    this.toggleStats('amount');
  },
  methods: {
    fetchExport() {
      this.exportLoading = true;
      api
        .checkoutFlowInsights(this.checkoutflow.id)
        .then((response) => {
          this.$message({ type: 'success', message: 'Downloading...' });
          const url = window.URL.createObjectURL(new Blob([response]));
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', 'export.csv');
          link.click();
          window.URL.revokeObjectURL(url);
        })
        .catch(() => {
          this.$message({
            type: 'error',
            message:
              'We are having issues exporting your data. Please try again later.',
          });
        })
        .finally(() => {
          this.exportLoading = false;
        });
    },
    toggleStats(stat) {
      this.show = stat;
      if (stat === 'amount') {
        this.fetchPurchasesData();
      }

      if (stat === 'incomplete') {
        this.fetchIncompleteData();
      }

      if (stat === 'recovered') {
        this.fetchRecoveredData();
      }
    },
    fetchRecoveredData(page = 1) {
      api
        .checkoutFlowRecoveredAllTimeContacts(this.checkoutflow.id, page)
        .then((response) => {
          this.tableData = response.contacts;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchIncompleteData(page = 1) {
      api
        .checkoutFlowAbandonAllTimeContacts(this.checkoutflow.id, page)
        .then((response) => {
          this.tableData = response.contacts;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchPurchasesData(page = 1) {
      api
        .checkoutFlowPurchasesAllTimeContacts(this.checkoutflow.id, page)
        .then((response) => {
          this.tableData = response.contacts;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchStatsNumbers() {
      this.loading = true;
      api
        .getCheckoutFlowStats(this.checkoutflow.id)
        .then((response) => {
          this.amount = response.stats.amount;
          this.incomplete = response.stats.incomplete;
          this.recovered = response.stats.recovered;
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    nextPage(page) {
      if (this.show === 'amount') {
        this.fetchPurchasesData(page);
      }
    },
    prevPage(page) {
      if (this.show === 'amount') {
        this.fetchPurchasesData(page);
      }
    },
    currentPage(page) {
      if (this.show === 'amount') {
        this.fetchPurchasesData(page);
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.quick .bb-card {
  cursor: pointer;
}

.quick .bb-card:hover,
.quick .bb-card.active {
  border-color: var(--xpl-color-secondary-lm);
}

.display-medium {
  margin-bottom: 1rem;
}
.display-medium.title {
  display: flex;
  justify-content: space-between;
}
</style>
