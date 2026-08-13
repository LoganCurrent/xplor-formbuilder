<template>
  <div>
    <div
      data-test-main-header
      class="display-medium title"
      style="margin-bottom: 2rem"
    >
      Waiver Insights
      <ApolloButton
        data-test-export-button
        variant="secondary"
        @click="fetchExport"
        :loading="exportLoading"
        :disabled="form.deleted_at"
        >Export to CSV</ApolloButton
      >
    </div>
    <div class="bb-row">
      <div class="bb-col" style="width: 100%">
        <BbCard>
          <div class="text-center display-medium">
            {{ $filters.prettyNumber(answers.length) }}
          </div>
          <div class="text-center display-caption subdued">All Time</div>
        </BbCard>
      </div>
    </div>
    <BbCard style="margin-top: 2rem">
      <BrandbotTable v-if="answers.length" :data="answers">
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
        <BrandbotTableColumn prop="contact" label="Contact" width="200px">
          <template #default="scope">
            <a :href="'/contacts/' + scope.row.contact.uuid" target="_blank">{{
              scope.row.contact.fullname || scope.row.contact.email
            }}</a>
          </template>
        </BrandbotTableColumn>
        <BrandbotTableColumn
          v-for="col in columns"
          :key="col"
          :prop="col"
          :label="col"
          width="200px"
        />
      </BrandbotTable>
      <div v-if="!answers.length" class="text-center">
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
      loading: false,
      exportLoading: false,
      all_time: {},
      answers: [],
    };
  },
  created() {
    this.fetchInsights();
  },
  computed: {
    columns() {
      if (!Object.keys(this.answers).length) {
        return [];
      }

      return Object.keys(this.answers[Object.keys(this.answers)[0]]).filter(
        (k) => ['created_at', 'email', 'contact'].indexOf(k) === -1
      );
    },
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
          link.setAttribute('download', 'export-waiver.csv');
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
      getFormInsights(this.form.id)
        .then((response) => {
          this.all_time = response.all_time;
          this.answers = response.answers;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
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
