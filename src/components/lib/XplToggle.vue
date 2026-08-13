<template>
  <div
    class="xpl-toggle-container"
    id="toggle-container"
    :class="{
      'xpl-toggle-container--disabled': disabled,
    }"
  >
    <input
      class="xpl-toggle"
      :class="variant === 'small' && 'xpl-toggle--small'"
      type="checkbox"
      @input="onInput"
      @change="onChange"
      :checked="Boolean(modelValue)"
      :disabled="disabled"
    />
  </div>
</template>
<script setup>
defineProps(['disabled', 'variant', 'modelValue']);
const emit = defineEmits(['change', 'input', 'update:modelValue']);
const onInput = (e) => {
  const checked = e.target.checked;
  emit('input', checked);
  emit('update:modelValue', checked);
};
const onChange = (e) => {
  emit('change', e.target.checked);
};
</script>
<style scoped>
.xpl-toggle-container {
  margin: 0;
}

.xpl-toggle {
  top: 0;
}
</style>
