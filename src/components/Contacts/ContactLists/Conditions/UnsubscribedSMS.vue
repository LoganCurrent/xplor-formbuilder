<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Get all contacts who
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloChoicelist
            v-model="is_unsubscribed"
            name="is_unsubscribed"
            :choices="[
              { label: 'Are Unsubscribed to SMS', value: true },
              { label: 'Are not Unsubscribed to SMS', value: false },
            ]"
          />
        </div>
      </div>
    </div>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && cancelProps
      "
    />
    <BBForm v-else>
      <BBFormItem>
        <ApolloButton
          data-testid="unsubscribed-to-sms-condition-save-button"
          variant="primary"
          @click.stop="commitCondition"
          >Save this condition</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'cancelProps'],
  components: { SidebarFooter },
  data() {
    return {
      is_unsubscribed: true,
    };
  },
  created() {
    if (this.editedRule) {
      this.is_unsubscribed = this.editedRule.is_unsubscribed;
    }
  },
  computed: {
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  methods: {
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        is_unsubscribed: this.is_unsubscribed,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
