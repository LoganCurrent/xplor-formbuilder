<template>
  <div>
    <div class="stats-header">
      <div>
        <h1 style="cursor: default">
          Contacts that were skipped
          <ApolloTooltip
            position="right"
            text="Contacts are skipped when they met the enrollment rule(s) at a time when the campaign was not live."
          >
            <xpl-icon icon="circle-info" title="Info" />
          </ApolloTooltip>
        </h1>
      </div>
      <SearchBar
        v-model="query"
        placeholder="Search"
        @search="searchContacts"
      />
    </div>
    <div class="mt-3">
      <ContactsTable
        :headers="headers"
        :data="tableRows"
        :total-pages="totalPages"
        :onPageChange="onPageChange"
        :loading="loading"
        :per-page="perPage"
        @perPageLimitChange="handlePerPageChange"
      />
    </div>
    <ContactActivity
      v-if="show_contact_activity"
      :campaign="campaign"
      :contact="selectedContact"
    />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import _ from 'lodash';
import ContactActivity from '../ContactActivity.vue';
import ContactsTable from '../Shared/Table.vue';
import SearchBar from '../Shared/SearchBar.vue';
import PerPageMixin from './PerPageMixin';
import CampaignStatsRefreshMixin from './CampaignStatsRefreshMixin';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
export default {
  props: ['campaign'],
  components: {
    ContactActivity,
    ContactsTable,
    SearchBar,
    ApolloTooltip,
  },
  mixins: [PerPageMixin, CampaignStatsRefreshMixin],
  data() {
    return {
      loading: true,
      show_contact_activity: false,
      selectedContact: null,
      query: '',
      contacts: null,
      perPage: 10,
      select_all: false,
      totalPages: 0,
      headers: [
        { key: 'name', label: 'Name', url: (row) => `/contacts/${row.uuid}` },
        { key: 'email', label: 'Email' },
      ],
    };
  },
  mounted() {
    EventBus.$on('contact_activity.sidebar.close', () => {
      this.show_contact_activity = false;
    });
  },
  created() {
    this.fetchContacts();
  },
  beforeUnmount() {
    EventBus.$off('contact_activity.sidebar.close');
  },
  watch: {
    query() {
      this.searchContacts();
    },
  },
  computed: {
    tableRows() {
      return (this.contacts?.data ?? []).map(
        ({ first_name, last_name, email, id, ...rest }) => ({
          name: first_name ? `${first_name} ${last_name}` : email,
          email: email,
          ...rest,
          id,
        })
      );
    },
  },
  methods: {
    async fetchContacts(page = 0, query = '') {
      try {
        this.loading = true;
        const perPageLimit = this.perPage;
        const response = await api.fetchSkippedContacts(
          this.campaign.id,
          page,
          query,
          perPageLimit
        );
        this.contacts = response.contacts;
        this.select_all = false;
        this.totalPages = response.contacts.last_page ?? 0;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.loading = false;
      }
    },
    searchContacts: _.debounce(function debounce() {
      this.fetchContacts(0, this.query);
    }, 1000),
    onPageChange(data) {
      const page = data.detail;
      this.fetchContacts(page, this.query);
    },
  },
};
</script>
<style lang="scss" scoped>
.stats-header {
  display: flex;
  justify-content: space-between;
}

h1 {
  font-size: 1.25rem;
  color: rgb(33, 43, 54);
}
</style>
