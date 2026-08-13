<template>
  <xpl-select
    v-if="$attrs.filterable === undefined"
    :truncate="truncate ? 'true' : 'false'"
    :disabled.attr="disabled || loading"
    :label="label"
    :description="description"
    :placeholder.attr="loading ? 'Loading...' : placeholder"
    ref="selectElementRef"
    :mode="mode"
    :name="name"
    :select-icon="selectIcon"
    @changeEvent="onSelect"
    @triggerDropdown="onTriggerDropdown"
    @click.stop.prevent
    :data-testid="dataTestid"
    :id="id"
  />
  <ApolloFilterableSelect
    v-else
    :loading="loading"
    :disabled.attr="disabled"
    :label="label"
    :description="description"
    :placeholder.attr="loading ? 'Loading...' : placeholder"
    v-model="selectValue"
    :choices="choices"
    :value-key="valueKey"
    :mode="mode"
    :name="name"
    :select-icon="selectIcon"
    @triggerDropdown="onTriggerDropdown"
    :data-testid="dataTestid"
    :id="id"
  />
</template>
<script setup>
import ApolloFilterableSelect from '@/components/lib/ApolloFilterableSelect.vue';
import { isEqual } from 'lodash';
import { computed, ref, watch } from 'vue';

const props = defineProps({
  choices: {
    type: Array,
    required: true,
    validator(items) {
      function isSimpleOption(obj) {
        return (
          typeof obj.label === 'string' &&
          ['string', 'boolean', 'number', 'object'].includes(typeof obj.value)
        );
      }

      function isGroup(obj) {
        return (
          typeof obj.groupName === 'string' &&
          Array.isArray(obj.options) &&
          obj.options.every((opt) => isSimpleOption(opt))
        );
      }

      const result = items.every(
        (item) => isSimpleOption(item) || isGroup(item)
      );

      if (!result) {
        console.warn(
          'Invalid choice',
          items.find((item) => !isSimpleOption(item) && !isGroup(item)),
          'label must be a string, value must be a string, boolean, number, or object'
        );
      }
      return result;
    },
  },
  modelValue: {
    type: [String, Number, Boolean, Object, Array],
    default: '',
    validator: (value) => {
      function isSimpleValue(value) {
        return ['string', 'boolean', 'number', 'object'].includes(typeof value);
      }

      if (Array.isArray(value)) {
        return value.every(isSimpleValue);
      }

      return !value || isSimpleValue(value);
    },
  },
  valueKey: {
    type: String,
    default: 'id',
  },
  mode: {
    type: String,
    default: 'single',
    validator: (value) => ['single', 'multi'].includes(value),
  },
  label: {
    type: String,
    default: undefined,
  },
  description: {
    type: String,
    default: undefined,
  },
  placeholder: {
    type: String,
    default: undefined,
  },
  name: {
    type: String,
    default: undefined,
  },
  selectIcon: {
    type: String,
    default: 'chevron-down',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  truncate: {
    type: Boolean,
    default: true,
  },
  dataTestid: {
    type: String,
    default: undefined,
  },
  id: {
    type: String,
    default: undefined,
  },
});

const emit = defineEmits([
  'change',
  'input',
  'triggerDropdown',
  'update:modelValue',
]);
const selectElementRef = ref(null);

const selectValue = computed({
  get: () => props.modelValue,
  set: (v) => {
    emit('update:modelValue', v);
    emit('input', v);
    emit('change', v);
  },
});

const stringifyValue = (value) => {
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'object' && value && value[props.valueKey]) {
    return `${value[props.valueKey]}`;
  }

  return JSON.stringify(value);
};

const normalizedValue = computed(() => {
  const val = selectValue.value;
  if (val === undefined) {
    return;
  }

  if (Array.isArray(val)) {
    return val.map(stringifyValue);
  }
  return stringifyValue(val);
});

const normalizedChoices = computed(() => {
  return props.choices?.map((choice) => {
    if (choice.groupName) {
      return {
        ...choice,
        options: choice.options.map((option) => ({
          ...option,
          originalValue: option.value,
          value: stringifyValue(option.value),
        })),
      };
    }
    return {
      ...choice,
      originalValue: choice.value,
      value: stringifyValue(choice.value),
    };
  });
});

const getOriginalValue = (value) => {
  const flatMapChoices = normalizedChoices.value.reduce((acc, choice) => {
    if (choice.groupName) {
      return acc.concat(choice.options);
    }
    return acc.concat(choice);
  }, []);

  const choice = flatMapChoices.find((choice) => choice.value === value);

  return choice?.originalValue;
};

const onSelect = (event) => {
  const value = event.detail;

  const originalValue = Array.isArray(value)
    ? value.map(getOriginalValue)
    : getOriginalValue(value);

  if (!isEqual(originalValue, selectValue.value)) {
    emit('update:modelValue', originalValue);
    emit('input', originalValue);
    emit('change', originalValue);
  }
};

const onTriggerDropdown = (event) => {
  emit('triggerDropdown', event);
};

const updateSelect = (key, value) => {
  if (selectElementRef.value) {
    selectElementRef.value[key] = value;
  }
};

watch(
  () => props.choices,
  () => {
    updateSelect('choices', normalizedChoices.value);
  }
);
watch(selectValue, () => {
  updateSelect('selectedValues', normalizedValue.value);
});

watch(selectElementRef, (newRef) => {
  if (newRef) {
    updateSelect('choices', normalizedChoices.value);
    updateSelect('selectedValues', normalizedValue.value);
  }
});
</script>
