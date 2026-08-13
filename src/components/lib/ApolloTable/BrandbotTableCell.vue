<template>
  <div class="cell" :class="{ 'is-sortable': sortable }" @click="onCellClick">
    <component v-if="renderFn" :is="CellRenderer" />
    <template v-else>{{ fallback(row) }}</template>
    <ApolloIcon
      v-if="sortable && props.sortDirection"
      :icon="
        props.sortDirection === SORT_ORDERS.ASC ? 'arrow-up' : 'arrow-down'
      "
      size="14"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { SORT_ORDERS } from './TableEnums';
import ApolloIcon from '../ApolloIcon.vue';

const emit = defineEmits(['click', 'sort-change']);
const props = defineProps({
  renderFn: {
    type: Function,
    default: undefined,
  },
  row: {
    type: Object,
    required: false,
    default: () => ({}),
  },
  fallback: {
    type: Function,
    default: () => '',
  },
  sortDirection: {
    type: String,
    default: SORT_ORDERS.OFF,
  },
  name: {
    type: String,
    required: false,
    default: '',
  },
  sortable: {
    type: Boolean,
    required: false,
    default: false,
  },
});

const onCellClick = () => {
  if (props.sortable && props.name) {
    const newSortDirection = getSortOrder(props.sortDirection);
    emit('sort-change', props.name, newSortDirection);
  }
};

const getSortOrder = (sortDirection) => {
  if (sortDirection === SORT_ORDERS.OFF) {
    return SORT_ORDERS.ASC;
  } else if (sortDirection === SORT_ORDERS.ASC) {
    return SORT_ORDERS.DESC;
  } else {
    return SORT_ORDERS.OFF;
  }
};

const CellRenderer = computed(() => {
  const renderFn = props.renderFn;
  const rowData = props.row;
  return {
    render() {
      const result = renderFn({ row: rowData });
      // Vue 3 supports returning arrays (fragments) - no need to wrap in span
      return result;
    },
  };
});
</script>

<style scoped>
.is-sortable {
  cursor: pointer;
  user-select: none;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
</style>
