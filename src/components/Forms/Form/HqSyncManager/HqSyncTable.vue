<template>
  <BrandbotTable :data="tableData" row-key="account_id">
    <!-- row selecting checkboxes -->
    <BrandbotTableColumn prop="selected" width="48px" class-name="row-select">
      <template #header>
        <XplCheckbox
          :model-value="multipleRowsSelected"
          @change="(checked) => onSelect(tableData, checked)"
        />
      </template>
      <template #default="{ row }">
        <XplCheckbox
          :model-value="Boolean(rowSelectModel[row.account_id])"
          @change="(checked) => onSelect([row], checked)"
        />
      </template>
    </BrandbotTableColumn>

    <!-- Name -->
    <BrandbotTableColumn
      prop="account_name"
      sortable
      class-name="name-column"
      label="Name"
    >
      <template #default="{ row }">
        <span
          v-if="row.form_uuid"
          class="clickable-name"
          role="button"
          tabindex="0"
          @click="handleNameClick(row)"
          @keyup.enter="handleNameClick(row)"
        >
          {{ row.account_name }}
        </span>
        <span v-else>{{ row.account_name }}</span>
      </template>
    </BrandbotTableColumn>

    <!-- Sync status -->
    <BrandbotTableColumn
      label="Sync"
      align="center"
      width="76px"
      class-name="sync-status"
    >
      <template #default="{ row }">
        <BBLoader
          v-if="syncLoadingAccounts[row.account_id]"
          height="0.5rem"
          width="3rem"
        />
        <XplToggle
          v-else
          :model-value="Boolean(row.form_uuid)"
          @change="toggleSync(row)"
          :disabled="row.form_uuid"
        />
      </template>
    </BrandbotTableColumn>

    <!-- Sync Date -->
    <BrandbotTableColumn label="Sync Date">
      <template #default="{ row }">
        <span v-if="row.form_uuid" :title="new Date(row.created_at)">
          {{ formatTimestampString(row.updated_at) }}
        </span>
        <span v-else>-</span>
      </template>
    </BrandbotTableColumn>

    <!-- Access Control -->
    <BrandbotTableColumn label="Access" class-name="access-column">
      <template #default="{ row }">
        <div>
          <span
            v-if="accessLoadingAccounts[row.account_id]"
            class="access-loader"
          >
            <BBLoader height="0.5rem" width="3rem" />
          </span>
          <ApolloSelect
            :model-value="row.form_uuid ? row.access : null"
            :choices="
              Object.entries(ACCESS_TYPE).map(([value, label]) => ({
                value,
                label,
              }))
            "
            placeholder="No Access"
            :disabled="!row.form_uuid || accessLoadingAccounts[row.account_id]"
            @change="(access) => toggleAccess(row, access)"
            style="min-width: 190px; display: block"
          />
        </div>
      </template>
    </BrandbotTableColumn>

    <!-- Publish -->
    <BrandbotTableColumn
      label="Publish"
      align="center"
      width="76px"
      class-name="publish-status"
    >
      <template #default="{ row }">
        <BBLoader
          v-if="publishLoadingAccounts[row.account_id]"
          height="0.5rem"
          width="3rem"
        />
        <ApolloTooltip
          v-else-if="!row.form_uuid || row.deleted_at"
          position="bottom-middle"
          :text="getPublishTooltipText(row)"
          data-testid="publish-toggle-popup"
        >
          <XplToggle
            :model-value="row.status"
            @change="togglePublish(row)"
            :disabled="!row.form_uuid || row.deleted_at"
          />
        </ApolloTooltip>
        <XplToggle
          v-else
          :model-value="row.status"
          @change="togglePublish(row)"
        />
      </template>
    </BrandbotTableColumn>

    <!-- Form URL -->
    <BrandbotTableColumn :label="`${formType} URL`">
      <template #default="{ row }">
        <XplCopyToClipboard
          v-if="row.settings"
          :value="prepareFormLink(row.settings)"
          :linkText="row.settings.vanity"
          as-link
        />
        <span v-else>-</span>
      </template>
    </BrandbotTableColumn>
    <!-- Incentive -->
    <BrandbotTableColumn
      data-test-incentive-column
      label="Incentive"
      class-name="incentive-column"
    >
      <template #default="{ row }">
        <span>{{ getIncentives(row) }}</span>
      </template>
    </BrandbotTableColumn>
  </BrandbotTable>
</template>

<script setup>
import { computed, getCurrentInstance, ref } from 'vue';
import XplCheckbox from '@/components/lib/XplCheckbox.vue';
import XplToggle from '@/components/lib/XplToggle.vue';
import XplCopyToClipboard from '@/components/lib/XplCopyToClipboard.vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';
import * as api from '@/api';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import { emitHostedWaiverUnblockAfterSync } from '@/utils/hostedWaiverSyncStatus';

