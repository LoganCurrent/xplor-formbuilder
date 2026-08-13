<template>
  <div>
    <BrandbotTable
      :data="tableData"
      row-key="id"
      :key="tableKey"
      :showSkeletonLoading="isLoading"
    >
      <!-- Row selecting checkboxes -->
      <BrandbotTableColumn prop="selected" width="48px" class-name="row-select">
        <template #header>
          <XplCheckbox
            :model-value="selectAllReal || tableData.every((c) => c.selected)"
            @change="$emit('select-all-toggle')"
          />
        </template>
        <template #default="{ row }">
          <XplCheckbox
            :model-value="selectAllReal || Boolean(row.selected)"
            @change="$emit('toggle-contact', row)"
          />
        </template>
      </BrandbotTableColumn>

      <!-- Email Address -->
      <BrandbotTableColumn
        v-if="visibleColumns.email"
        prop="email"
        sortable
        class-name="email-column"
      >
        <template #header>
          <span>Email Address</span>
        </template>
        <template #default="{ row }">
          <router-link :to="'/contacts/' + row.uuid" target="_blank">
            {{ $filters.maskEmail(row.email, row.fullname) }}
          </router-link>
        </template>
      </BrandbotTableColumn>

      <!-- Name -->
      <BrandbotTableColumn
        v-if="visibleColumns.name"
        prop="fullname"
        sortable
        class-name="name-column"
      >
        <template #header>
          <span>Name</span>
        </template>
        <template #default="{ row }">
          {{ row.fullname }}
        </template>
      </BrandbotTableColumn>

      <!-- Date -->
      <BrandbotTableColumn
        v-if="visibleColumns.date"
        prop="created_at"
        sortable
        class-name="date-column"
      >
        <template #header>
          <span>Date</span>
        </template>
        <template #default="{ row }">
          {{ $filters.humanDate(row.created_at) }}
        </template>
      </BrandbotTableColumn>

      <!-- Source -->
      <BrandbotTableColumn
        v-if="visibleColumns.source"
        prop="source"
        sortable
        class-name="source-column"
      >
        <template #header>
          <span>Source</span>
        </template>
        <template #default="{ row }">
          {{ $filters.contactSource(row.source) }}
        </template>
      </BrandbotTableColumn>

      <!-- Email Subscribed -->
      <BrandbotTableColumn
        v-if="visibleColumns.emailSubscribed"
        label="Email"
        align="center"
        class-name="email-subscription-column"
      >
        <template #default="{ row }">
          <xpl-icon
            v-if="emailSubscribed(row)"
            icon="circle-check-1"
            class="subscriptionStyle"
            size="25"
          ></xpl-icon>
          <xpl-icon
            v-else
            icon="minus"
            size="25"
            class="subscriptionDash"
          ></xpl-icon>
        </template>
      </BrandbotTableColumn>

      <!-- SMS Subscribed -->
      <BrandbotTableColumn
        v-if="visibleColumns.smsSubscribed"
        label="SMS"
        align="center"
        class-name="sms-subscription-column"
      >
        <template #default="{ row }">
          <xpl-icon
            v-if="smsSubscribed(row)"
            icon="circle-check-1"
            class="subscriptionStyle"
            size="25"
          ></xpl-icon>
          <xpl-icon
            v-else
            icon="minus"
            size="25"
            class="subscriptionDash"
          ></xpl-icon>
        </template>
      </BrandbotTableColumn>

      <!-- Added By -->
      <BrandbotTableColumn
        v-if="visibleColumns.addedBy"
        label="Added By"
        align="left"
        class-name="added-column"
      >
        <template #default="{ row }">
          <span class="text-muted">
            {{ getSourceOrigin(row.list_source) }}
          </span>
        </template>
      </BrandbotTableColumn>
    </BrandbotTable>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import XplCheckbox from '@/components/lib/XplCheckbox.vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';

const props = defineProps([
  'tableData',
  'selectAll',
  'selectAllReal',
  'totalContacts',
  'visibleColumns',
  'isLoading',
]);

defineEmits([
  'toggle-contact',
  'select-all-toggle',
  'select-all-real',
  'unselect-all',
]);

// Create a computed key that changes when visibleColumns changes
// This forces the table to re-render when columns are toggled
const tableKey = computed(() => {
  return JSON.stringify(props.visibleColumns);
});

const emailSubscribed = (contact) => {
  // Check email_optin field (true/1 = subscribed, false/0/null = not subscribed)
  return Boolean(contact.email_optin);
};

const smsSubscribed = (contact) => {
  // Check sms_optin field (true/1 = subscribed, false/0/null = not subscribed)
  return Boolean(contact.sms_optin);
};

const getSourceOrigin = (value) => {
  if (value === 'automatic') {
    return 'Automatic';
  }
  if (value === 'manual') {
    return 'Manual';
  }
  return value;
};
</script>

<style scoped>
.select-all-banner {
  background-color: rgb(180, 224, 250);
  color: rgb(29, 54, 75);
  font-size: 0.75rem;
  padding: 0.5rem;
  text-align: center;
  margin-bottom: 1rem;
  border-radius: 4px;
}

.select-all-banner a {
  color: rgb(29, 54, 75);
  text-decoration: underline;
}

::v-deep .bb-table-apollo .row-select .cell {
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: visible;
  height: 1.5rem;
}

::v-deep .bb-table-apollo .email-column .cell a {
  color: #007bff;
  text-decoration: none;
}

::v-deep .bb-table-apollo .email-column .cell a:hover {
  text-decoration: underline;
}

::v-deep .bb-table-apollo .email-subscription-column .cell,
::v-deep .bb-table-apollo .sms-subscription-column .cell {
  color: #6c757d;
  display: flex;
  justify-content: center;
  align-items: center;
  height: 1.5rem;
}

::v-deep .bb-table-apollo .added-column .cell {
  color: #6c757d;
}
.subscriptionStyle {
  color: rgba(0, 128, 0, 1);
}
.subscriptionDash {
  color: #999ba8;
}
</style>
