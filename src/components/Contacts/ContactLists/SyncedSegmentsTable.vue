<template>
  <BrandbotTable
    :data="tableData"
    row-key="id"
    :showSkeletonLoading="isLoading"
  >
    <!-- Child Account -->
    <BrandbotTableColumn>
      <template #header>
        <span>Child Account</span>
      </template>
      <template #default="{ row }">
        <span @click="handleNameClick(row)" class="child-account-column">{{
          row.name
        }}</span>
      </template>
    </BrandbotTableColumn>

    <!-- Number of Contacts -->
    <BrandbotTableColumn>
      <template #header>
        <span>Number of Contacts</span>
      </template>
      <template #default="{ row }">
        {{ row.contact_stats.contacts_count }}
      </template>
    </BrandbotTableColumn>

    <!-- Last Sync-->
    <BrandbotTableColumn>
      <template #header>
        <span>Last Sync</span>
      </template>
      <template #default="{ row }">
        {{
          $filters
            .humanDateTimeTz(row.contact_list?.updated_at)
            .replace(' at ', ', ')
        }}
      </template>
    </BrandbotTableColumn>

    <!-- Subscribed to Email -->
    <BrandbotTableColumn>
      <template #header>
        <span>Subscribed to Email</span>
      </template>
      <template #default="{ row }">
        {{ row.contact_stats.email_subscribed_count }}
      </template>
    </BrandbotTableColumn>

    <!-- Subscribed to SMS -->
    <BrandbotTableColumn
      label="Subscribed to SMS"
      class-name="sms-subscription-column"
    >
      <template #header>
        <span>Subscribed to SMS</span>
      </template>
      <template #default="{ row }">
        {{ row.contact_stats.sms_optin_count }}
      </template>
    </BrandbotTableColumn>
  </BrandbotTable>
</template>

<script setup>
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';

defineProps(['tableData', 'isLoading']);
const emit = defineEmits(['switchAccount']);

const handleNameClick = (row) => {
  if (!row?.contact_list?.uuid) return;
  emit('switchAccount', {
    accountId: row.id,
    segmentUuid: row.contact_list?.uuid,
  });
};
</script>

<style scoped lang="scss">
::v-deep .bb-table-apollo .row-select .cell {
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: visible;
  height: 1.5rem;
}

.child-account-column {
  display: flex;
  justify-content: left;
  color: var(--xpl-color-gray-1100);
  cursor: pointer;

  &:hover {
    color: var(--xpl-color-purple-800);
    text-decoration: underline;
  }
}
</style>
