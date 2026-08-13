<template>
  <div class="datatable">
    <form class="filters" @submit.prevent>
      <div class="input-group">
        <span class="input-group-addon">
          <ApolloIcon icon="magnifier" :size="16" />
        </span>
        <input
          type="search"
          name="query"
          v-model="query"
          class="form-control"
          placeholder="Search"
        />
      </div>
      <div v-if="selectedContacts.length" class="button-wrapper">
        <div
          class="dropdown"
          @click="
            funnel_management_dropdown = !funnel_management_dropdown;
            subscription_dropdown = false;
            tag_management_dropdown = false;
          "
          v-if="$store.getters.contextAccount.funnel_enabled"
        >
          <button type="button" class="xpl-button xpl-button--primary">
            Funnel Management
          </button>
          <div
            :class="['dropdown-menu', funnel_management_dropdown ? 'show' : '']"
          >
            <a
              href="#"
              @click="funnel_management_modal = 'add'"
              class="dropdown-item"
              >Add to Funnel Stage ({{
                $filters.prettyNumber(
                  !selectAllValid ? selectedContacts.length : count
                )
              }})</a
            >
            <a
              href="#"
              @click="funnel_management_modal = 'remove'"
              class="dropdown-item"
              >Remove from Funnel Stage ({{
                $filters.prettyNumber(
                  !selectAllValid ? selectedContacts.length : count
                )
              }})</a
            >
          </div>
        </div>
        <div
          class="dropdown"
          @click="
            tag_management_dropdown = !tag_management_dropdown;
            subscription_dropdown = false;
            funnel_management_dropdown = false;
          "
        >
          <button type="button" class="xpl-button xpl-button--primary">
            Tag Management
          </button>
          <div
            :class="['dropdown-menu', tag_management_dropdown ? 'show' : '']"
          >
            <a
              href="#"
              @click="tag_management_modal = 'tag'"
              class="dropdown-item"
              >Tag Selected ({{
                $filters.prettyNumber(
                  !selectAllValid ? selectedContacts.length : count
                )
              }})</a
            >
            <a
              href="#"
              @click="tag_management_modal = 'untag'"
              class="dropdown-item"
              >Untag Selected ({{
                $filters.prettyNumber(
                  !selectAllValid ? selectedContacts.length : count
                )
              }})</a
            >
          </div>
        </div>
        <div
          class="dropdown"
          @click="
            subscription_dropdown = !subscription_dropdown;
            tag_management_dropdown = false;
            funnel_management_dropdown = false;
          "
          v-if="!selectAllValid"
        >
          <button type="button" class="xpl-button xpl-button--secondary">
            Subscription Management
          </button>
          <div :class="['dropdown-menu', subscription_dropdown ? 'show' : '']">
            <a href="#" class="dropdown-item" @click.stop="unsubscribeContacts"
              >Unsubscribe Selected ({{ selectedContacts.length }})</a
            >
            <a href="#" class="dropdown-item" @click.stop="subscribeContacts"
              >Subscribe Selected ({{ selectedContacts.length }})</a
            >
          </div>
        </div>
        <xpl-button
          variant="primary"
          @click.stop="removeContacts"
          v-if="!selectAllValid"
          state="warning"
        >
          {{ `${contactActionLabel} (${selectedContacts.length})` }}
        </xpl-button>
      </div>
      <div class="xpl-buttons" v-else>
        <button
          type="button"
          class="xpl-button xpl-button--secondary"
          @click="bulkUnsubscribe"
        >
          Unsubscribe Contacts
        </button>
        <button
          type="button"
          class="xpl-button xpl-button--primary"
          @click="addNewContact"
        >
          Add Contacts
        </button>
      </div>
    </form>

    <div v-if="contacts.data">
      <table class="table bb-datatable contacts">
        <thead>
          <tr>
            <td>
              <ApolloCheckbox
                v-model="select_all"
                @update:modelValue="selectAll"
              />
            </td>
            <td @click="sort('email')">
              Email
              <ApolloIcon icon="chevron-up" v-if="sorting.email === 'asc'" />
              <ApolloIcon icon="chevron-down" v-if="sorting.email === 'desc'" />
            </td>
            <td @click="sort('fullname')">
              Name
              <ApolloIcon icon="chevron-up" v-if="sorting.fullname === 'asc'" />
              <ApolloIcon
                icon="chevron-down"
                v-if="sorting.fullname === 'desc'"
              />
            </td>
            <td @click="sort('source')">
              Source
              <ApolloIcon icon="chevron-up" v-if="sorting.source === 'asc'" />
              <ApolloIcon
                icon="chevron-down"
                v-if="sorting.source === 'desc'"
              />
            </td>
            <td @click="sort('created_at')">
              Date Added
              <ApolloIcon
                icon="chevron-up"
                v-if="sorting.created_at === 'asc'"
              />
              <ApolloIcon
                icon="chevron-down"
                v-if="sorting.created_at === 'desc'"
              />
            </td>
            <td @click="sort('sms_subscription')">
              SMS Subscription
              <ApolloIcon
                icon="chevron-up"
                v-if="sorting.sms_subscription === 'asc'"
              />
              <ApolloIcon
                icon="chevron-down"
                v-if="sorting.sms_subscription === 'desc'"
              />
            </td>
            <td @click="sort('email_subscription')">
              Email Subscription
              <ApolloIcon
                icon="chevron-up"
                v-if="sorting.email_subscription === 'asc'"
              />
              <ApolloIcon
                icon="chevron-down"
                v-if="sorting.email_subscription === 'desc'"
              />
            </td>
          </tr>
        </thead>
        <tbody>
          <tr class="select-all" v-if="select_all">
            <td colspan="7">
              <span v-if="!selectAllValid"
                ><a href="#" @click.prevent="selectAllValid = true"
                  >Click here to select all contacts</a
                ></span
              >
              <span v-if="selectAllValid"
                >You have selected {{ $filters.prettyNumber(count) }} contacts.
                <a
                  href="#"
                  @click.prevent="
                    selectAllValid = false;
                    select_all = false;
                  "
                  >Unselect</a
                ></span
              >
            </td>
          </tr>
          <tr
            v-for="contact in contacts.data"
            :class="[contact.selected ? 'selected' : '']"
            :key="contact.id"
          >
            <td>
              <ApolloCheckbox
                v-model="contact.selected"
                @update:modelValue="toggleContact"
              />
            </td>
            <td>
              <router-link :to="'/contacts/' + contact.uuid">{{
                $filters.maskEmail(contact.email, contact.fullname)
              }}</router-link>
            </td>
            <td>{{ contact.fullname }}</td>
            <td>
              {{ $filters.contactSource(contact.source, contact.metadata) }}
            </td>
            <td>{{ $filters.humanDate(contact.created_at) }}</td>
            <td class="text-capitalize text-muted">{{ smsMethod(contact) }}</td>
            <td class="text-right text-capitalize text-muted">
              {{ contactMethod(contact) }}
            </td>
          </tr>
        </tbody>
      </table>
      <div class="pages">
        <div class="pages-flip">
          <div class="page-left" @click="previousPage()">
            <ApolloIcon icon="arrow-left" />
          </div>
          <div class="page-right" @click="nextPage()">
            <ApolloIcon icon="arrow-right" />
          </div>
        </div>
        Page {{ contacts.current_page }} of {{ contacts.last_page }}
      </div>
      <MassTagModal
        v-if="tag_management_modal"
        :action="tag_management_modal"
        :contacts="selectedContacts"
        :allContacts="selectAllValid"
      />
      <MassFunnelModal
        v-if="funnel_management_modal"
        :action="funnel_management_modal"
        :contacts="selectedContacts"
        :allContacts="selectAllValid"
      />
    </div>
    <div v-else class="text-center">
      <BBLoader width="16px" height="16px" />
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import _ from 'lodash';
import MassFunnelModal from './MassFunnelModal.vue';
import MassTagModal from './MassTagModal.vue';

