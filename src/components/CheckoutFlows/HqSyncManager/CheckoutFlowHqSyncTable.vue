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
    <BrandbotTableColumn prop="account_name" sortable class-name="name-column">
      <template #header>
        <span> Name </span>
      </template>
      <template #default="{ row }">
        <span
          v-if="row.checkoutflow_uuid"
          class="clickable-name"
          @click="navigateToChildCheckoutFlow(row)"
          :title="`View ${row.account_name}'s Landing Page`"
        >
          {{ row.account_name }}
        </span>
        <span v-else>{{ row.account_name }}</span>
      </template>
    </BrandbotTableColumn>

    <!-- Sync -->
    <BrandbotTableColumn
      label="Sync"
      align="center"
      width="76px"
      class-name="sync-status"
    >
      <template #default="{ row }">
        <BBLoader
          v-if="syncLoadingAccounts[row.account_id]"
          data-testid="sync-loader"
          height="0.5rem"
          width="3rem"
        />
        <XplToggle
          data-testid="sync-toggle"
          v-else
          :model-value="Boolean(row.checkoutflow_uuid)"
          @change="toggleSync(row)"
          :disabled="row.checkoutflow_uuid"
        />
      </template>
    </BrandbotTableColumn>

    <!-- Sync Date -->
    <BrandbotTableColumn label="Sync Date">
      <template #default="{ row }">
        <span v-if="row.checkoutflow_uuid" :title="new Date(row.created_at)">
          {{ formatTimestampString(row.updated_at) }}
        </span>
        <span v-else>-</span>
      </template>
    </BrandbotTableColumn>

    <!-- Access Control -->
    <BrandbotTableColumn label="Access" class-name="access-column">
      <template #default="{ row }">
        <span
          v-if="accessLoadingAccounts[row.account_id]"
          class="access-loader"
        >
          <BBLoader height="0.5rem" width="3rem" />
        </span>
        <ApolloSelect
          data-testid="access-select"
          :model-value="row.checkoutflow_uuid ? row.access : null"
          :choices="
            Object.entries(ACCESS_TYPE).map(([value, label]) => ({
              value,
              label,
            }))
          "
          placeholder="No Access"
          :disabled="
            !row.checkoutflow_uuid ||
            accessLoadingAccounts[row.account_id] ||
            !row.checkoutflow_id
          "
          @change="(access) => toggleAccess(row, access)"
          style="min-width: 140px; display: block"
        />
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
          data-testid="publish-loader"
          height="0.5rem"
          width="3rem"
        />

        <ApolloTooltip
          v-else
          position="bottom-middle"
          :text="getPublishTooltipText(row)"
          data-testid="publish-toggle-popup"
        >
          <XplToggle
            data-testid="publish-toggle"
            :model-value="row.status"
            @change="togglePublish(row)"
            :disabled="isPublishDisabled(row)"
          />
        </ApolloTooltip>
      </template>
    </BrandbotTableColumn>

    <!-- Product -->
    <BrandbotTableColumn
      data-test-total-sales
      label="Product"
      class-name="product-column"
    >
      <template #default="{ row }">
        <span>{{ row.settings?.product?.name || '-' }}</span>
      </template>
    </BrandbotTableColumn>

    <!-- Checkout Page URL -->
    <BrandbotTableColumn
      label="Landing Page URL"
      class-name="checkout-page-url-column"
    >
      <template #default="{ row }">
        <XplCopyToClipboard
          v-if="row.settings"
          :value="preparePageLink(row.settings)"
          :linkText="row.settings.vanity"
          as-link
        />
        <span v-else>-</span>
      </template>
    </BrandbotTableColumn>

    <!-- Total Sales -->
    <BrandbotTableColumn data-test-total-sales label="Total Sales">
      <template #default="{ row }">
        <span>{{ row.checkoutflow_uuid ? `$${row.amount || 0}` : '-' }}</span>
      </template>
    </BrandbotTableColumn>
  </BrandbotTable>
</template>
<script setup>
import { computed, getCurrentInstance, ref } from 'vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';
import XplCheckbox from '@/components/lib/XplCheckbox.vue';
import XplToggle from '@/components/lib/XplToggle.vue';
import XplCopyToClipboard from '@/components/lib/XplCopyToClipboard.vue';
import { CheckoutFlowsAPI, switchMembership } from '@/api';
import store from '@/store';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';

