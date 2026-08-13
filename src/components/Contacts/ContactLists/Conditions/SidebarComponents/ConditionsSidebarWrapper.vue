<template>
  <div>
    <div
      data-testid="conditions-sidebar-wrapper"
      :class="{
        'content conditions-sidebar': true,
        old: !$store.getters.featureFlags.newCustomAutomationSegment,
      }"
      v-if="showWrapper"
      @mouseenter="handleSidebarEnter"
      @mouseleave="handleSidebarLeave"
    >
      <SidebarHeader
        :onClose="onClose"
        title="Custom Automation Segment"
        v-if="$store.getters.featureFlags.newCustomAutomationSegment"
      />
      <GlobalRuleHeader ruleName="" v-else />
      <slot></slot>
    </div>
    <div
      class="content loader"
      v-if="isLoading"
      data-testid="sidebar-wrapper-loader"
    >
      <BBLoader width="16px" height="16px" />
      <div><p>Saving Custom Segment</p></div>
    </div>
  </div>
</template>

<script>
import GlobalRuleHeader from '@/components/Global/GlobalRuleHeader.vue';
import SidebarHeader from './SidebarHeader.vue';
export default {
  props: ['add_condition', 'isLoading', 'onClose'],
  components: {
    GlobalRuleHeader,
    SidebarHeader,
  },
  computed: {
    showWrapper() {
      const hasNewCustomAutomationSegmentFeature =
        this.$store.getters.featureFlags.newCustomAutomationSegment;

      const shouldShow =
        hasNewCustomAutomationSegmentFeature || !this.add_condition;

      return !this.isLoading && shouldShow;
    },
  },
  methods: {
    handleSidebarEnter() {
      document.body.classList.add('stop-scroll');
    },
    handleSidebarLeave() {
      document.body.classList.remove('stop-scroll');
    },
  },
  beforeUnmount() {
    document.body.classList.remove('stop-scroll');
  },
};
</script>

<style scoped lang="scss">
@import 'src/scss/global/_variables.scss';

.content {
  position: fixed;
  right: 0;
  top: 0;
  z-index: 1101;
}

.conditions-sidebar {
  width: 48rem;
  height: 100vh;
  background-color: $white-color;
  border-radius: 0;
  overflow-x: hidden;
  overflow-y: hidden;
  box-shadow:
    4px 0px 6px -2px rgba(0, 0, 0, 0.05),
    -10px 0px 15px -3px rgba(0, 0, 0, 0.1);

  &.old {
    background-color: #f4f8fa;
  }
}

.loader {
  display: flex;
  gap: 12px;
  color: $white-color;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  height: 100vh;
  width: 100%;
  font-weight: 500;
  font-size: 1rem;
}
</style>
