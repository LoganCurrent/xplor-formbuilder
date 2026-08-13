<script setup>
import { computed } from 'vue';
import ApolloDatepicker from '@/components/lib/ApolloInputDate.vue';
import ApolloSelect from '@/components/lib/ApolloSelect.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import {
  getCatalogEntry,
  getDisplayChoices,
  getDirectionChoices,
  resolveTimeframeOperator,
  isRelativeOperator,
  isStaticOperator,
  isInfiniteOperator,
} from '@/utils/timeframe-operators';

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
  schema: {
    type: Object,
    required: true,
  },
});
const emit = defineEmits(['update:modelValue']);
const timeframeUnitChoices = [{ label: 'days', value: 'days' }];

const selectedTimeframe = computed(() => props.modelValue.selected_timeframe);
const selectedEntry = computed(() => getCatalogEntry(selectedTimeframe.value));
const timeframeValue = computed(() => props.modelValue.selected_value);

const isSelectedTimeframeRelative = computed(() =>
  isRelativeOperator(selectedTimeframe.value)
);

const timeframeChoices = computed(() => getDisplayChoices(props.schema.show));

const getISODateToday = () => new Date().toISOString().split('T')[0];

const newDisplay = computed(() => selectedEntry.value?.display);
const pastOrFutureChoices = computed(() => {
  if (!newDisplay.value) return [];
  return getDirectionChoices(newDisplay.value, props.schema.show);
});

const setValue = (patch = {}) =>
  emit('update:modelValue', { ...props.modelValue, ...patch });

const resetTimeframeValue = (newTimeframe) => {
  if (isInfiniteOperator(newTimeframe)) return [];

  const previousKind = selectedEntry.value?.kind;
  const nextKind = getCatalogEntry(newTimeframe)?.kind;

  if (
    timeframeValue.value.length === 0 ||
    (previousKind === 'relative' && nextKind === 'static') ||
    (previousKind !== 'relative' && nextKind === 'relative')
  ) {
    if (newTimeframe === 'between')
      return [getISODateToday(), getISODateToday()];
    return nextKind === 'static' ? [getISODateToday()] : [1];
  }
  // if the new timeframe is not between, trim length to 1
  if (newTimeframe !== 'between') return timeframeValue.value.slice(0, 1);
  return timeframeValue.value;
};

const applyOperator = (operator, options = {}) => {
  if (options.resetValue === false) {
    setValue({ selected_timeframe: operator });
    return;
  }

  setValue({
    selected_timeframe: operator,
    selected_value: resetTimeframeValue(operator),
  });
};

const onDisplayChange = (display) => {
  const preferredDirection =
    isSelectedTimeframeRelative.value && selectedEntry.value?.direction
      ? selectedEntry.value.direction
      : undefined;

  const operator = resolveTimeframeOperator({
    display,
    show: props.schema.show,
    preferredDirection,
  });

  if (operator) applyOperator(operator);
};

const onDirectionChange = (direction) => {
  if (!isSelectedTimeframeRelative.value) return;

  const display = selectedEntry.value?.display;
  if (!display) return;

  const operator = resolveTimeframeOperator({
    display,
    show: props.schema.show,
    direction,
  });

  if (operator) applyOperator(operator, { resetValue: false });
};

const timeframeDisplay = computed({
  get: () => selectedEntry.value?.display ?? null,
  set: onDisplayChange,
});

const pastOrFuture = computed({
  get: () => selectedEntry.value?.direction ?? 'from_now',
  set: onDirectionChange,
});

const updateRelativeValue = (value) => {
  setValue({ selected_value: [+value] });
};

const updateStaticValue = (index, value) => {
  const newValue = [...timeframeValue.value];
  newValue[index] = value || timeframeValue.value[index];
  setValue({ selected_value: newValue });
};
</script>

<template>
  <div class="timeframe-field-container">
    <ApolloSelect :choices="timeframeChoices" v-model="timeframeDisplay" />
    <template v-if="!isInfiniteOperator(selectedTimeframe)">
      <template v-if="isSelectedTimeframeRelative">
        <ApolloInput
          class="timeframe-value-input"
          type="number"
          :modelValue="timeframeValue[0]"
          @change="updateRelativeValue"
        />
        <ApolloSelect
          class="timeframe-unit-select"
          :choices="timeframeUnitChoices"
          :modelValue="'days'"
        />
      </template>

      <template v-else-if="isStaticOperator(selectedTimeframe)">
        <ApolloDatepicker
          :modelValue="timeframeValue[0]"
          mode="single"
          @update:modelValue="updateStaticValue(0, $event)"
        />
        <template v-if="props.modelValue.selected_timeframe === 'between'">
          <span>and</span>
          <ApolloDatepicker
            :modelValue="timeframeValue[1]"
            mode="single"
            @update:modelValue="updateStaticValue(1, $event)"
          />
        </template>
      </template>
    </template>
    <ApolloSelect
      class="timeframe-direction-select"
      v-if="isSelectedTimeframeRelative"
      :choices="pastOrFutureChoices"
      v-model="pastOrFuture"
    />
  </div>
</template>

<style scoped>
.timeframe-field-container {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}
xpl-select {
  &.timeframe-unit-select {
    width: 9rem;
  }
  &.timeframe-direction-select {
    width: 9rem;
  }
  width: 13rem;
}
.timeframe-value-input {
  width: 5rem;
}
</style>
