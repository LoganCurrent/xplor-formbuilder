<template>
  <div class="bb-card" @click="$emit('click', $event)">
    <div class="bb-card__header" v-if="$slots.header || header">
      <slot name="header">{{ header }}</slot>
    </div>
    <div class="bb-card__body" :style="bodyStyle">
      <slot></slot>
    </div>
  </div>
</template>

<script setup>
defineProps({
  header: {
    type: [String, Object],
    default: undefined,
  },
  bodyStyle: {
    type: Object,
    default: () => ({}),
  },
});
defineEmits(['click']);
</script>

<style scoped>
.bb-card {
  border-radius: 0.25rem;
  border: 1px solid var(--xpl-color-stroke-lm);
  background-color: #ffffff;
  color: var(--xpl-color-gray-800);
  transition: 0.3s;

  .bb-card__header {
    border-bottom: 1px solid var(--xpl-color-gray-300);
    padding: 1.125rem 1.25rem;
  }

  .bb-card__body {
    padding: 1.25rem;
  }
}
</style>
