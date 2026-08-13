<template>
  <ApolloSelect
    style="width: 100%"
    :model-value="modelValue"
    filterable
    placeholder="Change Font Family"
    @change="($event) => $emit('change', $event)"
    @input="onInput"
    :choices="fontFamilyChoices"
    value-key="value"
  />
</template>

<script setup>
import Fonts from '@/values/fonts';

const fontFamilyChoices = Fonts.map((font) => ({
  label: font.label,
  value: font,
}));

defineProps(['modelValue', 'placeholder']);
const emit = defineEmits(['change', 'input', 'update:modelValue']);

const onInput = (event) => {
  emit('input', event);
  emit('update:modelValue', event);
};
</script>
