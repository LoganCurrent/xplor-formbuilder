<template>
  <xpl-popover
    :position="position"
    :is-open="isOpen"
    :disabled="disabled"
    @isOpenChange="onOpenChange"
    @click.stop
    :display="display"
  >
    <div slot="trigger">
      <slot name="trigger"></slot>
    </div>

    <slot></slot>
  </xpl-popover>
</template>

<script setup>
defineProps({
  position: {
    type: String,
    default: 'bottom-middle',
    validator: (value) =>
      [
        'top-left',
        'middle-left',
        'bottom-left',
        'top-right',
        'middle-right',
        'bottom-right',
        'top-middle',
        'bottom-middle',
      ].includes(value),
  },
  isOpen: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  display: {
    type: String,
    default: 'menu',
    validator: (value) => ['menu', 'arrow'].includes(value),
  },
});

const emit = defineEmits(['isOpenChange', 'update:isOpen']);
const onOpenChange = (event) => {
  emit('update:isOpen', event.detail);
  emit('isOpenChange', event.detail);
};
</script>
