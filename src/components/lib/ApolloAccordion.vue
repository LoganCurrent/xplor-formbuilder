<template>
  <xpl-accordion
    :header="header"
    :initial-expanded="initialExpanded"
    :border-type="borderType"
    :size="size"
  >
    <div slot="content" class="content">
      <slot name="content" />
    </div>
  </xpl-accordion>
</template>

<script setup>
defineProps({
  header: {
    type: String,
    required: true,
  },
  initialExpanded: {
    type: Boolean,
    default: false,
  },
  borderType: {
    type: String,
    default: 'none',
  },
  size: {
    type: Number,
    default: 1,
  },
});
</script>
