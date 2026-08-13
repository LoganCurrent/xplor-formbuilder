<template>
  <div>
    <div class="card corporate">
      <div class="card-body">
        <div>
          <ApolloIcon icon="circle-check-1" />
        </div>
        <div>
          <h1>Push this email to your children accounts</h1>
          <p>
            You can push this scheduled email to the children of your choice by
            selecting them below. Once you push an email, we make an exact copy
            of all of your settings.
          </p>
        </div>
      </div>
    </div>
    <div class="card children">
      <div class="card-header card-header-merged">Children Accounts</div>
      <div class="card-body">
        <div class="text-muted" v-if="!linked_children.length">
          You currently have no children accounts selected.
        </div>
        <div class="datatable" v-if="linked_children.length">
          <table class="table bb-datatable">
            <thead>
              <tr>
                <td>Account Name</td>
                <td>List</td>
                <td class="text-right">Editable?</td>
                <td></td>
                <td></td>
                <td></td>
              </tr>
            </thead>
            <tbody>
              <tr v-for="child in notSentLinkedChildren" :key="child.id">
                <td style="max-width: auto; width: auto">{{ child.name }}</td>
                <td colspan="2">
                  <ApolloFilterableSelect
                    v-model="child.selected_contact_lists"
                    :choices="getContactListChoices(child)"
                    placeholder="Pick a contact list"
                    value-key="id"
                    mode="multi"
                    @input="changeLists(child)"
                  />
                </td>
                <td class="text-right">
                  <ApolloCheckbox
                    v-model="child.editable"
                    @update:modelValue="() => toggleEditable(child)"
                  />
                </td>
                <td class="text-right">
                  <button
                    type="button"
                    class="xpl-button xpl-button--secondary"
                    :disabled="
                      !scheduled_email.email_id ||
                      !scheduled_email.email.subject ||
                      !child.selected_contact_lists.length
                    "
                    @click="pushToChild(child)"
                  >
                    Push
                  </button>
                </td>
                <td class="text-right">
                  <ApolloIcon icon="trash" @click="removeChild(child)" />
                </td>
              </tr>
              <tr v-for="child in sentLinkedChildren" :key="child.id">
                <td style="max-width: auto; width: auto">{{ child.name }}</td>
                <td>
                  <span
                    v-for="list in child.selected_contact_lists"
                    :key="list.id"
                    class="pill pill-default"
                    >{{ list.name }}</span
                  >
                </td>
                <td>
                  <span class="text-muted">Sent</span>&nbsp;
                  <span v-if="child.stats">{{
                    $filters.prettyNumber(child.stats.sent)
                  }}</span>
                </td>
                <td>
                  <span class="text-muted">Opened</span>&nbsp;
                  <span v-if="child.stats">{{
                    $filters.prettyNumber(child.stats.opened_unique)
                  }}</span>
                </td>
                <td>
                  <span class="text-muted">Clicked</span>&nbsp;
                  <span v-if="child.stats && child.stats.opened_unique">{{
                    $filters.prettyPercentage(
                      child.stats.clicked_unique / child.stats.opened_unique
                    )
                  }}</span>
                  <span v-if="child.stats && !child.stats.opened_unique">{{
                    $filters.prettyPercentage(0)
                  }}</span>
                </td>
                <td class="text-right">
                  <span class="text-success">Sent</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <button
          type="button"
          class="xpl-button xpl-button--secondary"
          @click="show_subaccounts_modal = !show_subaccounts_modal"
          v-if="!linked_children.length"
        >
          Add an account
        </button>
        <button
          type="button"
          class="xpl-button xpl-button--secondary"
          @click="show_subaccounts_modal = !show_subaccounts_modal"
          v-if="linked_children.length"
        >
          Add another account
        </button>
      </div>
    </div>
    <SubAccountsModal
      v-if="show_subaccounts_modal"
      :scheduledEmailId="scheduled_email.id"
    />
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import SubAccountsModal from './SubAccountsModal.vue';

export default {
  props: ['scheduled_email'],
  components: {
    SubAccountsModal,
  },
  data() {
    return {
      linked_children: [],
      show_subaccounts_modal: false,
    };
  },
  mounted() {
    EventBus.$on('subaccounts.modal_close', () => {
      this.show_subaccounts_modal = false;
      this.fetchLinkedChildren();
    });
  },
  created() {
    this.fetchLinkedChildren();
  },
  beforeUnmount() {
    EventBus.$off('subaccounts.modal_close');
  },
  computed: {
    sentLinkedChildren() {
      return this.linked_children.filter((lc) => lc.sent);
    },
    notSentLinkedChildren() {
      return this.linked_children.filter((lc) => !lc.sent);
    },
  },
  methods: {
    getContactListChoices(child) {
      return (child.contact_lists || []).map((l) => ({
        label: l.name,
        value: l,
      }));
    },
    fetchNeededStats() {
      const scheduledEmails = this.linked_children.filter((lc) => lc.sent);
      scheduledEmails.forEach((se) => {
        this.fetchNeededStat(se.scheduled_email_uuid);
      });
    },
    fetchNeededStat(scheduledEmailUuid) {
      api.emailPerformance(scheduledEmailUuid).then((response) => {
        this.linked_children = this.linked_children.map((se) =>
          se.scheduled_email_uuid === scheduledEmailUuid
            ? { ...se, stats: response.stats }
            : se
        );
      });
    },
    pushToChild(child) {
      // eslint-disable-next-line
      if (
        !confirm(
          'Pushing this email to this subaccount will override any previous version of the same email. Are you sure?'
        )
      ) {
        return;
      }

      const payload = {
        scheduled_email_id: this.scheduled_email.id,
        account_scheduled_email_id: child.account_scheduled_email_id,
      };

      api
        .pushToChild(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    removeChild(child) {
      // eslint-disable-next-line
      if (
        !confirm(
          'Are you sure you want to delete this subaccount from this Scheduled Email?'
        )
      ) {
        return;
      }

      api
        .deleteAccountScheduledEmail(child.account_scheduled_email_id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchLinkedChildren();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    changeLists(child) {
      const payload = {
        contact_list_ids: child.selected_contact_lists.map((cl) => cl.id),
      };

      api
        .updateAccountScheduledEmail(payload, child.account_scheduled_email_id)
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    toggleEditable(child) {
      const accountScheduledEmailId = child.account_scheduled_email_id;
      const payload = {
        editable: child.editable,
      };

      api
        .updateAccountScheduledEmail(payload, accountScheduledEmailId)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          // Rollback the change if the API call fails
          child.editable = !child.editable;
        });
    },
    fetchLinkedChildren() {
      api
        .getScheduledEmailLinkedChildren(this.scheduled_email.id)
        .then((response) => {
          this.linked_children = response.children;
          this.fetchNeededStats();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.card.corporate {
  margin-top: 1rem;
  margin-bottom: 1.5rem;
}

.card.corporate .card-body {
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  padding: 1rem;
}

.card.corporate .card-body :deep(xpl-icon) {
  margin-right: 1.5rem;
  color: #108043;
}

.card.corporate .card-body h1 {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  color: #1d364b;
  margin-bottom: 0;
}

.card.corporate .card-body p {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.43;
  color: #617080;
}

.card.children {
  margin-bottom: 2.5rem;
}

.card.children .card-body button {
  margin-top: 0.5rem;
}

.table :deep(xpl-icon) {
  cursor: pointer;
}

.card.children .card-body .table button {
  margin: 0;
}

.datatable,
.table {
  margin-bottom: 0;
}
</style>
