<template>
  <div
    class="apollo-input-container"
    :class="{ 'volume-buttons': props.showControls }"
  >
    <button
      class="volume-button decrease"
      @click="emitValue(currentValue - 1)"
      :disabled="currentValue <= props.min || $attrs.disabled"
      type="button"
    >
      <ApolloIcon icon="minus"></ApolloIcon>
    </button>
    <xpl-input
      v-bind="$attrs"
      :value="currentValue"
      @input="emitValue(Number($event.target.value))"
      @change="emitChange(Number($event.target.value))"
      v-on="forwardedEvents"
      type="number"
    >
    </xpl-input>
    <button
      class="volume-button increase"
      @click="emitValue(currentValue + 1)"
      :disabled="currentValue >= props.max || $attrs.disabled"
      type="button"
    >
      <ApolloIcon icon="plus"></ApolloIcon>
    </button>
  </div>
</template>

<script setup>
import { computed, watch } from 'vue';
import ApolloIcon from './ApolloIcon.vue';

const props = defineProps({
  modelValue: {
    type: [Number, String],
    default: undefined,
  },
  showControls: Boolean,
  min: {
    default: -Infinity,
    type: Number,
  },
  max: {
    type: Number,
    default: Infinity,
  },
});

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

const currentValue = computed(() => props.modelValue);

const emitValue = (val) => {
  emit('update:modelValue', val);
  emit('input', val);
};
const emitChange = (val) => {
  emit('change', val);
};

watch(
  () => props.modelValue,
  (val) => {
    if (val === undefined || val === null) {
      emitValue(0);
    }
  },
  { immediate: true }
);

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
.apollo-input-container.volume-buttons {
  width: fit-content;
  display: flex;
  align-items: flex-end;
}

:deep(.xpl-input input) {
  max-width: unset;
  min-width: unset;
}

.apollo-input-container.volume-buttons :deep(.xpl-input .xpl-input-label) {
  display: none;
}

.apollo-input-container.volume-buttons :deep(.xpl-input) {
  width: 5rem;
  background: white;
}

.apollo-input-container.volume-buttons :deep(.xpl-input-wrapper) {
  border-radius: 0;
}

.apollo-input-container .volume-button {
  display: none;
}

.apollo-input-container.volume-buttons .volume-button {
  display: block;
  line-height: 1.5;
  height: 100%;
  height: 2.875rem;
  width: 2.75rem;
  border: solid 1px rgb(225 226 232);
  color: var(--xpl-color-action-primary-lm);
  background: #f5f7fa;
}

.volume-button.increase {
  border-left: none;
  border-top-right-radius: 0.375rem;
  border-bottom-right-radius: 0.375rem;
}

.volume-button.decrease {
  border-right: none;
  border-top-left-radius: 0.375rem;
  border-bottom-left-radius: 0.375rem;
}
</style>
