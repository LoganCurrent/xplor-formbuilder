<template>
  <xpl-input
    v-bind="boundAttrs"
    @input="inputHandler"
    @valueChange="changeHandler"
    @blurEvent="$emit('blur', $event)"
    @focusEvent="$emit('focus', $event)"
    v-on="forwardedEvents"
  >
  </xpl-input>
</template>

<script setup>
import { computed, useAttrs } from 'vue';

const $attrs = useAttrs();

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: undefined,
  },
});

const boundAttrs = computed(() => {
  // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
  const { value, modelValue, ...rest } = $attrs;
  return { ...rest, value: props.modelValue };
});

const emit = defineEmits([
  'input',
  'change',
  'update:modelValue',
  'focus',
  'blur',
  'keydown',
  'keyup',
  'keypress',
]);

const inputHandler = (event) => {
  const value = event.target.value;

  emit('update:modelValue', value);
  emit('input', value);
};

const changeHandler = (event) => {
  const value = event.detail;

  emit('update:modelValue', value);
  emit('input', value);
  emit('change', value);
};

const forwardedEvents = computed(() => {
  const result = {};
  const events = ['focus', 'blur', 'keydown', 'keyup', 'keypress'];

  events.forEach((event) => {
    result[event] = (e) => emit(event, e);
  });

  return result;
});
</script>
