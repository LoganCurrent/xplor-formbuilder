<template>
  <ApolloSelect
    :model-value="modelValue"
    filterable
    placeholder="Text Transform"
    @change="($event) => $emit('change', $event)"
    @input="onInput"
    style="width: 100%"
    :choices="textTransformChoices"
  />
</template>

<script setup>
const textTransformChoices = [
  'None',
  'Capitalize',
  'Uppercase',
  'Lowercase',
].map((option) => ({ label: option, value: option }));

defineProps(['modelValue', 'placeholder']);
const emit = defineEmits(['change', 'input', 'update:modelValue']);

const onInput = (event) => {
  emit('input', event);
  emit('update:modelValue', event);
};
</script>
