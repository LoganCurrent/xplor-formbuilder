<template>
  <div class="times">
    <ApolloSelect
      :model-value="timeSlot.hour"
      @change="(hour) => onChange({ hour })"
      filterable
      placeholder="Hour"
      :choices="hourChoices"
      style="min-width: 80px"
    />

    <ApolloSelect
      :model-value="timeSlot.min"
      @change="(min) => onChange({ min })"
      filterable
      placeholder="Minutes"
      :choices="minuteChoices"
      style="min-width: 80px"
    />

    <ApolloSelect
      :model-value="timeSlot.ampm"
      @change="(ampm) => onChange({ ampm })"
      filterable
      :choices="ampmChoices"
      style="min-width: 80px"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
});

const emit = defineEmits(['input', 'update:modelValue']);

const timeSlot = computed(() => props.modelValue ?? {});

const onChange = (newValue) => {
  const next = { ...timeSlot.value, ...newValue };
  emit('input', next);
  emit('update:modelValue', next);
};

const hourChoices = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((hour) => ({
  label: String(hour),
  value: hour,
}));

const minuteChoices = [
  '00',
  '05',
  '10',
  '15',
  '20',
  '25',
  '30',
  '35',
  '40',
  '45',
  '50',
  '55',
].map((min) => ({ label: min, value: min }));

const ampmChoices = ['AM', 'PM'].map((ampm) => ({ label: ampm, value: ampm }));
</script>

<style scoped>
.times {
  display: flex;
  gap: 0.5rem;
}
</style>
