<template>
  <xpl-modal
    :is-open.attr="props.isOpen ? 'true' : undefined"
    :size="props.size"
    :variant="props.variant"
    @modalClosed="onClose"
  >
    <div slot="title">
      <slot name="title"></slot>
    </div>
    <div slot="subtitle">
      <slot name="subtitle"></slot>
    </div>
    <div slot="body">
      <slot name="body"></slot>
    </div>

    <div slot="tertiary">
      <slot name="tertiary"></slot>
    </div>
    <div slot="secondary">
      <slot name="secondary"></slot>
    </div>
    <div slot="primary">
      <slot name="primary"></slot>
    </div>
  </xpl-modal>
</template>
<script setup>
const props = defineProps(['isOpen', 'size', 'variant']);

const emit = defineEmits(['modalClosed']);
const onClose = () => emit('modalClosed');
</script>
