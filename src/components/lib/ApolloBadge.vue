<template>
  <xpl-badge :class="className" :variant="variant" :dot="dot">
    <slot></slot>
  </xpl-badge>
</template>
<script setup>
defineProps({
  variant: {
    type: String,
    default: 'inactive',
    validator: (value) =>
      ['inactive', 'warning', 'error', 'success'].includes(value),
  },
  className: {
    type: String,
    default: '',
  },
  dot: {
    type: Boolean,
    default: false,
  },
});
</script>
