<template>
  <div class="condition">
    <form @submit.prevent>
      <div class="form-group">
        <span v-if="campaignItem">The contact has not</span>
        <span v-else>Any contact who has not</span>
        <div class="bb-inline-form-item">
          <ApolloSelect
            v-model="action"
            placeholder="Action"
            :choices="actionsChoices"
            value-key="name"
          />
        </div>
        <span>the following emails</span>
        <div style="margin-top: 0.5rem" class="multiselect-block">
          <ApolloFilterableSelect
            v-model="selected_emails"
            placeholder="Email(s)"
            :choices="emailsChoices"
            value-key="uuid"
            :searchable="true"
            mode="multi"
            :disabled="!action"
          />
        </div>
      </div>

      <div>
        <button
          class="xpl-button xpl-button--primary"
          @click.stop="commitCondition"
          :disabled="!actions"
        >
          Save
        </button>
      </div>
    </form>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['uuid', 'rule', 'campaignItem'],
  data() {
    return {
      action: null,
      actions: ['Open', 'Click'],
      selected_emails: [],
      emails: [],
    };
  },
  created() {
    this.fetchPastEmails();

    if (this.rule && this.rule.length) {
      this.action = this.rule[0].action;
      this.selected_emails = this.rule[0].emails;
    }
  },
  computed: {
    emailsChoices() {
      return this.emails.map((email) => ({
        label: email.name,
        value: email,
      }));
    },
    actionsChoices() {
      return this.actions.map((action) => ({
        label: action,
        value: action,
      }));
    },
  },
  methods: {
    fetchPastEmails() {
      api
        .getPastSentEmails()
        .then((response) => {
          this.emails = response.past_emails;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    commitCondition(event) {
      const target = event.target || event.srcElement;
      target.disabled = true;
      target.innerHTML = 'Loading...';

      const payload = {
        condition: {
          uuid: this.uuid,
          quick: true,
        },
        interacted: false,
        action: this.action,
        filtering: 'specific',
        emails: this.selected_emails,
      };
      EventBus.$emit('condition.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.form-group {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  flex-wrap: wrap;
}

.multiselect-block {
  width: 100%;
  display: block;
}

.btn-bb-primary {
  margin-top: 1.5rem;
}

.bb-inline-form-item {
  .xpl-select {
    min-width: 7rem;
  }
}
</style>
