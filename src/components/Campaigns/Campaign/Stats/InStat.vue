<template>
  <div>
    <div class="stats-header">
      <h1>In Automation</h1>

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
            text: 'Do Not Disturb',
            icon: 'moon',
            onClick: toggleDNDModal,
            disable: shouldDisable(),
          },
        ]"
        :show="showActionBar"
        :selected="allSelectedContacts.length"
      />
      <ContactsTable
        v-model="allSelectedContacts"
        :headers="headers"
        :data="tableRows"
        :onButtonClick="openContactActivity"
        :has-select-column="true"
        :total-pages="totalPages"
        :onPageChange="onPageChange"
        :per-page="perPage"
        @perPageLimitChange="handlePerPageChange"
        :loading="loading"
      />
    </div>
    <ContactActivity
      v-if="show_contact_activity"
      :campaign="campaign"
      :contact="selectedContact"
    />
    <DoNotDisturbModal
      data-testid="do-not-disturb-modal"
      v-if="showDoNotDisturbModal"
      :campaign="campaign"
      :selectedContacts="allSelectedContacts"
      :refreshContent="refreshCampaign"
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
import DoNotDisturbModal from '../DoNotDisturbModal.vue';
import RemoveFromCampaignConfirmationModal from '../RemoveFromCampaignConfirmationModal.vue';
import ActionToolbar from '../Shared/ActionToolbar.vue';
import ContactsTable from '../Shared/Table.vue';
import DnDModalActions from './DnDModalActions';
import SearchBar from '../Shared/SearchBar.vue';
import PerPageMixin from './PerPageMixin';
import CampaignStatsRefreshMixin from './CampaignStatsRefreshMixin';

export default {
  props: ['campaign'],
  components: {
    ContactActivity,
    ContactsTable,
    ActionToolbar,
    DoNotDisturbModal,
    RemoveFromCampaignConfirmationModal,
    SearchBar,
  },
  mixins: [DnDModalActions, PerPageMixin, CampaignStatsRefreshMixin],
  data() {
    return {
      loading: true,
      show_contact_activity: false,
      showDoNotDisturbModal: false,
      selectedContact: null,
      query: '',
      contacts: null,
      allSelectedContacts: [],
      totalPages: 0,
      perPage: 10,
      headers: [
        {
          key: 'name',
          label: 'Name',
          tags: [
            {
              label: 'DND',
              condition: (row) => row.dnd_on,
            },
          ],
          width: '400',
          url: (row) => `/contacts/${row.uuid}`,
        },
        { key: 'enrolled_at', label: 'Automation entry date' },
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
    showActionBar() {
      return this.allSelectedContacts && this.allSelectedContacts.length > 0;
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
          ...contact,
        })) || []
      );
    },
  },
  methods: {
    openContactActivity(contact) {
      this.selectedContact = contact;
      this.show_contact_activity = true;
    },
    fetchContacts(page = 0, query = '') {
      this.loading = true;
      const perPageLimit = this.perPage;
      api
        .enrolledContactsCampaign(this.campaign.id, page, query, perPageLimit)
        .then((response) => {
          this.contacts = response.contacts;
          this.totalPages = response.contacts?.last_page ?? 0;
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
    onPageChange(data) {
      const page = data?.detail;
      this.fetchContacts(page, this.query);
    },
    deleteFromCampaign(permanentlyRemove) {
      if (!this.$store.getters.featureFlags.enableRemoveFromCampaign) {
        if (
          !confirm(
            'Are you sure you want to delete these contacts from the campaign? This is irreversible.'
          )
        ) {
          return;
        }
      }

      this.loading = true;

      const payload = {
        contact_ids: this.allSelectedContacts,
        ...(this.$store.getters.featureFlags.enableRemoveFromCampaign && {
          permanently_remove: permanentlyRemove,
        }),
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
          this.loading = false;
        })
        .finally(() => {
          if (this.$store.getters.featureFlags.enableRemoveFromCampaign) {
            EventBus.$emit('remove_from_campaign_confirmation_modal.close');
            // Stat list already refreshed via campaign.change.stat_values (page 0).
            this.refreshCampaign({ skipContactFetch: true });
          }
        });
    },
    toggleDNDModal() {
      this.showDoNotDisturbModal = true;
    },
    toggleRemoveModal() {
      this.showRemoveFromCampaignConfirmationModal = true;
    },
    refreshCampaign(options = {}) {
      const { skipContactFetch = false } = options;
      EventBus.$emit('campaign.refresh');
      this.allSelectedContacts = [];
      if (!skipContactFetch) {
        this.fetchContacts(this.contacts?.current_page, this.query);
      }
    },
    shouldDisable() {
      const dndEnabled = (this.contacts?.data ?? []).some(
        (c) => this.allSelectedContacts.includes(c.id) && c.dnd_on
      );
      return dndEnabled;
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

.actions {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.25rem;
}
</style>
