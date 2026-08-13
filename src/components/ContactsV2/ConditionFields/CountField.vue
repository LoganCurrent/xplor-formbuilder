<template>
  <div class="count-field-container">
    <div class="count-field-select">
      <ApolloSelect
        :choices="choices"
        v-model="selectedOption"
        placeholder="Select Filter"
        style="min-width: 190px"
      />
    </div>
    <ApolloInput
      @change="updateCount($event, 'min')"
      :model-value="selectedCount[0]"
      type="number"
    />
    <template v-if="model.selected_option === 'between'">
      <span>and</span>
      <ApolloInput
        type="number"
        :model-value="selectedCount[1]"
        @change="updateCount($event, 'max')"
      />
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import ApolloSelect from '@/components/lib/ApolloSelect.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';

const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
  schema: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(['input', 'update:modelValue']);

const model = computed(() => props.modelValue ?? {});

const optionsMap = {
  at_least: 'greater than or equal to',
  greater_than: 'greater than',
  exactly: 'exactly',
  less_than: 'less than',
  less_than_or_equal_to: 'less than or equal to',
  between: 'between',
};

const reverseOptionsMap = {
  'less than or equal to': 'less_than_or_equal_to',
  'greater than': 'greater_than',
  exactly: 'exactly',
  'less than': 'less_than',
  'greater than or equal to': 'at_least',
  between: 'between',
};
const desiredOrder = [
  'greater than or equal to',
  'greater than',
  'exactly',
  'less than',
  'less than or equal to',
  'between',
];
const choices = computed(() => {
  return props.schema.show
    .map((optionKey) => ({
      label: optionsMap[optionKey],
      value: optionsMap[optionKey],
    }))
    .sort(
      (a, b) => desiredOrder.indexOf(a.label) - desiredOrder.indexOf(b.label)
    );
});

const selectedOption = computed({
  get: () => {
    let optionKey = model.value.selected_option;
    return optionsMap[optionKey];
  },
  set: (optionText) => {
    const newOption = reverseOptionsMap[optionText];
    const selectedValue =
      newOption === 'between'
        ? [selectedCount.value[0], selectedCount.value[0] + 1]
        : [selectedCount.value[0]];
    if (newOption)
      setValue({ selected_option: newOption, selected_value: selectedValue });
  },
});

const selectedCount = computed(
  () => model.value.selected_value?.map((value) => +value) ?? []
);
const updateCount = (countValue, type) => {
  const newCount = [...selectedCount.value];
  if (type === 'min') newCount[0] = countValue;
  else newCount[1] = countValue;
  const numericValues = newCount.map((value) => +value).sort((a, b) => a - b);

  setValue({
    selected_value: numericValues,
  });
};

const setValue = (patch = {}) => {
  const next = { ...model.value, ...patch };
  emit('input', next);
  emit('update:modelValue', next);
};
</script>

<style scoped>
.count-field-container {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
}
.count-field-select {
  width: 12.5rem;
}
::v-deep .xpl-input-label {
  display: none;
}
</style>
