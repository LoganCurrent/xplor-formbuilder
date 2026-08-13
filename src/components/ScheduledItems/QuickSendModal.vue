<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Quick Send to one or more contacts
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <label>Choose your contacts</label>
                <ApolloFilterableSelect
                  v-model="selected_contacts"
                  :choices="contactChoices"
                  placeholder="Start typing to search"
                  value-key="id"
                  mode="multi"
                  :loading="isLoading"
                  :remote-search="true"
                  :remote-search-debounce-ms="300"
                  :remote-total="contacts?.length"
                  @search="fetchContacts"
                />
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click.stop="quickSend"
              :disabled="!selected_contacts.length"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import _ from 'lodash';

export default {
  props: ['scheduledEmailId', 'campaignItemId'],
  data() {
    return {
      selected_contacts: [],
      contacts: [],
      isLoading: false,
    };
  },
  computed: {
    contactChoices() {
      return this.contacts.map((c) => ({
        label: c.fullname ? `${c.email} (${c.fullname})` : c.email,
        value: c,
      }));
    },
  },
  created() {
    this.fetchContacts();
  },
  methods: {
    closeModal() {
      EventBus.$emit('quick_send.close');
    },
    searchContacts: _.debounce(function debounce(query) {
      this.fetchContacts(query);
    }, 500),
    fetchContacts(query) {
      this.isLoading = true;
      api
        .getContacts('all', 0, '', query)
        .then((response) => {
          this.contacts = response.contacts.data;
          this.isLoading = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    quickSend(event) {
      if (!this.selected_contacts.length) {
        return;
      }

      const target = event.srcElement || event.target;
      const originalInner = target.innerHTML;

      target.innerHTML = 'Loading...';
      target.disabled = true;

      const payload = {
        contacts: this.selected_contacts.map((c) => c.id),
      };

      if (this.scheduledEmailId) {
        payload.scheduled_email_id = this.scheduledEmailId;
      }

      if (this.campaignItemId) {
        payload.campaign_item_id = this.campaignItemId;
      }

      api
        .quickSendScheduledEmail(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          target.innerHTML = originalInner;
          this.closeModal();
        })
        .catch((err) => {
          target.innerHTML = originalInner;
          target.disabled = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>

<style lang="scss" scoped>
.modal .modal-content .modal-body {
  overflow-y: visible;
}
</style>
