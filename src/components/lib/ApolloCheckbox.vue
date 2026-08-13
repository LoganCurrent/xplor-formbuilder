<template>
  <xpl-checkbox
    :description="props.description"
    :checked="checkedState"
    :disabled="props.disabled"
    :indeterminate="props.indeterminate"
    :styled="props.styled"
    :class="`apollo-checkbox ${attrs.class || ''}`"
    :style="attrs.style"
    @change="onChange"
  >
    <slot>{{ props.label }}</slot>
  </xpl-checkbox>
</template>

<script setup>
import { useAttrs, computed } from 'vue';

const attrs = useAttrs();
const props = defineProps([
  'description',
  'label',
  'checked',
  'modelValue',
  'disabled',
  'indeterminate',
  'styled',
]);

const emit = defineEmits([
  'change',
  'input',
  'update:checked',
  'update:modelValue',
]);

const checkedState = computed(() => props.modelValue ?? props.checked);

const onChange = (event) => {
  const isChecked = event.target.checked;
  emit('change', isChecked);
  emit('input', isChecked);
  emit('update:checked', isChecked);
  emit('update:modelValue', isChecked);
};
</script>
<style>
xpl-checkbox.apollo-checkbox label {
  font-weight: unset;
}
xpl-checkbox.apollo-checkbox {
  margin-bottom: unset;
}
</style>
