<template>
  <CountSummary v-if="step.type === 'count'" :step="step" />
  <RadioSummary v-else-if="step.type === 'radio'" :step="step" />
  <MultiSelectSummary
    v-else-if="
      step.type === 'multiselect' || step.type === 'include_exclude_multiselect'
    "
    :step="step"
  />
  <TimeFrameSummary v-else-if="step.type === 'timeframe'" :step="step" />
  <ExistenceSummary v-else-if="step.type === 'existence'" :step="step" />
  <BrandBotSummary v-else-if="step.vendor === 'brandbot'" :condition="step" />
</template>

<script>
import CountSummary from './CountSummary.vue';
import RadioSummary from './RadioSummary.vue';
import MultiSelectSummary from './MultiSelectSummary.vue';
import TimeFrameSummary from './TimeFrameSummary.vue';
import ExistenceSummary from './ExistenceSummary.vue';
import BrandBotSummary from './BrandBotSummary.vue';

export default {
  name: 'RuleSummaryRow',
  components: {
    BrandBotSummary,
    TimeFrameSummary,
    ExistenceSummary,
    MultiSelectSummary,
    RadioSummary,
    CountSummary,
  },
  props: ['step'],
};
</script>

<style scoped></style>
