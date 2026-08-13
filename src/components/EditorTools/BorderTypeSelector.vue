<template>
  <ApolloSelect
    :model-value="modelValue"
    filterable
    placeholder="Border Type"
    @change="($event) => $emit('change', $event)"
    @input="onInput"
    style="width: 100%"
    :choices="borderTypeChoices"
  />
</template>
<script setup>
const borderTypeChoices = ['None', 'Solid', 'Dashed', 'Dotted'].map(
  (option) => ({ label: option, value: option })
);

defineProps(['modelValue', 'placeholder']);
const emit = defineEmits(['change', 'input', 'update:modelValue']);

const onInput = (event) => {
  emit('input', event);
  emit('update:modelValue', event);
};
</script>
