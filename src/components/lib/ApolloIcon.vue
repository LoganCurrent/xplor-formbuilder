<template>
  <xpl-icon
    class="hydrated"
    :icon.attr="icon"
    :background-color="backgroundColor"
    :size="size"
    @click="onClick"
  />
</template>

<script setup>
/**
 * why do we need this wrapper?: https://xplor-cats.atlassian.net/browse/XG-1253
 */
defineProps({
  icon: {
    type: String,
    required: true,
  },
  backgroundColor: {
    type: String,
    default: null,
  },
  size: {
    type: Number,
    default: undefined,
  },
});

const emit = defineEmits(['click']);

const onClick = (e) => {
  emit('click', e);
};
</script>
