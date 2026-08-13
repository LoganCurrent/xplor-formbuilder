<template>
  <ApolloSelect
    :model-value="modelValue"
    filterable
    placeholder="Font Size"
    @change="($event) => $emit('change', $event)"
    @input="onInput"
    style="width: 100%; min-width: 80px; display: block"
    :choices="fontSizeChoices"
  />
</template>
<script setup>
const fontSizeChoices = [
  '9px',
  '10px',
  '11px',
  '12px',
  '13px',
  '14px',
  '16px',
  '18px',
  '24px',
  '30px',
  '36px',
  '48px',
  '60px',
  '72px',
].map((size) => ({ label: size, value: size }));

defineProps(['modelValue', 'placeholder']);
const emit = defineEmits(['change', 'input', 'update:modelValue']);

const onInput = (event) => {
  emit('input', event);
  emit('update:modelValue', event);
};
</script>
