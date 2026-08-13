<template>
  <xpl-toggle
    :description="description"
    :heading="heading"
    :label="activeText"
    :checked="Boolean(modelValue)"
    :disabled="disabled"
    :variant="variant"
    :name="name"
    :class="`apollo-toggle ${$attrs.class || ''}`"
    :style="attrs.style"
    @change="onChecked"
  ></xpl-toggle>
</template>

<script setup>
import { useAttrs } from 'vue';

const attrs = useAttrs();

defineProps([
  'description',
  'heading',
  'activeText',
  'modelValue',
  'disabled',
  'variant',
  'name',
]);
const emit = defineEmits(['change', 'input', 'update:modelValue']);

const onChecked = (event) => {
  const checked = event.target.checked;
  emit('update:modelValue', checked);
  emit('input', checked);
  emit('change', checked);
};
</script>

<style>
xpl-toggle.apollo-toggle label {
  font-weight: unset;
}

xpl-toggle.apollo-toggle {
  margin-bottom: unset;
  display: inline-flex;
}
</style>
