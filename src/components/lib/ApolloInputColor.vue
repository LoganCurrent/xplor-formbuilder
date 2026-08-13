<template>
  <xpl-input
    v-bind="omitAttrs"
    @valueChange="handleInputChange"
    :type.attr="'color'"
    ref="xplInputRef"
    :disabled.attr="disabled"
    :value.attr="normalizedColorValue"
  />
</template>

<script setup>
import { computed, ref, watch, useAttrs } from 'vue';
const emit = defineEmits(['change', 'blur', 'input', 'update:modelValue']);
const $attrs = useAttrs();

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },
  modelValue: {
    type: String,
    default: undefined,
  },
});
/** #RGB or #RGBA shorthand (4th digit optional). */
const HEX_SHORT = /^#([0-9A-Fa-f])([0-9A-Fa-f])([0-9A-Fa-f])([0-9A-Fa-f]?)$/;
/** Hex without leading # (e.g. API returns `ed1d83`); type=color expects # or rgba. */
const BARE_HEX =
  /^[0-9A-Fa-f]{3}$|^[0-9A-Fa-f]{4}$|^[0-9A-Fa-f]{6}$|^[0-9A-Fa-f]{8}$/i;
const HEX_FULL = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;
const RGB_HSL = /^(rgb|rgba|hsl|hsla)\s*\(/i;

const normalizedColorValue = computed(() => {
  let v = props.modelValue;
  if (!v || typeof v !== 'string') return v;
  v = v.trim();

  if (!v.startsWith('#') && !RGB_HSL.test(v) && BARE_HEX.test(v)) {
    v = `#${v}`;
  }

  const m = v.match(HEX_SHORT);
  if (m) {
    const [, r, g, b, a] = m;
    const alpha = a ? (parseInt(a + a, 16) / 255).toFixed(3) : '1';
    return `rgba(${parseInt(r + r, 16)}, ${parseInt(g + g, 16)}, ${parseInt(b + b, 16)}, ${alpha})`.replace(
      /\s+/g,
      ' '
    );
  }

  if (HEX_FULL.test(v) || RGB_HSL.test(v)) return v;

  return undefined;
});

const omitAttrs = computed(() => {
  // eslint-disable-next-line no-unused-vars, @typescript-eslint/no-unused-vars
  const { value, modelValue, ...rest } = $attrs;
  return rest;
});

const xplInputRef = ref(null);

watch(xplInputRef, (newVal) => {
  if (newVal) {
    newVal.value = normalizedColorValue.value;
  }
});

watch(
  () => props.modelValue,
  () => {
    if (xplInputRef.value) {
      xplInputRef.value.value = normalizedColorValue.value;
    }
  }
);

const handleInputChange = (event) => {
  /*
   Skip emitting a change event if falsy value passed in and emitted value is falsy
   Fixes infinite loop issue where null (passed in) and '' (emitted) are treated as different values
  */
  if (!event.detail && !normalizedColorValue.value) {
    return;
  }

  /*
   * Skip emitting a change event if the value is the same as the model value
   * but allow if the value needs to be normalized to add a leading #
   */
  if (event.detail === props.modelValue) {
    return;
  }

  emit('update:modelValue', event.detail);
  emit('input', event.detail);
  emit('change', event.detail);
};
</script>
