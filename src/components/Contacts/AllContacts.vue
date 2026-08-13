<template>
  <transition name="fade">
    <BrandbotAppView>
      <template #sidebar>
        <div style="height: 100%; background-color: white; font-size: 2rem">
          <ContactsSidebar
            :listGroups="listGroups"
            :showDeleteButtons="false"
            :showAddButton="false"
            @select-all-contacts="handleAllContactsSelection"
            @select-group="handleGroupSelection"
          />
        </div>
      </template>

      <template #default>
        <div>
          <div
            class="allcontacts-header"
            v-if="!filters.add_contacts && !filters.unsubscribe_contacts"
          >
            <div
              :class="[filters.all ? 'header-item active' : 'header-item']"
              @click.stop="toggleTab('all')"
            >
              All Contacts
              <span>({{ $filters.prettyNumber(segments.all) }})</span>
            </div>
            <div
              :class="[
                filters.subscribed ? 'header-item active' : 'header-item',
              ]"
              @click.stop="toggleTab('subscribed')"
            >
              All Email Subscribed
              <span>({{ $filters.prettyNumber(segments.subscribed) }})</span>
            </div>
            <div
              :class="[filters.last_30 ? 'header-item active' : 'header-item']"
              @click.stop="toggleTab('last_30')"
            >
              Last 30 Days
              <span>({{ $filters.prettyNumber(segments.last_30) }})</span>
            </div>
            <div
              :class="[
                filters.unsubscribed ? 'header-item active' : 'header-item',
              ]"
              @click.stop="toggleTab('unsubscribed')"
            >
              Unsubscribed Email
              <span>({{ $filters.prettyNumber(segments.unsubscribed) }})</span>
            </div>
            <div
              :class="filters.archived ? 'header-item active' : 'header-item'"
              @click.stop="toggleTab('archived')"
            >
              Archived
              <span>({{ $filters.prettyNumber(segments.archived || 0) }})</span>
            </div>
          </div>
          <div class="container-fluid contacts">
            <Subscribed
              :count="segments.subscribed"
              v-if="filters.subscribed"
            />
            <All :count="segments.all" v-if="filters.all" />
            <Last30 :count="segments.last_30" v-if="filters.last_30" />
            <Unsubscribed
              :count="segments.unsubscribed"
              v-if="filters.unsubscribed"
            />
            <Archived :count="segments.archived || 0" v-if="filters.archived" />
            <AddContacts v-if="filters.add_contacts" />
            <UnsubscribeContacts v-if="filters.unsubscribe_contacts" />
          </div>
        </div>
      </template>
    </BrandbotAppView>
  </transition>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import Subscribed from './AllContacts/Subscribed.vue';
import All from './AllContacts/All.vue';
import Last30 from './AllContacts/Last30.vue';
import Unsubscribed from './AllContacts/Unsubscribed.vue';
import Archived from './AllContacts/Archived.vue';
import AddContacts from './AddContacts/AddContacts.vue';
import UnsubscribeContacts from './UnsubscribeContacts/UnsubscribeContacts.vue';
import ContactsSidebar from '@/components/ContactsV2/ContactsSidebar.vue';
import BrandbotAppView from '@/components/lib/BrandbotAppView.vue';

export default {
  components: {
    Subscribed,
    All,
    Last30,
    Unsubscribed,
    Archived,
    AddContacts,
    UnsubscribeContacts,
    BrandbotAppView,
    ContactsSidebar,
  },
  data() {
    return {
      filters: {
        all: true,
        subscribed: false,
        last_30: false,
        unsubscribed: false,
        archived: false,
        add_contacts: false,
        unsubscribe_contacts: false,
      },
      segments: {},
      listGroups: [],
    };
  },
  mounted() {
    this.fetchContactSegments();

    EventBus.$on('contacts.add_contacts', () => {
      this.toggleTab('add_contacts');
    });

    EventBus.$on('contacts.unsubscribe_contacts', () => {
      this.toggleTab('unsubscribe_contacts');
    });

    EventBus.$on('contacts.all_contacts', () => {
      this.toggleTab('subscribed');
    });

    EventBus.$on('contacts.segments.refresh', () => {
      this.fetchContactSegments();
    });

    this.fetchListGroups();
  },
  beforeUnmount() {
    EventBus.$off('contacts.add_contacts');
    EventBus.$off('contacts.unsubscribe_contacts');
    EventBus.$off('contacts.all_contacts');
    EventBus.$off('contacts.segments.refresh');
  },
  methods: {
    toggleTab(tab) {
      Object.keys(this.filters).forEach((filter) => {
        this.filters[filter] = false;
      });

      this.filters[tab] = true;
    },
    handleAllContactsSelection() {
      if (this.$route.path !== '/contacts/') {
        this.$router.push('/contacts/');
      }
    },
    handleGroupSelection(group) {
      if (group === null) {
        const targetPath = '/contacts/lists';
        if (this.$route.path !== targetPath) {
          this.$router.push(targetPath);
        }
      } else {
        const targetPath = `/contacts/lists?group=${group.id}`;
        if (this.$route.fullPath !== targetPath) {
          this.$router.push(targetPath);
        }
      }
    },
    fetchContactSegments() {
      api
        .getContactSegments()
        .then((response) => {
          this.segments = response.segments;
        })
        .catch(() => {
          this.$message({
            type: 'error',
            message:
              'Something wrong happened while trying to fetch data for Contacts...',
          });
        });
    },
    fetchListGroups() {
      api
        .getListGroups()
        .then((response) => {
          this.listGroups = response.list_groups;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.container-fluid {
  padding: 0;
  padding-left: 2rem;
  padding-right: 2rem;
}

.allcontacts-header {
  background-color: var(--xpl-color-gray-400);
  padding-left: 1.5rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  display: flex;
  align-items: center;
  margin-bottom: 1.5rem;
}

.header-item {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: #8b9bac;
  margin-right: 1.5rem;
  cursor: pointer;
  font-weight: 400;
  transition: all 150ms ease-in-out;
  padding: 4px 8px;
}

.header-item span {
  color: #8b9bac;
}

.header-item.active,
.header-item:hover {
  color: #1d364b;
  background: #d4d5de;
  border-radius: 6px;
}

.header-item:last-child {
  margin-right: 0;
}
</style>
