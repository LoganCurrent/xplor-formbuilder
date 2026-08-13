<template>
  <div>
    <a href="#" class="go-back" @click.prevent="closeStat"
      ><ApolloIcon icon="chevron-left" /> Go back</a
    >
    <div class="header bb-form-item">
      <h1>{{ stat === 'created' ? 'Scheduled' : 'Sent' }}</h1>
      <form @submit.prevent v-if="!loading && contacts?.data?.length">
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
    <div class="datatable" v-if="!loading && filteredResults.length">
      <table class="table bb-datatable">
        <thead>
          <tr>
            <td>Contact</td>
            <td class="text-right">
              {{ stat === 'created' ? 'Scheduled For' : 'Sent At' }}
            </td>
          </tr>
        </thead>
        <tbody>
          <template v-if="!loading">
            <tr v-for="result in filteredResults" :key="result.id">
              <td>
                <router-link :to="'/contacts/' + result.uuid">{{
                  result.email
                }}</router-link>
              </td>
              <td class="text-right">
                {{ $filters.humanDate(result.scheduled_at, false) }}
              </td>
            </tr>
          </template>
        </tbody>
      </table>
      <div v-if="contacts && contacts.last_page > 1" style="margin-top: 1rem">
        <ApolloPagination
          :totalItems="contacts.total"
          :rowsPerPage="contacts.per_page"
          :currentPage="contacts.current_page"
          @pageChange="onPageChange"
        />
      </div>
    </div>
    <div class="illustration" v-if="!loading && !filteredResults.length">
      <img src="https://assets.brandbot.com/public/empty-states/no-sms.svg" />
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';

export default {
  components: {
    ApolloPagination,
  },
  props: ['stat', 'campaignItemId'],
  data() {
    return {
      loading: true,
      contacts: null,
      query: '',
    };
  },
  created() {
    this.fetchStats(1);
  },
  computed: {
    filteredResults() {
      if (!this.contacts || !this.contacts.data) {
        return [];
      }
      if (this.query.length) {
        return this.contacts.data.filter(
          (r) => r.email.toLowerCase().indexOf(this.query.toLowerCase()) > -1
        );
      }
      return this.contacts.data;
    },
  },
  methods: {
    closeStat() {
      EventBus.$emit('sms_stat.close');
    },
    fetchStats(page = 1) {
      this.loading = true;
      const apiCall =
        this.stat === 'created'
          ? api.contactsCreatedSms(this.campaignItemId, page)
          : api.contactsSentSms(this.campaignItemId, page);
      apiCall
        .then((response) => {
          this.contacts = response.contacts;
          this.loading = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.loading = false;
        });
    },
    onPageChange(page) {
      this.fetchStats(page);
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
