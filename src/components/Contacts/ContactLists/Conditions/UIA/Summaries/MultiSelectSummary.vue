<template>
  <div class="row">
    <span class="title">{{ step.name }}</span>
    <div v-if="selected_option === OPERATOR_KEYS.ANY">
      {{ OPERATOR_LABELS[OPERATOR_KEYS.ANY] }}
    </div>
    <div v-else>
      <div v-if="selected_option === OPERATOR_KEYS.INCLUDE">
        {{ OPERATOR_LABELS[OPERATOR_KEYS.INCLUDE] }}:
      </div>
      <div v-if="selected_option === OPERATOR_KEYS.EXCLUDE">
        {{ OPERATOR_LABELS[OPERATOR_KEYS.EXCLUDE] }}:
      </div>
      <div v-if="selected_option === OPERATOR_KEYS.EXCLUDE_EXCEPT">
        {{ OPERATOR_LABELS[OPERATOR_KEYS.EXCLUDE_EXCEPT] }}:
      </div>
      <div v-if="selected_option === OPERATOR_KEYS.INCLUDE_ONLY">
        {{ OPERATOR_LABELS[OPERATOR_KEYS.INCLUDE_ONLY] }}:
      </div>
      <div v-for="location in selected_value" :key="location.id">
        <div class="disable-caps">{{ location.name }}</div>
      </div>
    </div>
  </div>
</template>

<script>
import { OPERATOR_KEYS, OPERATOR_LABELS } from '@/values/multiselect-operators';

export default {
  name: 'MultiSelectSummary',
  props: ['step'],
  data() {
    return {
      OPERATOR_KEYS,
      OPERATOR_LABELS,
    };
  },
  computed: {
    selected_option() {
      return this.step.default
        ? this.step.default.option
        : this.step.selected_option;
    },
    selected_value() {
      return this.step.default
        ? this.step.default.value
        : this.step.selected_value;
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'summary_item.scss';
</style>
