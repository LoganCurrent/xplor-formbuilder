<template>
  <xpl-dropdown
    :open="isOpen"
    :close-on-select="closeOnSelect ? 'true' : 'false'"
    :anchor-to-trigger="anchorToTrigger ? 'true' : 'false'"
    @isOpenChange="$emit('isOpenChange', $event.detail)"
  >
    <div slot="options">
      <slot></slot>
    </div>
  </xpl-dropdown>
</template>

<script setup>
defineProps({
  isOpen: {
    type: Boolean,
    default: false,
  },
  closeOnSelect: {
    type: Boolean,
    default: false,
  },
  anchorToTrigger: {
    type: Boolean,
    default: false,
  },
});

defineEmits(['isOpenChange']);
</script>
<style scoped>
:deep.xpl-dropdown {
  top: 100%;
  left: 0;
  margin-top: var(--xpl-size-spacing-8);
}
</style>
