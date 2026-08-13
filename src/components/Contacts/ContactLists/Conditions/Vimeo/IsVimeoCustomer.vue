<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="spacing">
      <YesNoComponent
        :id="1"
        :selection="isCustomer"
        @update:selection="isCustomer = $event"
        :currentlyOpen="currentlyOpen"
        :notEditState="!editedRule"
        :title="'Is a Customer / Is Not a Customer?'"
        :yesCopy="'Is'"
        :noCopy="'Is Not'"
        :descLabel="''"
        :yesSummary="'Is a Vimeo Customer'"
        :noSummary="'Is not a Vimeo Customer'"
        :showLabel="false"
        :initiatesDropDown="false"
      />
      <TimeComponent
        :id="2"
        :currentlyOpen="currentlyOpen"
        :notEditState="!editedRule"
        :title="'When Did This Person Become a Customer?'"
        :futureLabel="'days'"
        :pastLabel="'days ago'"
        :absLabel="'days'"
        :showAbs="true"
        :showPast="true"
        :inDropDown="false"
        :selectedOption="timeframeComparison"
        @update:selectedOption="timeframeComparison = $event"
        :valueOne="timeframeValue"
        @update:valueOne="timeframeValue = $event"
        :goalList="goalList"
      />
    </div>
    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && !!cancelProps
      "
    />
    <div class="save-condition-container" v-else-if="showSaveButton">
      <span class="save-condition-btn bb-inline-block">
        <ApolloButton
          variant="primary"
          :fullWidth="true"
          @click="commitCondition"
          >Save</ApolloButton
        ></span
      >
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import YesNoComponent from '../MarianaTek/Components/YesNoComponent.vue';
import TimeComponent from '../MarianaTek/Components/TimeComponent.vue';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'goalList', 'cancelProps'],
  components: {
    YesNoComponent,
    TimeComponent,
    SidebarFooter,
  },
  data() {
    return {
      currentlyOpen: this.editedRule ? null : 1,
      options: [],
      isCustomer: true,
      firstPass: true,
      timeframeComparison: 'allTime',
      timeframeValue: 1,
      completedSteps: this.editedRule
        ? { 1: true, 2: true }
        : { 1: true, 2: false },
    };
  },
  mounted() {
    EventBus.$on('update:currentlyOpen', (id) => {
      this.handleCurrentlyOpen(id);
    });
  },
  created() {
    if (this.editedRule) {
      this.firstPass = false;
      this.currentlyOpen = null;

      this.timeframeComparison = this.editedRule.customer_creation_comparison;
      this.timeframeValue = this.editedRule.customer_creation_value;
      this.isCustomer = this.editedRule.is_customer;
    }
  },
  beforeUnmount() {
    EventBus.$off('update:currentlyOpen');
  },
  computed: {
    showSaveButton() {
      if (!this.timeframeComparison) {
        return false;
      }

      return true;
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.showSaveButton,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  methods: {
    handleCurrentlyOpen(id) {
      this.currentlyOpen = this.currentlyOpen === id ? id + 1 : id;
      if (!this.completedSteps[this.currentlyOpen]) {
        this.completedSteps[this.currentlyOpen] = true;
      }
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        customer_creation_comparison: this.timeframeComparison,
        customer_creation_value: this.timeframeValue,
        is_customer: this.isCustomer,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  height: 100%;
  position: relative;
  padding-top: 0;
  background-color: #f2f4f6;
}
</style>
