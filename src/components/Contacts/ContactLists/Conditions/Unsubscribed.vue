<template>
  <div
    :class="{
      'sidebar-inner': true,
      old: !$store.getters.featureFlags.newCustomAutomationSegment,
    }"
    style="width: 100%"
  >
    <div class="alert">
      <div><ApolloIcon icon="circle-info" /></div>
      <div>
        <div class="body">Do not use on auto-emails.</div>
      </div>
    </div>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && cancelProps
      "
    />
    <form @submit.prevent v-else>
      <div class="form-group">
        <button
          type="button"
          class="xpl-button xpl-button--primary"
          @click="commitCondition"
        >
          Save this condition
        </button>
      </div>
    </form>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['locations', 'condition', 'editedRule', 'goalList', 'cancelProps'],
  components: { SidebarFooter },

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
        unsubscribed: true,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  &.old {
    position: relative;
  }
}
form .form-group {
  margin-top: 1.5rem;
  width: 100%;
}

form .form-group:first-child {
  margin-top: 0;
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

.alert {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  padding: 0.75rem;
  border-radius: 6px;
  background-color: rgb(252, 241, 205);
  // box-shadow: 0 2px 1px 0 rgba(175, 188, 202, 0.13);
}

.alert :deep(xpl-icon) {
  color: rgb(255, 183, 105);
}

.alert .body {
  font-weight: 700;
  font-size: 0.875rem;
  color: rgb(35, 44, 56);
}
</style>
