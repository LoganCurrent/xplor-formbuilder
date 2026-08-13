<template>
  <div>
    <div
      class="header"
      v-if="(!loading && most_clicked.length) || query.length"
    >
      <h1>Most Clicked</h1>
    </div>
    <div v-if="(results.data && results.data.length) || query.length">
      <BrandbotTable
        :data="most_clicked"
        style="width: 100%"
        :showSkeletonLoading="loading"
      >
        <BrandbotTableColumn label="Link" width="300px">
          <template #default="scope">
            <div
              style="
                text-overflow: ellipsis;
                overflow: hidden;
                white-space: nowrap;
              "
            >
              <a :href="scope.row.link" target="_blank">{{ scope.row.link }}</a>
            </div>
          </template>
        </BrandbotTableColumn>
        <BrandbotTableColumn
          label="Count"
          fixed="right"
          align="right"
          width="100px"
        >
          <template #default="scope">
            {{ $filters.prettyNumber(scope.row.count) }}
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>

      <div class="header">
        <h1>Clicked</h1>
      </div>

      <BrandbotTable
        :data="results.data"
        style="width: 100%"
        :showSkeletonLoading="loading"
      >
        <BrandbotTableColumn label="Email Address" width="250px">
          <template #header>
            <ApolloInput
              v-model="query"
              size="mini"
              placeholder="Search"
              @change="searchData"
            />
          </template>
          <template #default="scope">
            <a :href="'/contacts/' + scope.row.contact_uuid" target="_blank">{{
              scope.row.email
            }}</a>
          </template>
        </BrandbotTableColumn>
        <BrandbotTableColumn label="Link" width="300px">
          <template #default="scope">
            <div
              style="
                text-overflow: ellipsis;
                overflow: hidden;
                white-space: nowrap;
              "
            >
              <a :href="scope.row.link" target="_blank">{{ scope.row.link }}</a>
            </div>
          </template>
        </BrandbotTableColumn>
        <BrandbotTableColumn
          label="Last Click At"
          fixed="right"
          align="right"
          width="180px"
        >
          <template #default="scope">
            {{ $filters.humanDateTime(scope.row.latest_timestamp) }}
          </template>
        </BrandbotTableColumn>
      </BrandbotTable>
      <div style="margin-top: 2rem">
        <ApolloPagination
          :totalItems="results.total"
          :rowsPerPage="results.per_page"
          :currentPage="page"
          @pageChange="currentPage"
        />
      </div>
    </div>

    <div
      class="illustration"
      v-if="!loading && results.data && !results.data.length && !query.length"
    >
      <img
        src="https://assets.brandbot.com/public/empty-states/analytics-clicked.svg"
      />
    </div>
  </div>
</template>
<script>
import _ from 'lodash';
import * as api from '@/api';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';

export default {
  components: {
    ApolloPagination,
  },
  props: ['typeUuid'],
  data() {
    return {
      query: '',
      loading: true,
      results: {},
      most_clicked: [],
      page: 1,
    };
  },
  created() {
    this.fetchData();
  },
  methods: {
    searchData: _.debounce(function customFunc() {
      api
        .emailPerformanceContacts(this.typeUuid, 'click', this.page, this.query)
        .then((response) => {
          this.results = response.contacts;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    }, 200),
    fetchData() {
      this.loading = true;
      api
        .emailPerformanceContacts(this.typeUuid, 'click', this.page, this.query)
        .then((response) => {
          this.results = response.contacts;
          this.most_clicked = response.most_clicked;
          this.loading = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    nextPage() {
      this.page += 1;
      this.fetchData();
    },
    prevPage() {
      this.page = this.page - 1;
      this.fetchData();
    },
    currentPage(page) {
      this.page = page;
      this.fetchData();
    },
  },
};
</script>
<style lang="scss" scoped>
.header {
  margin-top: 1.25rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

h1 {
  text-transform: capitalize;
  font-size: 1.25rem;
  font-weight: normal;
  color: #212b36;
  line-height: 1.5rem;
}

.illustration img {
  display: block;
  margin-left: auto;
  margin-right: auto;
  width: 10rem;
  margin-bottom: 2rem;
}
</style>
