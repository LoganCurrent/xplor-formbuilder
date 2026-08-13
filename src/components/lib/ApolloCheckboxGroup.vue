<template>
  <div>
    <xpl-checkbox
      v-for="option in choices"
      :key="option.value"
      :name.attr="name"
      :value.attr="option.value"
      :label="option.label"
      :description="option.description"
      :disabled.attr="option.disabled || disabled"
      :checked="selectedValues.has(option.value)"
      @change="handleChange(option.value)"
      :styled="styled"
    >
      <slot name="label">{{ option.label }}</slot>
    </xpl-checkbox>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const emit = defineEmits(['input', 'update:modelValue']);

const props = defineProps({
  choices: {
    type: Array,
    required: true,
  },
  modelValue: {
    type: Array,
    default: () => [],
  },
  name: {
    type: String,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  styled: {
    type: Boolean,
    default: false,
  },
});

const selectedValues = computed(() => new Set(props.modelValue ?? []));

const handleChange = (optionValue) => {
  const newValues = new Set(props.modelValue ?? []);

  if (newValues.has(optionValue)) {
    newValues.delete(optionValue);
  } else {
    newValues.add(optionValue);
  }

  const result = Array.from(newValues);
  emit('input', result);
  emit('update:modelValue', result);
};
</script>
