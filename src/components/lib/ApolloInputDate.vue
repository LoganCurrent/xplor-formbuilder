<template>
  <xpl-input
    v-bind="omitAttrs"
    @valueChange="handleValueChange"
    @blurEvent="$emit('blur', $event)"
    @rangeSelected="handleRangeSelected"
    v-on="forwardedEvents"
    :type.attr="'date'"
    ref="xplInputRef"
  />
</template>

<script setup>
import { computed, ref, watch, onMounted, useAttrs } from 'vue';
const emit = defineEmits([
  'input',
  'update:modelValue',
  'change',
  'focus',
  'blur',
  'keydown',
  'keyup',
  'keypress',
  'rangeSelected',
]);

const $attrs = useAttrs();
const props = defineProps({
  modelValue: {
    type: [String, Array],
    default: undefined,
  },
  mode: {
    type: String,
    default: 'single',
  },
});

const omitAttrs = computed(() => {
  // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
  const { value, modelValue, ...rest } = $attrs;
  return { ...rest, mode: props.mode };
});

const xplInputRef = ref(null);
const rangeSelectedRef = ref(false);

onMounted(() => {
  if (xplInputRef.value) {
    xplInputRef.value.value = props.modelValue;
  }
});

watch(
  () => props.modelValue,
  (newVal) => {
    if (xplInputRef.value) {
      xplInputRef.value.value = newVal;
    }
  }
);

const handleValueChange = (event) => {
  let value = event.detail;

  // xpl-input returns a string like "2025-07-01 to 2025-07-02" for range mode
  // but we need to return an array to match existing behavior
  if (
    props.mode === 'range' &&
    typeof value === 'string' &&
    value.includes(' to ')
  ) {
    value = value.split(' to ');
  }

  // If the range is not complete, don't emit the change event
  if (props.mode === 'range' && !rangeSelectedRef.value) {
    return;
  }

  emit('update:modelValue', value);
  emit('input', value);
  emit('change', value);
  rangeSelectedRef.value = false;
};

const handleRangeSelected = (event) => {
  emit('rangeSelected', event.detail);
  rangeSelectedRef.value = true;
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
