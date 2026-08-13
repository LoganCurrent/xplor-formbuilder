<template>
  <ApolloSelect
    :choices="choices"
    v-model="selectedOption"
    style="min-width: 190px"
  />
</template>

<script setup>
import { computed } from 'vue';
import ApolloSelect from '@/components/lib/ApolloSelect.vue';

const props = defineProps({
  modelValue: { type: Object, default: null },
  schema: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(['input', 'update:modelValue']);

const model = computed(() => props.modelValue);

const choices = computed(() => {
  const opts = props.schema.options;
  if (!opts?.length) return [];
  return opts.map(({ display_name }) => ({
    label: display_name,
    value: display_name,
  }));
});

const selectedOption = computed({
  get: () => {
    const opts = props.schema.options;
    if (!opts?.length) return '';
    const val = model.value;
    if (!val) {
      return opts[0].display_name;
    }
    const option = val.selected_option || opts[0];
    return option?.display_name ?? option?.name ?? '';
  },
  set: (optionText) => {
    const option = props.schema.options?.find(
      ({ display_name }) => display_name === optionText
    );
    if (option) setValue({ selected_option: option });
  },
});

const setValue = (patch = {}) => {
  const base = model.value || {};
  const next = { ...base, ...patch };
  emit('input', next);
  emit('update:modelValue', next);
};

/** This is how the schema and value model should be:
  // Example schema
  {
    name: 'field name',
    step: 1,
    type: 'radio',
    default: {
      option_id: 1,
    },
    options: [
      {
        value: 1,
        option_id: 1,
        display_name: 'option 1',
      },
    ],
    external_id: 'field_id',
  };

  // Example field value
  {
    "step": 1,
    "type": "radio",
    "external_id": "field_id",
    "selected_option": {
        "value": 1,
        "option_id": 1,
        "display_name": "option 1"
    }
  }

 */
</script>

<style scoped>
xpl-select {
  width: 13.75rem;
}
</style>
