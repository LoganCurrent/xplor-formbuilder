<template>
  <div class="row">
    <span class="title">{{ step.name }}</span>
    <div>
      <div class="disable-caps">{{ displayName }}</div>
    </div>
  </div>
</template>

<script>
import { EXISTENCE_OPERATOR_LABELS } from '@/values/conditionOperators';

export default {
  name: 'ExistenceSummary',
  props: ['step'],
  computed: {
    selectedOption() {
      return this.step.default
        ? this.step.default.option
        : this.step.selected_option;
    },
    displayName() {
      return EXISTENCE_OPERATOR_LABELS[this.selectedOption] || '?';
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'summary_item.scss';
</style>
