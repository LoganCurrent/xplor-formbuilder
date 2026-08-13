<template>
  <div>
    <div class="stats-header">
      <h1>Do Not Disturb contacts</h1>
      <SearchBar
        v-model="query"
        placeholder="Search"
        @search="searchContacts"
      />
    </div>
    <div class="main-content">
      <ActionToolbar
        :buttons="[
          {
            text: 'Unmute',
            icon: 'person-add',
            onClick: toggleUnmuteDNDModal,
          },
        ]"
        :show="selectedLength > 0"
        :selected="selectedLength"
      />
      <ContactsTable
        v-model="selectedContacts"
        :headers="headers"
        :data="tableRows"
        :onButtonClick="onButtonClick"
        :has-select-column="true"
        :total-pages="totalPages"
        :onPageChange="pageChange"
        :loading="loading"
        :per-page="perPage"
        @perPageLimitChange="handlePerPageChange"
      />
    </div>
    <ContactActivity
      v-if="show_contact_activity"
      :campaign="campaign"
      :contact="activeContact"
    />
    <UnmuteDoNotDisturbModal
      data-testid="unmute-do-not-disturb-modal"
      v-if="showUnmuteDoNotDisturbModal"
      :campaign="campaign"
      :selectedContacts="selectedContacts"
      :refreshContent="refreshCampaign"
    />
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import ContactActivity from '../ContactActivity.vue';
import ActionToolbar from '../Shared/ActionToolbar.vue';
import ContactsTable from '../Shared/Table.vue';
import UnmuteDoNotDisturbModal from '../UnmuteDoNotDisturbModal.vue';
import SearchBar from '../Shared/SearchBar.vue';
import PerPageMixin from './PerPageMixin';
import CampaignStatsRefreshMixin from './CampaignStatsRefreshMixin';

export default {
  props: ['isAlternativeExit', 'campaign'],
  mixins: [PerPageMixin, CampaignStatsRefreshMixin],
  components: {
    ContactActivity,
    ContactsTable,
    ActionToolbar,
    UnmuteDoNotDisturbModal,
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
      select_all: false,
      perPage: 10,
      showUnmuteDoNotDisturbModal: false,
      totalPages: 0,
      contactsCurrentPage: 0,
      headers: [
        { key: 'name', label: 'Name', url: (row) => `/contacts/${row.uuid}` },
        { key: 'dnd_start', label: 'DND Start' },
        { key: 'dnd_until', label: 'DND End' },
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
    EventBus.$on('unmute_do_not_disturb_modal.close', () => {
      this.showUnmuteDoNotDisturbModal = false;
    });
  },
  created() {
    this.fetchContacts();
  },
  beforeUnmount() {
    EventBus.$off('contact_activity.sidebar.close');
    EventBus.$off('unmute_do_not_disturb_modal.close');
  },
  computed: {
    tableRows() {
      return (this.contacts ?? []).map(
        ({
          first_name,
          last_name,
          unsubscribed_at,
          unsubscribed_sms_at,
          dnd_start,
          dnd_until,
          id,
          email,
          ...rest
        }) => ({
          name: this.formatContactName(first_name, last_name, email),
          dnd_start: this.$filters.humanDate(dnd_start),
          dnd_until: dnd_until ? this.$filters.humanDate(dnd_until) : '-',
          sms_subscription: unsubscribed_sms_at ? 'Unsubscribed' : 'Subscribed',
          email_subscription: unsubscribed_at ? 'Unsubscribed' : 'Subscribed',
          selected:
            this.selectedContacts.includes('all') ||
            this.selectedContacts.includes(id),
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
    formatContactName(firstName, lastName, email) {
      if (firstName && lastName) {
        return `${firstName} ${lastName}`;
      }

      if (firstName || lastName) {
        return `${firstName || ''}${lastName || ''} (${email})`.trim();
      }

      return email || 'Unknown';
    },
    onButtonClick(contact) {
      this.activeContact = contact;
      this.show_contact_activity = true;
    },
    toggleUnmuteDNDModal() {
      this.showUnmuteDoNotDisturbModal = true;
    },
    refreshCampaign(options = {}) {
      const { skipContactFetch = false } = options;
      EventBus.$emit('campaign.refresh');
      this.selectedContacts = [];
      if (!skipContactFetch) {
        this.fetchContacts(this.contactsCurrentPage, this.query);
      }
    },
    pageChange(data) {
      const page = data.detail;
      this.fetchContacts(page);
    },
    searchContacts() {
      this.fetchContacts(0, this.query);
    },

    fetchContacts(page = 0, query = '') {
      this.loading = true;
      let perPageLimit = this.perPage;
      api
        .getContactsInDndMode(this.campaign.id, page, query, perPageLimit)
        .then((response) => {
          this.contacts = response.data;
          this.contactsCurrentPage = page;
          this.totalPages = response.last_page ?? 0;
          this.loading = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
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

.input-group-addon {
  border-radius: 73px 0 0 73px;
}

.input-group {
  ::v-deep .form-control {
    border-radius: 0 73px 73px 0;
  }
}
</style>
