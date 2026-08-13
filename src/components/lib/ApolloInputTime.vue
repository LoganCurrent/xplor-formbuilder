<template>
  <xpl-input
    v-bind="omitAttrs"
    @valueChange="handleValueChange"
    @blurEvent="$emit('blur', $event)"
    v-on="forwardedEvents"
    type="time"
    :time-format="timeFormat"
    :min="min"
    :max="max"
    :step="step"
    ref="xplInputRef"
  />
</template>

<script setup>
import { ref, watch, onMounted, useAttrs, computed } from 'vue';
const emit = defineEmits([
  'input',
  'update:modelValue',
  'change',
  'focus',
  'blur',
  'keydown',
  'keyup',
  'keypress',
]);

const props = defineProps({
  modelValue: {
    type: String,
    default: undefined,
  },
  min: {
    type: String,
    default: '00:00',
  },
  max: {
    type: String,
    default: '23:59',
  },
  step: {
    type: Number,
    default: 30,
  },
  timeFormat: {
    type: String,
    default: '24h',
    validator: (value) => ['12h', '24h'].includes(value),
  },
});

const xplInputRef = ref(null);
const $attrs = useAttrs();
const omitAttrs = computed(() => {
  // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
  const { value, modelValue, ...rest } = $attrs;
  return rest;
});

watch(
  () => props.modelValue,
  (newVal) => {
    if (xplInputRef.value) {
      xplInputRef.value.value = newVal;
    }
  }
);

watch(xplInputRef, (newVal) => {
  if (newVal) {
    newVal.value = props.modelValue;
  }
});

onMounted(() => {
  if (xplInputRef.value) {
    xplInputRef.value.value = props.modelValue;
  }
});

const handleValueChange = (event) => {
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

<style scoped>
/* reset margin-bottom for xpl-input-pre caused by reboot.scss */
::v-deep .xpl-input-pre {
  margin-bottom: 0;
}
</style>
