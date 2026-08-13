<template>
  <ApolloSelect
    :model-value="modelValue"
    filterable
    placeholder="Letter Spacing"
    @change="($event) => $emit('change', $event)"
    @input="onInput"
    style="width: 100%"
    :choices="letterSpacingChoices"
  />
</template>
<script setup>
const letterSpacingChoices = ['0px', '0.5px', '1px', '2px', '3px'].map(
  (option) => ({ label: option, value: option })
);

defineProps(['modelValue', 'placeholder']);
const emit = defineEmits(['change', 'input', 'update:modelValue']);

const onInput = (event) => {
  emit('input', event);
  emit('update:modelValue', event);
};
</script>
