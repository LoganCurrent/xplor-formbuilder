<template>
  <div class="xpl-checkbox-radio-container">
    <input
      class="xpl-checkbox"
      id="id"
      type="checkbox"
      :checked="Boolean(modelValue)"
      @input="onInput"
      @change="onChange"
      :disabled="disabled"
      ref="checkbox"
    />
  </div>
</template>
<script setup>
import { onMounted, watch, ref } from 'vue';

const props = defineProps([
  'disabled',
  'variant',
  'modelValue',
  'indeterminate',
]);
const emit = defineEmits(['change', 'input', 'update:modelValue']);

const onInput = (e) => {
  const checked = e.target.checked;
  emit('update:modelValue', checked);
  emit('input', checked);
};
const onChange = (e) => {
  emit('change', e.target.checked);
};
const checkbox = ref(null);

onMounted(() => {
  if (checkbox.value) {
    checkbox.value.indeterminate = props.indeterminate;
  }
});

watch(
  () => props.indeterminate,
  (newVal) => {
    if (checkbox.value) {
      checkbox.value.indeterminate = newVal;
    }
  }
);
</script>
<style scoped>
.xpl-checkbox-radio-container {
  margin: 0;
}

.xpl-checkbox-radio-container .xpl-checkbox {
  top: 0;
}
</style>
