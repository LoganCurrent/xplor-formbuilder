<template>
  <button
    data-testid="add-another-condition"
    type="button"
    :class="{
      'xpl-button xpl-button--secondary': true,
      'xpl-button--padding':
        $store.getters.featureFlags.newCustomAutomationSegment,
    }"
    @click="onClick"
  >
    {{
      $store.getters.featureFlags.newCustomAutomationSegment
        ? 'Add Another Condition'
        : 'Add another condition'
    }}
  </button>
</template>
<script>
export default {
  props: ['onClick'],
};
</script>

<style>
.xpl-button--padding {
  padding: 0.625rem;
}
</style>
