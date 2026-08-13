<template>
  <xpl-toolbar
    :selected-item-count="selectedItemCount"
    v-if="selectedItemCount > 0"
  >
    <div slot="actions-left" class="actions-left-container">
      <slot name="actions-left"></slot>
    </div>
    <div slot="actions-right" class="actions-right-container">
      <slot name="actions-right"></slot>
    </div>
  </xpl-toolbar>
</template>

<script setup>
defineProps({
  selectedItemCount: {
    type: Number,
    required: false,
    default: 0,
  },
});
</script>
<style scoped>
:deep .selected-item-count {
  margin-bottom: 0;
  font-weight: 500;
}

.actions-left-container,
.actions-right-container {
  display: flex;
  align-items: center;
  gap: 1rem;
}
</style>
