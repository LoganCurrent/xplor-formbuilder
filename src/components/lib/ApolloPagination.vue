<template>
  <xpl-pagination
    v-if="computedTotalPages > 0"
    :total-pages="computedTotalPages"
    :with-page-control="withPageControl"
    :current-page="currentPage"
    :selected-rows-per-page="rowsPerPage"
    :rows-per-page-options.attr="rowsPerPageOptions?.toString()"
    @pageChange="onPageChange"
    @rowsPerPageChange="onRowsPerPageChange"
  />
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  totalPages: {
    type: Number,
    default: 0,
  },
  totalItems: {
    type: Number,
    default: 0,
  },
  rowsPerPage: {
    type: Number,
    default: 0,
  },
  withPageControl: {
    type: Boolean,
    default: false,
  },
  currentPage: {
    type: Number,
    default: 1,
  },
  rowsPerPageOptions: {
    type: [String, Number],
    default: '',
  },
});

const computedTotalPages = computed(() => {
  if (!props.totalPages && props.totalItems && props.rowsPerPage) {
    return Math.ceil(props.totalItems / props.rowsPerPage);
  }
  return props.totalPages;
});

const emit = defineEmits(['pageChange', 'rowsPerPageChange']);

const onPageChange = (event) => {
  emit('pageChange', event.detail);
};

const onRowsPerPageChange = (event) => {
  emit('rowsPerPageChange', event.detail);
};

// Used by unit tests: CustomEvent on xpl-pagination does not reach these handlers in JSDOM.
defineExpose({ onPageChange, onRowsPerPageChange });
</script>
