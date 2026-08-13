<template>
  <BrandbotTable
    :data="tableData"
    row-key="uuid"
    :showSkeletonLoading="isLoading"
    @sort:update="onSortChange"
    :externalSort="true"
  >
    <!-- row selecting checkboxes -->
    <BrandbotTableColumn width="3rem" class-name="row-select">
      <template #header>
        <ApolloCheckbox
          :model-value="allRowsSelected"
          @change="(checked) => onSelect(tableData, checked)"
          :indeterminate="selectedRowsCount.length > 0 && !allRowsSelected"
          :disabled="selectedEverything"
        />
      </template>
      <template #default="{ row }">
        <ApolloCheckbox
          :model-value="Boolean(rowSelectModel[row.id]) || selectedEverything"
          @change="(checked) => onSelect([row], checked)"
          :disabled="selectedEverything"
        />
      </template>
    </BrandbotTableColumn>

    <!-- Email -->
    <BrandbotTableColumn
      prop="email"
      sortable
      class-name="email-column"
      label="Email Address"
    >
      <template #default="{ row }">
        <span v-if="isArchived">{{ row.email }}</span>
        <router-link v-else :to="'/contacts/' + row.uuid">
          {{ row.email }}
        </router-link>
      </template>
    </BrandbotTableColumn>

    <!-- Name -->
    <BrandbotTableColumn prop="fullname" label="Name" class-name="name-column">
    </BrandbotTableColumn>

    <!-- Date Added -->
    <BrandbotTableColumn v-if="showDateAddedColumn" label="Date Added">
      <template #default="{ row }">
        <span :title="new Date(row.created_at)">
          {{ formatTimestampString(row.created_at) }}
        </span>
      </template>
    </BrandbotTableColumn>

    <!-- Date Archived (only shown for archived contacts) -->
    <BrandbotTableColumn v-if="isArchived" label="Date Archived">
      <template #default="{ row }">
        <span v-if="row.deleted_at" :title="new Date(row.deleted_at)">
          {{ formatTimestampString(row.deleted_at) }}
        </span>
        <span v-else>-</span>
      </template>
    </BrandbotTableColumn>

    <!-- Source -->
    <BrandbotTableColumn
      v-if="optionalColumns.includes('source')"
      label="Source"
      class-name="source-column"
    >
      <template #default="{ row }">
        <span>{{ contactSource(row) }}</span>
      </template>
    </BrandbotTableColumn>

    <!-- SMS Subscription status -->
    <BrandbotTableColumn
      v-if="optionalColumns.includes('sms')"
      label="SMS"
      class-name="sms-sub-status-column"
      width="4.75rem"
    >
      <template #default="{ row }">
        <ApolloIcon
          v-if="row.unsubscribed_sms_at"
          icon="minus"
          size="25"
          class="icon-not-subscribed"
        ></ApolloIcon>
        <ApolloIcon v-else icon="circle-check-1" :size="25"></ApolloIcon>
      </template>
    </BrandbotTableColumn>

    <!-- Email Subscription status -->
    <BrandbotTableColumn
      v-if="optionalColumns.includes('emailSubscribed')"
      label="Email"
      class-name="email-sub-status-column"
      width="4.75rem"
    >
      <template #default="{ row }">
        <ApolloIcon
          v-if="row.unsubscribed_at"
          icon="minus"
          size="25"
          class="icon-not-subscribed"
        ></ApolloIcon>
        <ApolloIcon v-else icon="circle-check-1" :size="25"></ApolloIcon>
      </template>
    </BrandbotTableColumn>
  </BrandbotTable>
</template>

<script setup>
import { computed } from 'vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';

const props = defineProps({
  tableData: {
    type: Array,
    required: true,
  },
  rowSelectModel: {
    type: Object,
    required: true,
  },
  selectedEverything: {
    type: Boolean,
    default: false,
  },
  optionalColumns: {
    type: Array,
    required: true,
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
  isArchived: {
    type: Boolean,
    default: false,
  },
});
const emit = defineEmits(['rowSelect', 'sortChange']);
const showDateAddedColumn = computed(
  () => !props.isArchived || props.optionalColumns.includes('date')
);
const onSortChange = (sortEvent) => {
  let { prop, order } = sortEvent;
  if (order) order = order === 'ascending' ? 'asc' : 'desc';
  emit('sortChange', { prop, order });
};

// show the selectAll checkbox value based on selected rows' on current page
const selectedRowsCount = computed(() =>
  props.tableData.filter(({ id }) => props.rowSelectModel[id])
);

// can be improved by using a counter instead of iterating every time
const allRowsSelected = computed(
  () =>
    (selectedRowsCount.value.length === props.tableData.length &&
      props.tableData.length > 0) ||
    props.selectedEverything
);

const onSelect = (rows, checked) =>
  emit(
    'rowSelect',
    rows.map((row) => row.id),
    checked
  );

const localisedFormatter = new Intl.DateTimeFormat(navigator.language);
const formatTimestampString = (timestampString) => {
  return localisedFormatter.format(new Date(timestampString)).toUpperCase();
};

const contactSource = (row) => {
  const { source, metadata } = row;
  switch (source) {
    case 'mindbody':
      return 'MINDBODY';
    case 'pike13':
      return 'Pike13';
    case 'brandbot': {
      const parsedMetadata = metadata ? JSON.parse(metadata) : {};
      return parsedMetadata.entrance_form_id
        ? 'Form Submission'
        : 'Manual Upload';
    }
    case 'sms':
      return 'SMS';
    case 'marianatek':
      return 'MarianaTek';
    default:
      return source;
  }
};
</script>

<style scoped>
::v-deep .bb-table-apollo .row-select .cell {
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: visible;
  height: 1.5rem;
  :deep .xpl-label {
    display: none;
  }
}

::v-deep table.bb-table-apollo td.email-sub-status-column .cell,
::v-deep table.bb-table-apollo td.sms-sub-status-column .cell {
  display: flex;
  justify-content: center;
  align-items: center;
  color: var(--xpl-color-green-700);
  .icon-not-subscribed {
    color: var(--xpl-color-gray-500);
  }
}

.ncentive-column {
  white-space: pre-wrap;
  word-wrap: break-word;
}

.clickable-name {
  color: var(--xpl-color-gray-1100);
  cursor: pointer;
  text-decoration: none;
}

.clickable-name:hover {
  text-decoration: underline;
  color: var(--xpl-color-purple-800);
}
</style>
