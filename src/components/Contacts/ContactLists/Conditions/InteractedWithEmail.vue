<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Event Qualifier</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="email_interacted"
          label="Has interacted with an email"
          :value="true"
          :checked="interacted === true"
          @change="interacted = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="email_interacted"
          label="Has not interacted with an email"
          :value="false"
          :checked="interacted === false"
          @change="interacted = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Event Qualifier</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="email_action"
          label="Sent"
          description="Isolates contacts who have been sent specific emails"
          value="sent"
          :checked="action === 'sent'"
          @change="action = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="email_action"
          label="Opened"
          description="Isolates contacts who have opened emails"
          value="open"
          :checked="action === 'open'"
          @change="action = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="email_action"
          label="Clicked on a link"
          description="Isolates contacts who have clicked at least once on emails"
          value="click"
          :checked="action === 'click'"
          @change="action = $event"
        />
      </div>

      <div class="options-inner" v-if="action === 'click'">
        <label for="link">Exact URL</label>
        <input
          type="text"
          id="link"
          v-model.trim="link"
          placeholder="Link"
          class="form-control"
        />
        <div class="small text-muted">
          Please make sure the URL is correct for the condition to function
          properly
        </div>
      </div>
    </form>

    <div class="condition-banner">Email Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="email_filtering"
          label="Any email"
          value="all"
          :checked="filtering === 'all'"
          @change="filtering = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="email_filtering"
          label="Specific email(s) sent in the past"
          description="Filters this condition to specific Scheduled Emails or Campaign Items emails."
          value="specific"
          :checked="filtering === 'specific'"
          @change="filtering = $event"
        />
      </div>

      <div class="options-inner" v-if="filtering === 'specific'">
        <div class="form-group">
          <label>Email Name</label>
          <div class="multiselect-block">
            <ApolloFilterableSelect
              v-model="selected_emails"
              :choices="emailChoices"
              placeholder="Select emails"
              value-key="uuid"
              mode="multi"
            />
          </div>
        </div>
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && cancelProps
      "
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="!action || filtering === null"
      >
        Save this condition
      </button>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';
import EventBus from '@/event-bus';

export default {
  props: ['condition', 'editedRule', 'enrollment', 'cancelProps'],
  components: {
    SidebarFooter,
  },

  data() {
    return {
      link: '',
      interacted: true,
      action: null,
      filtering: null,
      selected_emails: [],
      past_emails: [],
    };
  },
  watch: {
    filtering(newValue) {
      if (
        newValue === 'all' &&
        this.$store.getters.featureFlags.autoClearConditionOptions
      ) {
        this.selected_emails = [];
      }
    },
  },
  created() {
    this.fetchPastEmails();

    if (this.editedRule) {
      this.interacted = this.editedRule.interacted;
      this.action = this.editedRule.action;
      this.filtering = this.editedRule.filtering;
      this.selected_emails = this.editedRule.emails;
      this.link = this.editedRule.link;
    }
  },
  computed: {
    emailChoices() {
      return this.past_emails.map((e) => {
        const sub =
          e.type === 'scheduled_email'
            ? `Scheduled Email · ${this.$filters.humanDateTime(e.scheduled_at)}`
            : e.type === 'campaign_item'
              ? `Campaign · ${e.campaign_name}`
              : '';
        return { label: sub ? `${e.name} (${sub})` : e.name, value: e };
      });
    },
    isSaveButtonDisabled() {
      const hasNoActionOrUndefinedFiltering =
        !this.action || this.filtering === null;
      const hasSpecificFilteringWithoutEmails =
        this.filtering === 'specific' && !this.selected_emails.length;
      const isLinkActionWithoutLink = this.action === 'click' && !this.link;

      return (
        hasNoActionOrUndefinedFiltering ||
        hasSpecificFilteringWithoutEmails ||
        isLinkActionWithoutLink
      );
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: this.$store.getters.featureFlags
          .newCustomAutomationButtonVisibility
          ? this.isSaveButtonDisabled
          : !this.action || this.filtering === null,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  methods: {
    fetchPastEmails() {
      api
        .getPastSentEmails()
        .then((response) => {
          this.past_emails = response.past_emails;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        interacted: this.interacted,
        action: this.action,
        filtering: this.filtering,
        emails: this.selected_emails,
        link: this.link,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  padding-bottom: 5rem;
  min-height: 70vh;
}
.form-group {
  margin-top: 1.5rem;
  width: 100%;
}

.dates {
  display: flex;
  align-items: center;
}

.dates span {
  margin-right: 0.5rem;
  margin-left: 0.5rem;
}

button {
  margin-top: 1rem;
}
</style>