const props = defineProps([
  'tableData',
  'formId',
  'rowSelectModel',
  'refreshCallback',
  'isWaiver',
  'hasSyncedChildren',
]);
const emit = defineEmits(['rowSelect', 'toggleSync', 'switch-account']);
const { proxy: app } = getCurrentInstance();
// sync loading status of rows
const syncLoadingAccounts = ref({});
// access loading status of rows
const accessLoadingAccounts = ref({});
// publish loading status of rows
const publishLoadingAccounts = ref({});
const formType = props.isWaiver ? 'waiver' : 'form';

const ACCESS_TYPE = {
  // NO_ACCESS: 'No Access',
  STANDARD: 'Can Edit',
  READ_ONLY: 'Can View',
};

// show the selectAll checkbox value based on selected rows' on current page
const multipleRowsSelected = computed(() =>
  props.tableData.some(({ account_id }) => props.rowSelectModel[account_id])
);

const onSelect = (rows, checked) =>
  emit(
    'rowSelect',
    rows.map((row) => row.account_id),
    checked
  );

/**
 * Build reusable functions wrapping loading state, error handling and state refresh
 * @param { {} } loadingStateMapper: an object ref to hold loading state of the table items
 * @param { () => Promise<void> } callback: a callback against which, the loading state needs to be tied
 */
const composeWithLoading = (loadingStateMapper, callback) => {
  return async (row, ...args) => {
    loadingStateMapper.value[row.account_id] = true;
    loadingStateMapper.value = { ...loadingStateMapper.value };
    try {
      await callback(row, ...args);
      await props.refreshCallback(false);
    } catch (error) {
      app.$message({ type: 'error', message: error });
    } finally {
      loadingStateMapper.value[row.account_id] = false;
      loadingStateMapper.value = { ...loadingStateMapper.value };
    }
  };
};

/**
 * create/copy the form to the child account
 * @param {ChildAccount} row
 * @returns {Promise.<void>}
 */
const toggleSync = composeWithLoading(syncLoadingAccounts, async (row) => {
  await api.HqSyncMgmt.syncChildAccount(props.formId, row.account_id);
  if (!props.hasSyncedChildren) {
    emitHostedWaiverUnblockAfterSync();
  }
});

/**
 * if the form is already created, just toggle the sync status
 * This will only work if the form is already sync-ed
 * @param {ChildAccount} row
 * @returns {Promise.<void>}
 */
const togglePublish = composeWithLoading(publishLoadingAccounts, (row) =>
  api.HqSyncMgmt.updateChildAccount(props.formId, row.account_id, {
    status: !row.status,
  })
);

/**
 * Toggle child account's access level to the form
 * This will only work if the form is already sync-ed
 * @param {ChildAccount} row
 * @param {string} access
 * @returns {Promise.<void>}
 */
const toggleAccess = composeWithLoading(accessLoadingAccounts, (row, access) =>
  api.HqSyncMgmt.updateChildAccount(props.formId, row.account_id, {
    access,
  })
);

const prepareFormLink = (formSettings) =>
  `${process.env.VUE_APP_FORMS_BASE_URL}/${formSettings.subdomain}/${
    props.isWaiver ? 'waiver' : 'form'
  }s/${formSettings.vanity}.html`;

const getPublishTooltipText = (row) => {
  if (!row.form_uuid)
    return `You need to sync this ${props.isWaiver ? 'waiver' : 'form'} to the account first.`;
  if (row.deleted_at)
    return `This ${props.isWaiver ? 'waiver' : 'form'} is archived.`;
  return `Cannot publish this ${props.isWaiver ? 'waiver' : 'form'}.`;
};

const formatTimestampString = (timestampString) => {
  const localisedFormatter = new Intl.DateTimeFormat(navigator.language, {
    dateStyle: 'short',
    timeStyle: 'short',
    // hour12: true,
  });
  return localisedFormatter.format(new Date(timestampString)).toUpperCase();
};
const getIncentives = (row) => {
  if (row && row.integrations.length) {
    return row.integrations
      .filter((item) => item.webhook_id === 1)
      .map((item) =>
        item.attributes.credit_id ? item.attributes.credit_name : ''
      )[0];
  }
  return '';
};

const handleNameClick = (row) => {
  if (!row.form_uuid) return;
  emit('switch-account', {
    accountId: row.account_id,
    formUuid: row.form_uuid,
  });
};
</script>

<style scoped>
::v-deep .bb-table-apollo .row-select .cell,
::v-deep .bb-table-apollo .sync-status .cell,
::v-deep .bb-table-apollo .publish-status .cell {
  display: flex;
  justify-content: center;
  align-items: center;
  overflow: visible;
  height: 1.5rem;
}

::v-deep table.bb-table-apollo td.access-column {
  width: 14rem;
}

::v-deep table.bb-table-apollo td.access-column .cell {
  position: relative;
  display: flex;
  /* justify-content: center; */
}

::v-deep table.bb-table-apollo td.access-column .access-loader {
  position: absolute;
  right: 3rem;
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