export default {
  props: ['filter', 'count'],
  components: {
    MassTagModal,
    MassFunnelModal,
  },
  data() {
    return {
      tag_management_modal: false,
      tag_management_dropdown: false,
      subscription_dropdown: false,
      funnel_management_dropdown: false,
      funnel_management_modal: false,
      query: '',
      select_all: false,
      selectAllValid: false,
      sorting: {
        email: 'asc',
        fullname: 'asc',
        source: 'asc',
        created_at: 'desc',
        sms_subscription: 'asc',
        email_subscription: 'asc',
      },
      sortPageFilterVal: '',
      contacts: {},
    };
  },
  mounted() {
    this.fetchContacts(0, '');

    EventBus.$on('mass_tag_modal.close', () => {
      this.tag_management_modal = false;
      this.selectAllValid = false;
      this.select_all = false;
    });

    EventBus.$on('mass_funnel_modal.close', () => {
      this.funnel_management_modal = false;
      this.tag_management_dropdown = false;
      this.selectAllValid = false;
      this.select_all = false;
    });
  },
  beforeUnmount() {
    EventBus.$off('mass_tag_modal.close');
    EventBus.$off('mass_funnel_modal.close');
  },
  watch: {
    query() {
      this.searchContacts();
    },
  },
  computed: {
    selectedContacts() {
      if (this.contacts.data) {
        return this.contacts.data.filter((c) => c.selected === true);
      }

      return [];
    },
    contactActionLabel() {
      return 'Archive Selected';
    },
  },
  methods: {
    addNewContact() {
      EventBus.$emit('contacts.add_contacts');
    },
    bulkUnsubscribe() {
      EventBus.$emit('contacts.unsubscribe_contacts');
    },
    removeContacts() {
      const actionType = 'archive';

      // eslint-disable-next-line
      if (
        !confirm(
          `Are you sure you want to ${actionType} ${this.selectedContacts.length} contact(s)?`
        )
      ) {
        return;
      }

      const payload = {
        contact_ids: this.selectedContacts.map((c) => c.id).join(','),
      };

      api
        .removeContacts(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchContacts();
          this.select_all = false;
          EventBus.$emit('contacts.segments.refresh');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    subscribeContacts() {
      // eslint-disable-next-line
      if (
        !confirm(
          `Are you sure you want to subscribe ${this.selectedContacts.length} contact(s)?`
        )
      ) {
        return;
      }

      const payload = {
        contact_ids: this.selectedContacts.map((c) => c.id).join(','),
      };

      api
        .subscribeContacts(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchContacts();
          this.select_all = false;
          this.subscription_dropdown = false;
          EventBus.$emit('contacts.segments.refresh');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    unsubscribeContacts() {
      // eslint-disable-next-line
      if (
        !confirm(
          `Are you sure you want to unsubscribe ${this.selectedContacts.length} contact(s)?`
        )
      ) {
        return;
      }

      const payload = {
        contact_ids: this.selectedContacts.map((c) => c.id).join(','),
      };

      api
        .unsubscribeContacts(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchContacts();
          this.select_all = false;
          this.subscription_dropdown = false;
          EventBus.$emit('contacts.segments.refresh');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    selectAll() {
      this.contacts = {
        ...this.contacts,
        data: this.contacts.data.map((c) => ({
          ...c,
          selected: this.select_all,
        })),
      };
    },
    toggleContact() {
      this.selectAllValid = false;
      this.select_all = false;
    },
    fetchContacts(page, sorting = '', query = '') {
      api
        .getContacts(this.filter, page, sorting, query)
        .then((response) => {
          this.contacts = response.contacts;
        })
        .catch(() => {
          this.$message({
            type: 'error',
            message: 'Something wrong happened while fetching your contacts...',
          });
        });
    },
    previousPage() {
      if (this.contacts.current_page === 1) {
        return;
      }

      if (!this.contacts.prev_page_url) {
        return;
      }
      this.sorting[this.sortPageFilterVal] =
        this.sorting[this.sortPageFilterVal] === 'asc' ? 'asc' : 'desc';
      const sorting =
        this.sortPageFilterVal === ''
          ? ''
          : `${this.sortPageFilterVal}-${this.sorting[this.sortPageFilterVal]}`;
      const page = this.contacts.prev_page_url.split('=')[1];
      this.fetchContacts(page, sorting, this.query);
    },
    nextPage() {
      if (this.contacts.current_page === this.contacts.last_page) {
        return;
      }
      if (!this.contacts.next_page_url) {
        return;
      }
      this.sorting[this.sortPageFilterVal] =
        this.sorting[this.sortPageFilterVal] === 'asc' ? 'asc' : 'desc';
      const sorting =
        this.sortPageFilterVal === ''
          ? ''
          : `${this.sortPageFilterVal}-${this.sorting[this.sortPageFilterVal]}`;
      const page = this.contacts.next_page_url.split('=')[1];
      this.fetchContacts(page, sorting, this.query);
    },
    sort(sortFilter) {
      this.sortPageFilterVal = sortFilter;
      if (this.sorting[sortFilter] === 'asc') {
        this.sorting[sortFilter] = 'desc';
      } else {
        this.sorting[sortFilter] = 'asc';
      }
      const sorting = `${sortFilter}-${this.sorting[sortFilter]}`;
      this.fetchContacts(0, sorting, this.query);
    },

    searchContacts: _.debounce(async function debounce() {
      try {
        const response = await api.searchContacts(this.filter, this.query);
        this.contacts = response.contacts;
      } catch (error) {
        this.$message({ type: 'error', message: error });
      }
    }, 1000),
    smsMethod(contact) {
      if (contact.unsubscribed_sms_at) {
        return 'Unsubscribed';
      }

      return 'Subscribed';
    },
    contactMethod(contact) {
      if (contact.unsubscribed_at) {
        return 'Unsubscribed';
      }
      return 'Subscribed';
    },
  },
};
</script>
<style lang="scss" scoped>
.icon {
  font-size: 0.875rem;
  width: 0.875rem;
}

a.text-danger {
  margin-right: 0.5rem;
}

tr.select-all {
  border: none !important;
}

tr.select-all td {
  font-size: 0.75rem !important;
  background-color: #fef6f4 !important;
  text-align: center;
  border: none !important;
}

tr.select-all td a {
  color: var(--xpl-color-secondary-lm) !important;
  text-decoration: underline;
}

.dropdown {
  display: inline-block;
}

.button-wrapper {
  display: flex;
  gap: 10px;
  flex-direction: row;
  align-items: center;
}
</style>
