<template>
  <div class="wrapper" data-testid="create-automation-segment">
    <div class="title" data-testid="quick-options-title">
      Create Custom Automation Segment
    </div>
    <div class="description" data-testid="automation-segment-description">
      Combine any of our 20+ conditions to create the perfect custom segment for
      this automation.
    </div>
    <div>
      <ApolloTooltip
        v-if="disabled"
        position="bottom-left"
        :text="disabledReason ?? ''"
        data-testid="automation-segment-popup"
      >
        <ApolloButton :disabled="true" variant="primary"
          ><xpl-icon icon="plus"></xpl-icon><span>Create</span></ApolloButton
        >
      </ApolloTooltip>
      <ApolloButton
        v-else
        variant="primary"
        @click="openSidebar"
        data-testid="create-automation-segment-button"
        data-test-create-new-custom-automation-button
      >
        <xpl-icon icon="plus"></xpl-icon><span>Create</span>
      </ApolloButton>
    </div>
  </div>
</template>

<script>
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';

export default {
  name: 'CreateAutomationSegment',
  props: ['disabledReason', 'disabled', 'contact_list', 'openSidebar'],
  components: {
    ApolloTooltip,
    ApolloButton,
  },
};
</script>

<style scoped>
.disabled {
  cursor: not-allowed !important;
}
.wrapper .title {
  font-weight: 500;
  color: #000000;
  line-height: 1.5rem;
  font-size: 1rem;
}

.wrapper .description {
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25rem;
  text-align: left;
  color: #6a6d7d;
  margin: 4px 0 16px 0;
}

.options {
  width: 100%;
  display: flex;
}

.options .icon {
  margin-right: 6px;
}

.disabled {
  pointer-events: none;
  background-color: var(--xpl-color-action-disabled-lm) !important;
  border-color: var(--xpl-color-action-disabled-lm) !important;
  color: var(--xpl-color-text-secondary-lm) !important;
}
</style>
