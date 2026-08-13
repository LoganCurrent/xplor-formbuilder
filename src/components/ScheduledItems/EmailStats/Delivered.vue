<template>
  <div>
    <div class="header">
      <h1>Delivered</h1>
      <form @submit.prevent>
        <div class="input-group">
          <span class="input-group-addon">
            <ApolloIcon icon="magnifier" :size="16" />
          </span>
          <input
            type="search"
            name="query"
            v-model.trim="query"
            class="form-control"
            placeholder="Search"
          />
        </div>
      </form>
    </div>
    <div class="datatable">
      <table class="table bb-datatable">
        <thead>
          <tr>
            <td>Email Address</td>
            <td class="text-right">Delivered At</td>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td class="text-center" colspan="2">
              <BBLoader width="16px" height="16px" />
            </td>
          </tr>
          <template v-if="!loading">
            <tr v-for="result in filteredResults" :key="result.contact_uuid">
              <td>
                <router-link :to="'/contacts/' + result.contact_uuid">{{
                  result.email
                }}</router-link>
              </td>
              <td class="text-right">
                {{ $filters.humanDateTime(result.latest_timestamp) }}
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  props: ['typeUuid'],
  data() {
    return {
      loading: true,
      results: [],
      query: '',
    };
  },
  created() {
    api
      .emailPerformanceContacts(this.typeUuid, 'delivered')
      .then((response) => {
        this.results = response.contacts;
        this.loading = false;
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });
  },
  computed: {
    filteredResults() {
      if (this.query.length) {
        return this.results.filter(
          (r) => r.email.toLowerCase().indexOf(this.query.toLowerCase()) > -1
        );
      }

      return this.results;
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
</style>
