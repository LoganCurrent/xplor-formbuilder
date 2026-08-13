<template>
  <div
    data-testid="rule-header"
    class="header"
    v-if="$store.getters.featureFlags.newCustomAutomationSegment"
  >
    <div v-if="useBack" class="go-back-button" @click="goBack">
      <ApolloIcon icon="chevron-left" />
    </div>

    <p class="header-title" data-testid="rule-header-title">{{ title }}</p>
  </div>
</template>

<script>
import EventBus from '@/event-bus';

export default {
  props: ['title', 'useBack'],
  methods: {
    goBack() {
      if (this.editedRule) {
        EventBus.$emit('selected_condition.close');
      } else if (!this.editedRule) {
        EventBus.$emit('condition_selection.back');
      }
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
@import 'src/scss/global/_new_main.scss';

.header {
  padding: 1rem;
  border-radius: 0;
  border-color: var(--xpl-color-gray-400);
  border-bottom: 1px solid var(--xpl-color-gray-400);
  background-color: $white-color;
  display: flex;
}

.header-title {
  color: #000000;
  line-height: $loose-medium-line-height;
  font-size: $base-font-size;
  font-weight: 400;
  display: inline;
  margin: 0;
}

.go-back-button {
  cursor: pointer;
  height: 24px;
}
</style>
