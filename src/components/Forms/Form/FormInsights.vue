<template>
  <div>
    <div
      data-test-main-header
      class="display-medium title"
      style="margin-bottom: 2rem"
    >
      Form Insights
      <ApolloButton
        data-test-export-button
        variant="secondary"
        @click="fetchExport"
        :loading="exportLoading"
        :disabled="isDisabled"
        >Export to CSV</ApolloButton
      >
    </div>
    <div class="bb-row">
      <div class="bb-col" style="width: 100%">
        <BbCard>
          <div data-test-stat-number class="text-center display-medium">
            {{ $filters.prettyNumber(answers.length) }}
          </div>
          <div data-test-all-time class="text-center display-caption subdued">
            All Time
          </div>
        </BbCard>
      </div>
    </div>
    <BbCard style="margin-top: 2rem" v-loading="loading">
      <BrandbotTable data-test-table :data="answers" v-if="answers.length">
        <!-- Date -->
        <BrandbotTableColumn
          prop="created_at"
          label="Date"
          width="200px"
          sortable
        >
          <template #default="scope">
            {{ $filters.humanDate(scope.row.created_at) }}
          </template>
        </BrandbotTableColumn>

        <!-- Contact -->
        <BrandbotTableColumn prop="contact" label="Contact" width="200px">
          <template #default="scope">
            <a :href="'/contacts/' + scope.row.contact.uuid" target="_blank">{{
              scope.row.contact.fullname || scope.row.contact.email
            }}</a>
          </template>
        </BrandbotTableColumn>

        <!-- Custom Fields -->
        <template v-for="col in custom_fields">
          <BrandbotTableColumn
            data-test-custom-coll
            :prop="col.label"
            :label="col.label"
            width="200px"
            :key="col.label"
            v-if="$store.getters.enableUtmFormFieldsStatus"
          >
            <template #default="scope">
              {{ scope.row[col.label.trim()] }}
            </template>
          </BrandbotTableColumn>

          <BrandbotTableColumn
            :prop="col.label"
            :label="col.label"
            width="200px"
            :key="col.label"
            v-if="
              !$store.getters.enableUtmFormFieldsStatus &&
              !col.label.includes('UTM')
            "
          >
            <template #default="scope">
              {{ scope.row[col.label] }}
            </template>
          </BrandbotTableColumn>
        </template>
      </BrandbotTable>
      <div data-test-no-answer v-if="!answers.length" class="text-center">
        No data has been collected yet
      </div>
    </BbCard>
  </div>
</template>
<script>
import { getFormInsights, exportFormInsights } from '@/api';

export default {
  props: ['form'],
  data() {
    return {
      exportLoading: false,
      loading: false,
      all_time: {},
      answers: [],
      custom_fields: [],
    };
  },
  created() {
    this.fetchInsights();
  },
  methods: {
    humanDate(row) {
      return this.$filters.humanDate(row.created_at);
    },
    fetchExport() {
      this.exportLoading = true;
      exportFormInsights(this.form.id)
        .then((response) => {
          this.exportLoading = false;
          this.$message({ type: 'success', message: 'Downloading...' });
          const url = window.URL.createObjectURL(new Blob([response]));
          const link = document.createElement('a');
          link.href = url;
          link.setAttribute('download', 'export.csv');
          link.click();
          window.URL.revokeObjectURL(url);
        })
        .catch(() => {
          this.exportLoading = false;
          this.$message({
            type: 'error',
            message:
              'We are having issues exporting your data. Please try again later.',
          });
        });
    },
    fetchInsights() {
      this.loading = true;
      getFormInsights(this.form.id)
        .then((response) => {
          this.all_time = response.all_time;
          this.answers = response.answers;
          this.custom_fields = response.custom_fields;
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
  computed: {
    isDisabled() {
      return Boolean(this.form.deleted_at);
    },
  },
};
</script>
<style lang="scss" scoped>
.display-medium {
  margin-bottom: 1rem;
}

.display-medium.title {
  display: flex;
  justify-content: space-between;
}
</style>
