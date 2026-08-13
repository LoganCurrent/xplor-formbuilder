<template>
  <div
    :class="{
      'conditions-sidebar old':
        !$store.getters.featureFlags.newCustomAutomationSegment,
    }"
  >
    <GlobalRuleHeader
      ruleName=""
      v-if="!$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <RuleHeader
      :title="
        enrollment &&
        selectedCondition.uuid === 'd323c020-0569-4f1e-ab1d-f56672d66610'
          ? 'Joins a Membership for the first time'
          : selectedCondition.name
      "
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div class="condition-header-padding" v-else>
      <div class="go-back-button" @click="goBack">
        <ApolloIcon icon="chevron-left" />
        <span class="go-back-text">Go back</span>
      </div>
      <div
        class="condition-header-style"
        v-if="!$store.getters.featureFlags.newCustomAutomationSegment"
      >
        {{
          enrollment &&
          selectedCondition.uuid === 'd323c020-0569-4f1e-ab1d-f56672d66610'
            ? 'Joins a Membership for the first time'
            : selectedCondition.name
        }}
      </div>
      <div
        class="condition-description-style"
        v-html="selectedCondition.long_description"
      ></div>
    </div>
    <div
      :class="{
        'conditions-sidebar-body': true,
        old: !$store.getters.featureFlags.newCustomAutomationSegment,
      }"
    >
      <div style="width: 100%">
        <component
          :is="dynamicComponent"
          v-if="componentMap[selectedCondition.uuid]"
          :editedRule="editedRule"
          :condition="selectedCondition"
          :goalList="goalList"
          :locations="locations"
          :enrollment="enrollment"
          :cancelProps="cancelProps"
        />
        <hr
          v-if="!$store.getters.featureFlags.newCustomAutomationSegment"
          style="border-color: transparent; height: 25vh"
        />
      </div>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import GlobalRuleHeader from '@/components/Global/GlobalRuleHeader.vue';
import CONDITION_COMPONENT_MAPPER from './mapper/componentMapper';
import RuleHeader from './SidebarComponents/RuleHeader.vue';

export default {
  props: [
    'selectedCondition',
    'editedRule',
    'locations',
    'enrollment',
    'goalList',
  ],
  components: {
    GlobalRuleHeader,
    RuleHeader,
  },
  methods: {
    goBack() {
      if (this.editedRule) {
        EventBus.$emit('selected_condition.close');
      } else if (!this.editedRule) {
        EventBus.$emit('condition_selection.back');
      }
    },
  },
  computed: {
    dynamicComponent() {
      return CONDITION_COMPONENT_MAPPER[this.selectedCondition?.uuid] || null; // Fallback to null if ID is not found
    },
    componentMap() {
      return CONDITION_COMPONENT_MAPPER;
    },
    cancelProps() {
      return {
        label: 'Back',
        onClick: this.goBack,
      };
    },
  },
};
</script>
<style lang="scss" scoped>
.condition-header-padding {
  padding: 1.5rem 1.875rem 1.875rem 1.5rem;
  border-bottom: solid 1px #ccd6e0;
  background-color: white;
}
.condition-header-style {
  margin-top: 0;
  padding-top: 0;
  font-size: 26px;
  font-weight: 400;
  line-height: 2rem;
  letter-spacing: 0.15px;
  color: #161e27;
}

.back-button {
  height: 1.5rem;
  display: flex;
  flex-shrink: 0;
  flex-grow: 0;
  align-items: center;
  justify-content: center;
  margin-right: 1rem;
  cursor: pointer;
}

.back-button :deep(xpl-icon) {
  flex-shrink: 0;
  flex-grow: 0;
  color: #afbcca;
  transition: color 150ms ease-in-out;
}

.back-button .text {
  margin-left: 6px;
  font-size: 14px;
  font-weight: normal;
  font-stretch: normal;
  font-style: normal;
  line-height: 1.43;
  letter-spacing: normal;
  color: #161e27;
}

.back-button:hover :deep(xpl-icon) {
  color: #1d364b;
}

.conditions-sidebar {
  background-color: #f4f8fa;
  border-left: 1px solid lightgray;
  overflow-x: hidden;
  overflow-y: scroll;
  position: relative;
}
.conditions-sidebar-body {
  background-color: #f4f8fa;
  padding: 0 !important;
  justify-content: flex-start;
  align-items: flex-start;
  width: 100%;
  height: calc(100vh - 190px) !important;
  &.old {
    height: calc(100% - 134px) !important;
    position: relative;
  }
}
.go-back-button {
  position: relative;
  right: 6px;
  bottom: 9px;
  cursor: pointer;
}
.go-back-text {
  position: relative;
  bottom: 7px;
  right: 5px;
  color: #617080;
  font-size: 14px;
  cursor: pointer;
}
</style>
