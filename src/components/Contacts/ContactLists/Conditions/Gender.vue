<template>
  <div
    :class="{
      'sidebar-inner': true,
      old: !shouldApplyNewView,
    }"
    style="width: 100%"
  >
    <div class="condition-banner">Gender Details</div>

    <BBForm @submit.prevent>
      <BBFormItem>
        <label>Select a gender</label>
        <ApolloSelect
          v-model="selected_genders"
          mode="multi"
          filterable
          placeholder="Select a gender"
          value-key="gender"
          style="width: 100%"
          :choices="genderChoices"
        />
      </BBFormItem>

      <SidebarFooter
        :save="saveProps"
        :cancel="cancelProps"
        v-if="shouldApplyNewView"
      />
      <BBFormItem v-else>
        <ApolloButton
          variant="primary"
          @click.stop="commitCondition"
          :disabled="!selected_genders.length"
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
  components: {
    SidebarFooter,
  },
  data() {
    return {
      selected_genders: [],
      available_genders: [
        {
          gender: 'Female',
        },
        {
          gender: 'Male',
        },
        {
          gender: 'Other',
        },
      ],
    };
  },
  created() {
    if (this.editedRule) {
      this.selected_genders = this.editedRule.selected_genders;
    }
  },
  methods: {
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        selected_genders: this.selected_genders,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
  computed: {
    genderChoices() {
      return this.available_genders.map((g) => ({
        label: g.gender,
        value: g,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.selected_genders.length,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
    shouldApplyNewView() {
      return (
        this.$store.getters.featureFlags.newCustomAutomationSegment &&
        this.cancelProps
      );
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  padding-top: 0;
  &.old {
    position: relative;
  }
}
</style>
