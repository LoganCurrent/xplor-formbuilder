<template>
  <div class="xpl-checkbox-radio-container" :class="{ styled }">
    <input
      type="radio"
      :id="uniqueId"
      :name="name"
      :value="value"
      class="xpl-radio"
      :checked="checked"
      :disabled="disabled"
      :required="required"
      @change="$emit('change', value)"
      v-bind="$attrs"
    />
    <label class="xpl-label" v-if="label || description" :for="uniqueId">
      {{ label }}
      <small v-if="description" class="xpl-description">
        {{ description }}
      </small>
    </label>
  </div>
</template>

<script setup>
defineProps({
  label: {
    type: String,
    default: '',
  },
  description: {
    type: String,
    default: '',
  },
  name: {
    type: String,
    required: true,
  },
  value: {
    type: [String, Number, Boolean],
    required: true,
  },
  checked: Boolean,
  disabled: Boolean,
  required: Boolean,
  styled: Boolean,
});

defineEmits(['change']);
const uniqueId = `radio-${Math.random()
  .toString(36)
  .substring(2, 2 + 8)}`;
</script>
<style scoped>
/* override the label margin added by reboot.scss */
.xpl-checkbox-radio-container label {
  margin-bottom: 0;
}
</style>
