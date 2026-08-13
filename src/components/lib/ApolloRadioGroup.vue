<template>
  <div class="xpl-choicelist-container">
    <ApolloRadio
      v-for="option in choices"
      :key="option.value"
      :name="name"
      :value="option.value"
      :label="option.label"
      :description="option.description"
      :disabled="option.disabled || disabled"
      :checked="modelValue === option.value"
      @change="() => onChange(option.value)"
      :styled="styled"
    />
  </div>
</template>

<script setup>
import ApolloRadio from './ApolloRadio.vue';

defineProps({
  choices: {
    type: Array,
    required: true,
  },
  modelValue: {
    type: [String, Number],
    default: undefined,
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

const emit = defineEmits(['input', 'update:modelValue']);

const onChange = (value) => {
  emit('update:modelValue', value);
  emit('input', value);
};
</script>
