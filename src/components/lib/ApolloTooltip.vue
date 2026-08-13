@TODO
<template>
  <xpl-tooltip
    :text="text || content"
    :position="position || placement"
    :hide-arrow="hideArrow"
  >
    <slot></slot>
  </xpl-tooltip>
</template>
<script setup>
defineProps(['text', 'content', 'placement', 'position', 'hideArrow']);
</script>
