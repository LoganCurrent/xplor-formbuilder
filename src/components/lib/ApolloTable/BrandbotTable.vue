<template>
  <div class="bb-table-container">
    <slot></slot>
    <table class="bb-table bb-table-apollo">
      <thead>
        <tr class="bb-table-header">
          <th
            v-for="(column, name) in columns"
            :class="[column.className, { sticky }]"
            :key="name"
            :style="{ width: column.width, textAlign: column.align }"
          >
            <xpl-skeleton
              style="display: block"
              v-if="showSkeletonLoading"
              shape="rectangle"
              width="100%"
              height="1.5rem"
            />
            <component
              v-else
              :is="column.renderCell"
              v-bind="column.headerProps"
              :name="column.name"
              @sort-change="onSortChange"
              :sortDirection="
                activeSort.prop === column.prop ? activeSort.order : null
              "
            />
          </th>
        </tr>
      </thead>

      <tbody v-if="showSkeletonLoading">
        <tr v-for="(row, index) in Array(10)" :key="index" class="bb-table-row">
          <td
            v-for="(column, name) in columns"
            :class="column.className"
            :key="name"
          >
            <span class="cell">
              <xpl-skeleton
                style="display: block"
                shape="rectangle"
                width="100%"
                height="1.5rem"
              />
            </span>
          </td>
        </tr>
      </tbody>

      <tbody v-else>
        <tr
          v-for="(row, rowIndex) in sortedData"
          :key="row[props.rowKey]"
          :class="['bb-table-row', getRowClass(row, rowIndex)]"
        >
          <td
            v-for="(column, name) in columns"
            :class="column.className"
            :key="name"
            :style="{ textAlign: column.align }"
          >
            <component
              :is="column.renderCell"
              v-bind="column.renderProps"
              :row="row"
            />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { ref, provide, computed } from 'vue';
import { SORT_ORDERS } from './TableEnums';

const props = defineProps({
  data: {
    type: Array,
    required: true,
  },
  sticky: {
    type: Boolean,
    default: false,
  },
  rowKey: {
    type: String,
    default: 'id',
  },
  showSkeletonLoading: {
    type: Boolean,
    default: false,
  },
  externalSort: {
    type: Boolean,
    required: false,
    default: false,
  },
  /** Default sort, e.g. { prop: 'campaign_updated_at', order: 'descending' } */
  defaultSort: {
    type: Object,
    default: null,
  },
  /** Row class name: string or function({ row, rowIndex }) => string */
  rowClassName: {
    type: [String, Function],
    default: undefined,
  },
});

const emit = defineEmits(['sort:update']);

// provide the columns variable to the BrandbotTableColumn component,
// so that the column defs can be parsed and rendered
const columns = ref({});
provide('columns', columns);

// store the active sort prop and order (initialized from defaultSort when provided)
const activeSort = ref({ prop: null, order: null, ...props.defaultSort });

const onSortChange = (prop, order) => {
  activeSort.value = { prop, order };
  emit('sort:update', { prop, order });
};

const sortedData = computed(() => {
  if (props.externalSort || !activeSort.value.order) return props.data;
  const column = columns.value[activeSort.value.prop];
  const sortDir = activeSort.value.order == SORT_ORDERS.ASC ? 1 : -1;
  return props.data.toSorted((a, b) => {
    return (
      column.sortMethod(a[activeSort.value.prop], b[activeSort.value.prop]) *
      sortDir
    );
  });
});

const getRowClass = (row, rowIndex) => {
  if (!props.rowClassName) return '';
  return typeof props.rowClassName === 'function'
    ? props.rowClassName({ row, rowIndex })
    : props.rowClassName;
};
</script>

<style scoped>
.bb-table-container {
  width: 100%;
  border-radius: 0.625rem;
  box-sizing: border-box;
  --tw-border-opacity: 1;
  border-color: rgb(238 239 243 / var(--tw-border-opacity, 1));
  --tw-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1);
  --tw-shadow-colored:
    0 1px 3px 0 var(--tw-shadow-color), 0 1px 2px -1px var(--tw-shadow-color);
  box-shadow:
    var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000),
    var(--tw-shadow);
}

.bb-table-apollo {
  font-size: 0.875rem;
  color: var(--xpl-color-gray-1100);
  width: 100%;
  border-radius: 0.625rem;
  border-collapse: separate;
  border-spacing: 0;
  border: 1px solid var(--xpl-color-gray-400);
}

.bb-table-header th {
  color: var(--xpl-color-gray-600);
  background-color: var(--xpl-color-gray-50);
  text-transform: capitalize;
  padding: 0.75rem;
  border-bottom: 1px solid var(--xpl-color-gray-400);
}

.bb-table-header th.sticky {
  position: sticky;
  top: 0;
  z-index: 1;
  border-top: 1px solid var(--xpl-color-gray-400);
}

.bb-table-header th:not(:last-child) {
  border-right: 1px solid var(--xpl-color-gray-400);
}

.bb-table-row td {
  color: var(--xpl-color-gray-1000);
  background-color: white;
  padding: 0.75rem;
  border-bottom: 1px solid var(--xpl-color-gray-400);
}

.bb-table-row td ::v-deep a {
  overflow-wrap: anywhere;
}

.bb-table-row td:not(:last-child) {
  border-right: 1px solid var(--xpl-color-gray-400);
}

.bb-table-row:last-child td {
  border-bottom: none;
}

/* Corner radius for first and last cells */
.bb-table-header th:first-child {
  border-top-left-radius: 0.625rem;
}

.bb-table-header th:last-child {
  border-top-right-radius: 0.625rem;
}

.bb-table-row:last-child td:first-child {
  border-bottom-left-radius: 0.625rem;
}

.bb-table-row:last-child td:last-child {
  border-bottom-right-radius: 0.625rem;
}
</style>
