<template>
  <div>
    <div class="stats-header">
      <h1>Goal</h1>

      <SearchBar
        v-model="query"
        placeholder="Search"
        @search="searchContacts"
      />
    </div>
    <div class="mt-3">
      <ActionToolbar
        :buttons="[
          {
            text: 'Remove from Automation',
            icon: 'trash',
            state: 'warning',
            onClick: toggleRemoveModal,
          },
          {
            text: 'Put back in the Automation',
            icon: 'plus',
            onClick: putBack,
            show: $store.getters.isStaff,
          },
        ]"
        :show="selectedLength > 0 && !isLoading"
        :selected="selectedLength"
      />
      <ContactsTable
        v-model="allSelectedContacts"
        :has-select-column="true"
        :headers="headers"
        :data="tableRows"
        :onButtonClick="openContactActivity"
        :total-pages="totalPages"
        :onPageChange="onPageChange"
        :loading="loading || isLoading"
        :per-page="perPage"
        @perPageLimitChange="handlePerPageChange"
      />
    </div>
    <ContactActivity
      v-if="show_contact_activity"
      :campaign="campaign"
      :contact="selectedContact"
    />
    <RemoveFromCampaignConfirmationModal
      data-testid="remove-from-campaign-confirmation-modal"
      v-if="showRemoveFromCampaignConfirmationModal"
      :campaign="campaign"
      :selectedContacts="allSelectedContacts"
      :deleteFromCampaign="deleteFromCampaign"
    />
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import _ from 'lodash';
import ContactActivity from '../ContactActivity.vue';
import RemoveFromCampaignConfirmationModal from '../RemoveFromCampaignConfirmationModal.vue';
import ActionToolbar from '../Shared/ActionToolbar.vue';
import ContactsTable from '../Shared/Table.vue';
import DnDModalActions from './DnDModalActions';
import SearchBar from '../Shared/SearchBar.vue';
import PerPageMixin from './PerPageMixin';
import CampaignStatsRefreshMixin from './CampaignStatsRefreshMixin';
export default {
  props: ['campaign', 'isAlternativeExit'],
  components: {
    ContactActivity,
    ContactsTable,
    ActionToolbar,
    RemoveFromCampaignConfirmationModal,
    SearchBar,
  },
  mixins: [DnDModalActions, PerPageMixin, CampaignStatsRefreshMixin],
  data() {
    return {
      loading: true,
      isLoading: false,
      show_contact_activity: false,
      selectedContact: null,
      query: '',
      contacts: null,
      perPage: 10,
      select_all: false,
      allSelectedContacts: [],
      totalPages: 0,
      headers: [
        { key: 'name', label: 'Name', url: (row) => `/contacts/${row.uuid}` },
        { key: 'goal_name', label: 'Goal name' },
        { key: 'enrolled_at', label: 'Goal date' },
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
      showRemoveFromCampaignConfirmationModal: false,
    };
  },
  mounted() {
    EventBus.$on('contact_activity.sidebar.close', () => {
      this.show_contact_activity = false;
    });
    EventBus.$on('goal_contacts.refresh', () => {
      this.fetchContacts();
    });
  },
  created() {
    this.fetchContacts();
  },
  beforeUnmount() {
    EventBus.$off('contact_activity.sidebar.close');
    EventBus.$off('goal_contacts.refresh');
  },
  watch: {
    query() {
      this.searchContacts();
    },
    isAlternativeExit() {
      this.allSelectedContacts = [];
      this.fetchContacts();
    },
  },
  computed: {
    selectedContacts() {
      return this.contacts.data.filter((c) => c.selected);
    },
    tableRows() {
      return (
        this.contacts?.data?.map((contact) => ({
          name: contact.first_name
            ? `${contact.first_name} ${contact.last_name}`
            : contact.email,
          enrolled_at: this.$filters.humanDate(contact.enrolled_at),
          sms_subscription: contact.unsubscribed_sms_at
            ? 'Unsubscribed'
            : 'Subscribed',
          email_subscription: contact.unsubscribed_at
            ? 'Unsubscribed'
            : 'Subscribed',
          goal_name: contact.goal_name,
          ...contact,
        })) || []
      );
    },
    selectedLength() {
      return this.allSelectedContacts.length;
    },
    hasContacts() {
      return !this.loading && this.contacts && this.contacts.data?.length;
    },
  },
  methods: {
    selectAll() {
      this.contacts = {
        ...this.contacts,
        data: this.contacts.data.map((c) => ({
          ...c,
          selected: !this.select_all,
        })),
      };
      this.select_all = !this.select_all;
    },
    putBack() {
      this.isLoading = true;
      const payload = {
        campaign_id: this.campaign.id,
        contact_ids: this.allSelectedContacts,
      };

      api
        .restoreInCampaign(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response });
          this.allSelectedContacts = [];
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.isLoading = false;
          EventBus.$emit('campaign.refresh');
          EventBus.$emit('goal_contacts.refresh');
          this.allSelectedContacts = [];
        });
    },
    toggleContact(contact) {
      const hasSelected = Object.prototype.hasOwnProperty.call(
        contact,
        'selected'
      );
      if (!hasSelected) {
        this.contacts = {
          ...this.contacts,
          data: this.contacts.data.map((c) =>
            c === contact ? { ...c, selected: true } : c
          ),
        };
        return;
      }
      this.contacts = {
        ...this.contacts,
        data: this.contacts.data.map((c) =>
          c === contact ? { ...c, selected: !c.selected } : c
        ),
      };
    },
    fetchContacts(page = 0, query = '') {
      this.loading = true;
      const perPageLimit = this.perPage;
      api
        .goalContactsCampaign(
          this.campaign.id,
          page,
          query,
          perPageLimit,
          this.isAlternativeExit
        )
        .then((response) => {
          this.contacts = response.contacts;
          this.totalPages = response.contacts?.last_page ?? 0;
          this.allSelectedContacts = [];
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loading = false;
        });
    },
    searchContacts: _.debounce(function debounce() {
      this.fetchContacts(0, this.query);
    }, 1000),
    previousPage() {
      if (this.contacts.current_page === 1) {
        return;
      }

      if (!this.contacts.prev_page_url) {
        return;
      }

      const page = this.contacts.prev_page_url.split('=')[1];
      this.fetchContacts(page);
    },
    nextPage() {
      if (this.contacts.current_page === this.contacts.last_page) {
        return;
      }

      if (!this.contacts.next_page_url) {
        return;
      }

      const page = this.contacts.next_page_url.split('=')[1];
      this.fetchContacts(page);
    },
    deleteFromCampaign() {
      // eslint-disable-next-line
      if (!this.$store.getters.featureFlags.enableRemoveFromCampaign) {
        if (
          !confirm(
            'Are you sure you want to delete these contacts from the campaign? This is irreversible.'
          )
        ) {
          return;
        }
      }

      const payload = {
        contact_ids: this.allSelectedContacts,
      };

      api
        .deleteContactsFromCampaign(this.campaign.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          EventBus.$emit('campaign.change.stat_values', {
            page: 0,
            query: '',
          });
          EventBus.$emit('campaign_item.refresh');
          this.allSelectedContacts = [];
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          EventBus.$emit('campaign.refresh');
          this.showRemoveFromCampaignConfirmationModal = false;
        });
    },
    openContactActivity(contact) {
      this.selectedContact = contact;
      this.show_contact_activity = true;
    },
    onPageChange(data) {
      const page = data.detail;
      this.fetchContacts(page, this.query);
    },
    toggleRemoveModal() {
      this.showRemoveFromCampaignConfirmationModal = true;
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
