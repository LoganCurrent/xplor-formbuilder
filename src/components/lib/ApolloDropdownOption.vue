<template>
  <xpl-dropdown-option @click.stop="onClick">
    <div slot="option" class="apollo-dropdown-option">
      <slot></slot>
    </div>
  </xpl-dropdown-option>
</template>

<script setup>
defineProps({
  onClick: {
    type: Function,
    default: null,
  },
});
</script>
<style scoped>
.apollo-dropdown-option {
  display: flex;
  align-items: center;
  gap: var(--xpl-size-spacing-8);
  min-width: 0;
  overflow: hidden;
}
.apollo-dropdown-option img {
  width: 16px;
}
</style>
