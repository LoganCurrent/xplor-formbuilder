<template><meta name="coldef" /></template>

<script setup>
import { onBeforeMount, inject, useSlots, onUnmounted, markRaw } from 'vue';
import BrandbotTableCell from './BrandbotTableCell.vue';

/**
 * This componenet is pure DSL, it doesn't do any column rendering,
 * it only serves as a convenient way to define the column defs and provides them to the BrandbotTable component.
 */
const props = defineProps({
  label: {
    type: String,
    required: false,
    default: '',
  },
  // a prop is a key in the row object
  prop: {
    type: String,
    required: false,
    default: undefined,
  },
  // a width for the column
  width: {
    type: String,
    required: false,
    default: '',
  },
  // whether the column is sortable, prop is required for this to work
  sortable: {
    type: Boolean,
    required: false,
    default: false,
  },
  // a function that takes two values and returns a number,
  // a custom sort method can be provided using this
  sortMethod: {
    type: Function,
    required: false,
    default: (a, b) => (a > b ? 1 : -1),
  },
  // a class name to be applied to the column
  className: {
    type: String,
    required: false,
    default: '',
  },
  // an identifier is a unique key for the column,
  // if identifier is provided, it will be used to identify the column in the table
  // if prop is provided, it will be used to identify the column in the table
  // if both are provided, identifier will be used
  // this is required if you are dynamically adding/removing columns
  identifier: {
    type: String,
    required: false,
    default: undefined,
  },
  // the alignment of the column
  align: {
    type: String,
    required: false,
    default: 'left',
  },
});

const columns = inject('columns');
const slots = useSlots();
const uniqueId =
  props.identifier ||
  `v-bb-table-col-${Math.random()
    .toString(36)
    .substring(2, 2 + 8)}`;

onBeforeMount(() => {
  columns.value = {
    ...columns.value,
    [props.prop || uniqueId]: {
      label: props.label,
      prop: props.prop,
      name: props.prop || uniqueId,
      sortMethod: props.sortMethod,
      width: props.width,
      className: props.className,
      align: props.align,
      headerProps: {
        renderFn: slots.header,
        fallback: () => props.label,
        sortable: props.sortable,
      },
      renderCell: markRaw(BrandbotTableCell),
      renderProps: {
        renderFn: slots.default,
        fallback: (row) => row[props.prop],
      },
    },
  };
});

onUnmounted(() => {
  delete columns.value[props.prop || uniqueId];
  columns.value = {
    ...columns.value,
  };
});
</script>