const props = defineProps([
  'tableData',
  'checkoutFlowId',
  'rowSelectModel',
  'refreshCallback',
]);
const emit = defineEmits(['rowSelect', 'toggleSync']);
const { proxy: app } = getCurrentInstance();
// sync loading status of rows
const syncLoadingAccounts = ref({});
// access loading status of rows
const accessLoadingAccounts = ref({});
// publish loading status of rows
const publishLoadingAccounts = ref({});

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

const getPublishDisabledReason = (row) => {
  if (!row.checkoutflow_uuid) {
    return 'Unable to publish landing page. Please sync this account first.';
  }

  const settings = row.settings || {};
  const hasProduct = Boolean(settings.product?.id);

  if (!hasProduct) {
    return 'Unable to publish. Please select a valid membership or credit';
  }

  if (row.deleted_at) {
    return 'Unable to publish. This landing page has been archived.';
  }

  return '';
};

const isPublishDisabled = (row) => Boolean(getPublishDisabledReason(row));

const getPublishTooltipText = (row) => {
  const reason = getPublishDisabledReason(row);
  if (reason) {
    return reason;
  }
  return row.status
    ? 'Click to unpublish landing page'
    : 'Click to publish landing page';
};

/**
 * Sync/copy the checkout flow to the child account
 * @param {ChildAccount} row
 * @returns {Promise.<void>}
 */
const toggleSync = composeWithLoading(syncLoadingAccounts, (row) =>
  CheckoutFlowsAPI.HqSyncMgmt.syncChildAccounts(
    props.checkoutFlowId,
    [row.account_id],
    {
      sync: true,
    }
  )
);

/**
 * if the checkout-flow is already created, just toggle the sync status
 * This will only work if the checkout-flow is already sync-ed
 * @param {ChildAccount} row
 * @returns {Promise.<void>}
 */
const togglePublish = composeWithLoading(publishLoadingAccounts, (row) =>
  CheckoutFlowsAPI.HqSyncMgmt.syncChildAccounts(
    props.checkoutFlowId,
    [row.account_id],
    {
      published: !row.status,
    }
  )
);

/**
 * Toggle child account's access level to the Checkout Flow
 * This will only work if the checkout flow is already sync-ed
 * @param {ChildAccount} row
 * @param {string} access
 * @returns {Promise.<void>}
 */
const toggleAccess = composeWithLoading(accessLoadingAccounts, (row, access) =>
  CheckoutFlowsAPI.HqSyncMgmt.syncChildAccounts(
    props.checkoutFlowId,
    [row.account_id],
    {
      access,
    }
  )
);

const preparePageLink = (pageSettings) =>
  `https://${pageSettings.subdomain}.brandbot-checkout.com/${pageSettings.vanity}.html`;

const formatTimestampString = (timestampString) => {
  const localisedFormatter = new Intl.DateTimeFormat(navigator.language, {
    dateStyle: 'short',
    timeStyle: 'short',
    // hour12: true,
  });
  return localisedFormatter.format(new Date(timestampString)).toUpperCase();
};

const navigateToChildCheckoutFlow = async (row) => {
  if (!row.checkoutflow_uuid) {
    return;
  }

  const payload = {
    account_id: row.account_id,
    redirect_url: `/apps/landing-pages/${row.checkoutflow_uuid}`,
  };

  try {
    const response = await switchMembership(payload);
    await store.dispatch('refreshUser');
    app.$message({ type: 'success', message: response });

    window.location.href = await buildAccountScopedHrefAfterSwitch(
      response.redirect_url || '/apps/landing-pages',
      { accountId: row.account_id }
    );
  } catch (error) {
    app.$message({ type: 'error', message: error });
  }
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
  left: 100%;
  top: 50%;
  z-index: 1;
  transform: translate(-100%, -50%);
}

::v-deep table.bb-table-apollo td.checkout-page-url-column {
  max-width: 250px;
}

.clickable-name {
  cursor: pointer;
}

.clickable-name:hover {
  text-decoration: underline;
}
</style>
