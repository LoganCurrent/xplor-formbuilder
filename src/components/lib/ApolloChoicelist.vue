<template>
  <div class="apollo-choicelist">
    <xpl-choicelist
      :multi="multi"
      :styled="styled"
      :heading="heading"
      :description="description"
      :name.attr="`${name}-${nameId}`"
      @choicelistValueChange="handleChoicelistValueChange"
      ref="choicelistRef"
      :disabled.attr="disabled"
      v-bind="$attrs"
    />
  </div>
</template>
<script setup>
import { watch, ref, onMounted } from 'vue';

const props = defineProps({
  choices: {
    type: Array,
    required: true,
    default: () => [],
    validator(items) {
      function isSimpleOption(obj) {
        return (
          typeof obj.label === 'string' &&
          ['string', 'boolean', 'number'].includes(typeof obj.value)
        );
      }

      const result = items.every((item) => isSimpleOption(item));

      if (!result) {
        console.warn(
          'Invalid choice',
          items.find((item) => !isSimpleOption(item)),
          'label must be a string, value must be a string, boolean, number, or object'
        );
      }
      return result;
    },
  },
  multi: {
    type: Boolean,
    default: false,
  },
  styled: {
    type: Boolean,
    default: false,
  },
  heading: {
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
  modelValue: {
    type: [Array, String, Boolean, Number],
    default: undefined,
    validator: (value) => {
      function isSimpleValue(value) {
        return ['string', 'boolean', 'number'].includes(typeof value);
      }

      if (Array.isArray(value)) {
        return value.every(isSimpleValue);
      }

      return !value || isSimpleValue(value);
    },
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  nameId: {
    type: String,
    default: () => Math.random().toString(36).substring(2, 11),
  },
});

const emit = defineEmits(['update:modelValue', 'input', 'change']);

const choicelistRef = ref(null);

const updateSelectedChoices = () => {
  if (!choicelistRef.value) {
    return;
  }

  const val = props.modelValue;
  choicelistRef.value.choices = props.choices.map((choice) => ({
    ...choice,
    checked: props.multi ? val?.includes(choice.value) : val === choice.value,
  }));
};

const getOriginalValue = (value) => {
  return props.choices.find((choice) => {
    if (['boolean', 'number'].includes(typeof choice.value)) {
      return choice.value === JSON.parse(value);
    }
    return choice.value === value;
  })?.value;
};

const handleChoicelistValueChange = (event) => {
  const originalValue = getOriginalValue(event.detail);

  emit('update:modelValue', originalValue);
  emit('input', originalValue);
  emit('change', originalValue);
};

watch(
  () => props.modelValue,
  () => {
    updateSelectedChoices();
  },
  { deep: true }
);

watch(choicelistRef, () => {
  updateSelectedChoices();
});

onMounted(() => {
  updateSelectedChoices();
});
</script>
