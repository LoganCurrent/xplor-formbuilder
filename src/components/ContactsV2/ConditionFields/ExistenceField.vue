<template>
  <ApolloSelect
    :choices="choices"
    v-model="selectedOption"
    style="min-width: 190px"
  />
</template>

<script setup>
import { computed } from 'vue';
import ApolloSelect from '@/components/lib/ApolloSelect.vue';

const props = defineProps({
  modelValue: { type: Object, required: true },
  schema: { type: Object, required: true },
});

const emit = defineEmits(['update:modelValue']);

const choices = computed(() => {
  return [
    { label: 'has not', value: 'is_null' },
    { label: 'has', value: 'is_not_null' },
  ].filter((option) => props.schema.show.includes(option.value));
});

const selectedOption = computed({
  get: () => props.modelValue.selected_option,
  set: (optionText) => {
    emit('update:modelValue', {
      ...props.modelValue,
      selected_option: optionText,
    });
  },
});

/** This is how the schema and value model should be:
  // Example schema
  {
    name: 'field name',
    step: 1,
    type: 'existence',
    default: {
      option: 'is_null',
    },
    show: ['is_null', 'is_not_null'],
    external_id: 'field_id',
  };

  // Example field value
  {
    "step": 1,
    "type": "existence",
    "external_id": "field_id",
    "selected_option": "is_null"
  }
 */
</script>

<style scoped>
xpl-select {
  width: 13.75rem;
}
</style>
