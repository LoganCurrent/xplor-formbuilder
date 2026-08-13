<template>
  <div>
    <div class="stats-header">
      <h1>Removed from automation</h1>
      <SearchBar
        v-model="query"
        placeholder="Search"
        @search="searchContacts"
      />
    </div>
    <div class="main-content">
      <ActionToolbar
        :show="selectedLength > 0"
        :buttons="[
          {
            text: 'Allow Re-enter',
            icon: 'person-add',
            onClick: allowReenter,
          },
        ]"
      />
      <ContactsTable
        v-model="selectedContacts"
        :headers="headers"
        :data="tableRows"
        :onButtonClick="onButtonClick"
        :has-select-column="true"
        :total-pages="totalPages"
        :onPageChange="pageChange"
        :per-page="perPage"
        @perPageLimitChange="handlePerPageChange"
        :loading="loading"
      />
    </div>
    <ContactActivity
      v-if="show_contact_activity"
      :campaign="campaign"
      :contact="activeContact"
    />
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import ContactActivity from '../ContactActivity.vue';
import ActionToolbar from '../Shared/ActionToolbar.vue';
import ContactsTable from '../Shared/Table.vue';
import SearchBar from '../Shared/SearchBar.vue';
import PerPageMixin from './PerPageMixin';
import CampaignStatsRefreshMixin from './CampaignStatsRefreshMixin';
export default {
  props: ['campaign'],
  mixins: [PerPageMixin, CampaignStatsRefreshMixin],
  components: {
    ContactActivity,
    ContactsTable,
    ActionToolbar,
    SearchBar,
  },

  data() {
    return {
      loading: true,
      show_contact_activity: false,
      activeContact: null,
      selectedContacts: [],
      query: '',
      contacts: null,
      perPage: 10,
      totalPages: 0,
      contactsCurrentPage: 0,
      headers: [
        { key: 'name', label: 'Name', url: (row) => `/contacts/${row.uuid}` },
        { key: 'removed_at', label: 'Removed at' },
        {
          key: 'sms_subscription',
          label: 'SMS Subscription',
        },
        {
          key: 'email_subscription',
          label: 'Email Subscription',
        },
        {
          key: 'button',
          width: '150',
          label: 'See Activity',
          displayLabel: false,
        },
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
  computed: {
    tableRows() {
      return (this.contacts ?? []).map(
        ({
          first_name,
          last_name,
          removed_at,
          unsubscribed_at,
          unsubscribed_sms_at,
          id,
          ...rest
        }) => ({
          name: `${first_name} ${last_name}`,
          removed_at: this.$filters.humanDate(removed_at),
          sms_subscription: unsubscribed_sms_at ? 'Unsubscribed' : 'Subscribed',
          email_subscription: unsubscribed_at ? 'Unsubscribed' : 'Subscribed',
          selected: this.selectedContacts.includes(id),
          ...rest,
          id,
        })
      );
    },
    selectedLength() {
      return this.selectedContacts.length;
    },
  },
  methods: {
    onButtonClick(contact) {
      this.activeContact = contact;
      this.show_contact_activity = true;
    },
    pageChange(data) {
      const page = data.detail;
      this.fetchContacts(page);
    },
    fetchContacts(page = 0, query = '') {
      let perPageLimit = this.perPage;
      this.loading = true;
      api
        .getRemovedContacts(this.campaign.id, page, query, perPageLimit)
        .then((response) => {
          this.contacts = response.data;
          this.contactsCurrentPage = page;
          this.totalPages = response.last_page ?? 0;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loading = false;
        });
    },
    allowReenter() {
      this.loading = true;
      api
        .allowReenter(this.selectedContacts, this.campaign.id)
        .then(() => {
          this.$message({
            type: 'success',
            message: 'Removed from permanently removed list',
          });
          this.loading = false;
          EventBus.$emit('campaign.change.stat_values', {
            page: 0,
            query: '',
          });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          EventBus.$emit('campaign.refresh');
        });
    },
    searchContacts() {
      this.fetchContacts(0, this.query);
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
.illustration img {
  display: block;
  margin-left: auto;
  margin-right: auto;
  width: 10rem;
  margin-bottom: 2rem;
}
.main-content {
  margin-top: 1rem;
}
.xpl-pagination__pager {
  justify-content: flex-end;
}
</style>
