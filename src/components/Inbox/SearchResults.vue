<template>
  <div class="dropdown" data-testid="inbox-dropdown">
    <div :class="['dropdown-menu', 'dropdown-container', 'show']">
      <div class="dropdown-header" data-testid="dropdown-header">
        {{ contacts.length }} result{{ contacts.length > 1 ? 's' : '' }} for '{{
          query
        }}'
      </div>

      <div v-if="loading" class="loader" data-testid="inbox-dropdown-loader">
        <BBLoader width="16px" height="16px" />
      </div>

      <div
        v-for="contact in contacts"
        :key="contact.id"
        class="dropdown-item"
        @click.stop="selectContact(contact)"
      >
        <div class="grid-container" data-testid="inbox-dropdown-item">
          <div data-testid="dropdown-name">
            {{ contact.fullname ? contact.fullname : '-' }}
          </div>
          <div data-testid="dropdown-phone">
            <template v-if="includeContactMobilePhone">
              <template v-if="isTruthyPhone(contact.brandbot_phone)">{{
                contact.brandbot_phone
              }}</template>
              <span
                v-else-if="isTruthyPhone(contact.mobile_phone)"
                class="unvalidated-phone"
                >Unvalidated number</span
              >
              <template v-else>-</template>
            </template>
            <template v-else>{{
              contact.brandbot_phone ? contact.brandbot_phone : '-'
            }}</template>
          </div>
          <div>
            Created at: {{ moment(contact.created_at).format('MM/YY') }}
          </div>
          <div data-testid="dropdown-sms-opt">
            <template v-if="includeContactMobilePhone">{{
              smsOptLabel(contact)
            }}</template>
            <template v-else>{{
              contact.unsubscribed_sms_at ? 'Opted Out' : 'Opted In'
            }}</template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import moment from 'moment';

export default {
  props: {
    contacts: { type: Array, default: () => [] },
    query: { type: String, default: '' },
    threads: { type: Object, default: () => ({}) },
    loading: { type: Boolean, default: false },
    includeContactMobilePhone: { type: Boolean, default: false },
  },
  emits: ['select-thread'],
  methods: {
    moment,
    isTruthyPhone(value) {
      return value != null && String(value).trim() !== '';
    },
    smsOptLabel(contact) {
      const hasMobilePhone = this.isTruthyPhone(contact.mobile_phone);
      const hasBrandbotPhone = this.isTruthyPhone(contact.brandbot_phone);

      if (hasMobilePhone && !hasBrandbotPhone) {
        return '-';
      }
      const optedIn = !contact.unsubscribed_sms_at && hasBrandbotPhone;
      return optedIn ? 'Opted In' : 'Opted Out';
    },
    selectContact(contact) {
      const newMessageObj = this.threads['new-message'];
      newMessageObj.contact_id = contact.id;
      newMessageObj.first_name = contact.fullname;
      newMessageObj.to = contact.brandbot_phone;
      newMessageObj.uuid = contact.uuid;
      newMessageObj.isNewMessage = true;
      newMessageObj.unsubscribed_sms_at = contact.unsubscribed_sms_at;
      this.$emit('select-thread', this.threads['new-message']);
    },
  },
};
</script>
<style lang="scss" scoped>
.dropdown-container {
  margin-left: 0.5rem;
  width: 100%;
}

.dropdown-item {
  display: flex;
  align-items: center;
  transition: none;
  cursor: pointer;
}

.dropdown-header {
  border-bottom: 1px solid #cdd7e2;
}

.grid-container {
  display: grid;
  grid-template-columns: 11.5rem 8.8rem 8.8rem 8.8rem;
  gap: 10px;
}

.unvalidated-phone {
  color: var(--xpl-color-gray-500);
  font-size: 0.7rem;
  line-height: 1.2;
}

.loader {
  display: flex;
  justify-content: center;
  padding: 1rem;
}
</style>
