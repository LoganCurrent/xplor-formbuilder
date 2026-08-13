<template>
  <div class="bb-container" v-if="campaign">
    <div class="campaign-archived" v-if="campaign.is_archived">
      This feature is currently disabled for Automations
    </div>
    <main class="bb-main campaign-not-archived" v-if="!campaign.is_archived">
      <div class="display-small">
        <XplSearch
          v-model="searchQuery"
          placeholder="Search"
          width="34.25rem"
        />
        <div class="buttons">
          <FilterSyncTable data-test-filter />
        </div>
      </div>
      <PollingProgress
        v-if="showSyncProgress"
        :status="syncPollingStatus"
        item-label="locations"
        operation-label="synced"
        :in-progress-message="syncProgressMessage"
        data-test-sync-progress
      />
      <CampaignSyncedBulk
        :loading="loading"
        :pollingLoading="pollingLoading"
        :totalAccounts="totalItems"
        :campaignId="campaignId"
        :hasContentItems="hasContentItems"
        :subaccounts-filter-type="type"
        :subaccounts-search-query="searchQuery"
        :subaccounts-sort-param="subaccountsSortParam"
        @filter-change="handleSyncAction"
        @unsynced-status-changed="hasUnsyncedAccounts = $event"
        @switch-account="handleSwitchAccount"
        :key="`campaigns-bulk-${selectionChangeCount}`"
        @sort-change="handleSortChange"
      />
      <div class="bottom-controls">
        <XplPagination
          v-if="totalItems > perPage"
          :perPage="perPage"
          :size="totalItems"
          v-model="currentPage"
          @input="handlePageChange"
        />
      </div>
    </main>

    <SyncCampaignPauseModal
      :visible="showPauseModal"
      :loading="syncing"
      @confirm="handlePauseConfirm"
      @cancel="handlePauseCancel"
    />

    <SyncItemsModal
      v-if="showSyncItemsModal"
      :campaignId="campaign.id"
      :type="filters.sync_filter"
      :actionType="modalActionType"
      data-test-sync-items-modal
    />
  </div>
</template>
<script>
import {
  campaignFranchiseeInProgress,
  campaignSubaccounts,
  getCampaign,
  getCampaignAutoItemsV2,
  getChildrenAccounts,
  pushToFranchisees,
  switchMembership,
  syncChangesCampaigns,
  syncChildCampaignV2,
  updateCampaign,
} from '@/api';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';
import CampaignSyncedBulk from '@/components/Campaigns/Campaign/CampaignSyncedBulk.vue';
import FilterSyncTable from '@/components/Campaigns/Campaign/FilterSyncTable.vue';
import SyncCampaignPauseModal from '@/components/Campaigns/Campaign/SyncCampaignPauseModal.vue';
import SyncItemsModal from '@/components/Campaigns/Campaign/SyncItemsModal.vue';
import PollingProgress from '@/components/lib/PollingProgress.vue';
import XplPagination from '@/components/lib/XplPagination.vue';
import XplSearch from '@/components/lib/XplSearch.vue';
import EventBus from '@/event-bus';
import moment from 'moment';
import statuses from './Helpers/CampaignStatus.enum';

export default {
  props: ['uuid', 'campaign_prop'],
  data() {
    return {
      perPage: 10,
      campaign: null,
      selected_franchisees: [],
      push_type: null,
      franchisees: [],
      loading: false,
      syncLoading: false,
      selectedSync: '',
      currentPage: 1,
      totalItems: 0,
      syncing: false,
      syncCompleted: false,
      isPaused: false,
      campaignId: null,
      filters: {
        sync_filter: null,
        access_filter: null,
        rule_status_filter: null,
        content_status_filter: null,
      },
      type: '',
      selectionChangeCount: 0,
      hasUnsyncedAccounts: false,
      statuses,
      searchQuery: '',
      showSyncItemsModal: false,
      selectedItems: [],
      selectedAllItems: false,
      hasContentItems: false,
      showPauseModal: false,
      pendingSyncAction: null,
      pollingInterval: null,
      pollingLoading: false,
      sortOrder: null,
      sortField: null,
      syncInProgressTotal: 0,
      syncInProgressRemaining: 0,
      syncWasInProgress: false,
      syncProgressMessage:
        'Syncing in the background. You can safely leave this page and it will continue.',
    };
  },
  computed: {
    /** Current page rows — single source of truth with `campaigns/setPageAccounts`. */
    synced_campaigns() {
      return this.$store.state.campaigns.pageAccounts;
    },
    subaccountsSortParam() {
      return this.sortField ? `${this.sortField}_${this.sortOrder}` : '';
    },
    /** Show the live sync progress banner only while a sync is actively running. */
    showSyncProgress() {
      return this.pollingLoading && this.syncInProgressTotal > 0;
    },
    /**
     * Adapts the count-based in-progress data to the array-based shape
     * PollingProgress expects. `completed_at` stays null while syncing so the
     * banner keeps showing its loader; the banner is hidden on completion.
     */
    syncPollingStatus() {
      const completed = Math.max(
        0,
        this.syncInProgressTotal - this.syncInProgressRemaining
      );
      return {
        success: new Array(completed).fill(0),
        failed: [],
        total: new Array(this.syncInProgressTotal).fill(0),
        completed_at: null,
      };
    },
    modalActionType() {
      const { content_status_filter, rule_status_filter } = this.filters;

      if (['rules_and_content', 'content'].includes(content_status_filter)) {
        return 'pause';
      }

      if (
        ['rules_and_content', 'rules', 'content'].includes(rule_status_filter)
      ) {
        return 'live';
      }

      return null;
    },
  },
  watch: {
    searchQuery() {
      this.$store.dispatch('campaigns/deselectAllAccounts');
      this.currentPage = 1;
      this.totalItems = 0;
      this.fetchSyncedCampaigns();
    },
    campaignId() {
      if (this.campaignId) {
        this.startPolling();
      }
    },
  },
  created() {
    this.$store.dispatch('campaigns/deselectAllAccounts');
    this.$store.dispatch('campaigns/setHideButtons', true);
    this.campaign = this.campaign_prop;
    this.fetchCampaign();
    this.fetchFranchisees();
    this.checkContentItems();
  },
  mounted() {
    EventBus.$on('filter_type.changed', (type) => {
      this.type = type;
      this.currentPage = 1;
      this.totalItems = 0;
      this.fetchSyncedCampaigns();
    });
    EventBus.$on('sync_items_modal.sync', (payload) => {
      this.selectedItems = payload.forSync;
      this.filters.sync_filter = payload.type;
      this.selectedAllItems = payload.selectedAll;
      this.showSyncItemsModal = false;
      this.startSync();
    });
    EventBus.$on('sync_items_modal.close', () => {
      this.showSyncItemsModal = false;

      this.filters = {
        sync_filter: null,
        access_filter: null,
        rule_status_filter: null,
        content_status_filter: null,
      };
    });
  },
  beforeUnmount() {
    EventBus.$off('sync_items_modal.sync');
    if (this.pollingInterval) {
      this.clearPollingInterval();
    }
  },
  methods: {
    async switchAccount(accountId, redirectCampaign) {
      sessionStorage.removeItem('campaignsState');
      const payload = {
        account_id: accountId,
        redirect_url: `/campaigns/${redirectCampaign}`,
      };

      this.switchLoading = true;
      try {
        const response = await switchMembership(payload);
        this.$store.dispatch('refreshUser').then(async () => {
          this.$message({ type: 'success', message: response });
          window.location.href = await buildAccountScopedHrefAfterSwitch(
            response.redirect_url || '/dashboard',
            { accountId }
          );
          this.switchLoading = false;
        });
      } catch (err) {
        this.switchLoading = false;
        this.$message({ type: 'error', message: err });
      }
    },
    handleSwitchAccount({ accountId, campaignUuid }) {
      this.switchAccount(accountId, campaignUuid);
    },
    handleActions(command) {
      if (command.uuid) {
        this.switchAccount(command.account_id, command.uuid);
      }

      if (command.start) {
        this.startCampaign(command.id);
      }

      if (command.pause) {
        this.pauseCampaign(command.id);
      }

      if (command.sync && command.campaign) {
        this.syncChanges('items', command.campaign.id);
      }

      if (command.rules && command.campaign) {
        this.syncChanges('rules', command.campaign.id);
      }

      return true;
    },
    handleSyncAction({ filterKey, value }) {
      this.filters[filterKey] = value;

      if (
        filterKey === 'content_status_filter' &&
        value === 'rules_and_content'
      ) {
        this.pendingSyncAction = { filterKey, value };
        this.showPauseModal = true;
        return;
      }

      // show sync modal
      if (
        (filterKey === 'sync_filter' &&
          (value === 'rules_and_content' || value === 'content_only')) ||
        filterKey === 'content_status_filter' ||
        (filterKey === 'rule_status_filter' && value !== 'rules')
      ) {
        // if content items exist, show sync modal
        if (this.hasContentItems) {
          this.showSyncItemsModal = true;
        } else {
          // if no content items exist, start sync
          this.startSync();
        }
      }

      //Automatically trigger sync when any dropdown value changes
      else if (value !== null) {
        this.startSync();
      }
    },
    async startSync() {
      this.syncing = true;
      this.syncCompleted = false;
      this.isPaused = false;

      const selectedFranchisees = Object.entries(
        this.$store.getters['campaigns/selectedAccounts']
      )
        .filter(([, isSelected]) => isSelected)
        .map(([id]) => Number(id));

      if (selectedFranchisees.length === 0) {
        this.$message({
          type: 'warning',
          message: 'Please select at least one account to sync',
        });
        this.syncing = false;
        return;
      }

      this.loading = true;

      this.checkForUnsyncedAccounts();

      const payload = {
        sync_option: this.filters.sync_filter || null,
        push_type: this.hasUnsyncedAccounts ? 'sync_lock' : null, // Use the computed property
        live: this.filters.rule_status_filter || null,
        pause: this.filters.content_status_filter || null,
        franchisee_ids: selectedFranchisees,
      };

      // Only override push_type if explicitly set in filters
      if (this.filters.access_filter) {
        payload.push_type = this.filters.access_filter;
      }

      if (
        !this.hasContentItems ||
        this.selectedAllItems ||
        this.filters.content_status_filter === 'rules_and_content'
      ) {
        payload.item_ids = null;
      } else {
        payload.item_ids = this.selectedItems;
      }

      try {
        await syncChildCampaignV2(this.campaign.id, payload);

        // Set progress to 100% immediately to indicate completion
        this.syncCompleted = true;
        this.searchQuery = '';

        // Fetch fresh data after sync
        await this.fetchCampaign(true); // Pass true to skip loading state
        await this.fetchSyncedCampaigns(true); // Pass true to skip loading state

        // Hide sync UI after a delay
        this.syncing = false;
        this.loading = false; // Add this line to reset loading state
        // Clear the filters after sync
        Object.keys(this.filters).forEach((key) => {
          this.filters[key] = null;
        });

        // Seed the progress banner with the number of selected locations so the
        // user gets immediate feedback; polling refines the remaining count.
        // `syncWasInProgress` is intentionally NOT set here: completion is only
        // declared once the queue is actually observed with work in progress,
        // so a stale or pre-queue poll returning 0 cannot fire a false success.
        this.syncInProgressTotal = selectedFranchisees.length;
        this.syncInProgressRemaining = selectedFranchisees.length;
        this.startPolling();
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.syncCompleted = true;
        this.loading = false;
        this.syncing = false;
      }
    },
    pauseSync() {
      this.isPaused = true;
    },
    resumeSync() {
      this.isPaused = false;
    },
    syncChanges(option, campaignId = null) {
      this.selectedSync = option;
      this.syncLoading = true;
      const syncTypeUnlock = this.synced_campaigns.filter(
        (c) => c.push_type === 'sync_unlock'
      );

      if (syncTypeUnlock.length) {
        this.$confirm(
          'Some of your campaign are Synced but Editable by your Franchisees. Any changes made by them will be overwritten if you choose to apply your changes. Proceed?'
        )
          .then(() => {
            this.postSyncChanges(option, campaignId);
          })
          .catch(() => {
            this.syncLoading = false;
          });
      } else {
        this.postSyncChanges(option, campaignId);
      }
    },
    async postSyncChanges(option, campaignId = null) {
      const payload = {
        sync_option: option,
        franchise_campaign_id: this.campaign.id,
      };

      if (campaignId) {
        payload.franchisee_campaign_ids = [campaignId];
      } else {
        payload.franchisee_campaign_ids = this.synced_campaigns.map(
          (c) => c.id
        );
      }
      try {
        const response = await syncChangesCampaigns(payload);
        await this.fetchSyncedCampaigns(true); // Pass true to skip loading state
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.syncLoading = false;
        this.selectedSync = '';
      }
    },
    async fetchFranchisees() {
      try {
        const response = await getChildrenAccounts();
        this.franchisees = response.children;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchCampaign(skipLoading = false) {
      try {
        const response = await getCampaign(this.uuid);
        this.campaignId = response.campaign.id;
        this.campaign = response.campaign;
        if (!this.campaign.is_archived) {
          this.fetchSyncedCampaigns(skipLoading); // Pass the skipLoading parameter
          this.checkContentItems();
        }
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async pushCampaign() {
      const payload = {
        campaign_id: this.campaign.id,
        franchisees: this.selected_franchisees,
        push_type: this.push_type,
      };

      this.loading = true;
      try {
        const response = await pushToFranchisees(payload);
        this.$message({ type: 'success', message: response });
        this.fetchSyncedCampaigns(true); // Pass true to skip loading state
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.loading = false;
    },
    async fetchSyncedCampaigns(
      skipLoading = false,
      options = { fetchAll: false }
    ) {
      const payload = {
        search: this.searchQuery,
        franchise_campaign_id: this.campaign.id,
        page: options.fetchAll ? 1 : this.currentPage,
        limit: options.fetchAll
          ? this.totalItems || this.perPage
          : this.perPage,
        type: this.type,
        sort: this.subaccountsSortParam,
      };

      if (!skipLoading) {
        this.loading = true;
      }

      try {
        const response = await campaignSubaccounts(payload);
        const campaigns = response.campaigns;
        this.totalItems = response.metadata.total;
        for (let i = 0; i < campaigns.length; i++) {
          const campaign = response.campaigns[i];

          const totalContentCount = campaign.content_total_count ?? 0;

          if (totalContentCount > 0) {
            const counts = {
              [this.statuses.LIVE]: campaign.content_live_count ?? 0,
              [this.statuses.PAUSED]: campaign.content_paused_count ?? 0,
              [this.statuses.DRAFT]: campaign.content_draft_count ?? 0,
            };

            let contentStatusType;
            if (counts[this.statuses.LIVE] > 0) {
              contentStatusType = this.statuses.LIVE;
            } else if (counts[this.statuses.PAUSED] > 0) {
              contentStatusType = this.statuses.PAUSED;
            } else {
              contentStatusType = this.statuses.DRAFT;
            }

            campaign.content_status = `${counts[contentStatusType]}/${totalContentCount} ${contentStatusType}`;
            campaign.content_style = contentStatusType;
          } else {
            campaign.content_status = this.statuses.DRAFT;
            campaign.content_style = this.statuses.DRAFT;
          }

          // Determine campaign state
          if (campaign.turned_on_at || campaign.paused_at) {
            campaign.campaign_status = campaign.turned_on_at
              ? this.statuses.LIVE
              : this.statuses.PAUSED;
          } else {
            campaign.campaign_status = this.statuses.DRAFT;
          }

          // Add formatted sync date if available
          if (campaign.campaign_updated_at) {
            campaign.formatted_sync_date = this.formatDate(
              campaign.campaign_updated_at
            );
          }
        }

        let pageAccountsPayload = campaigns;
        if (options.fetchAll) {
          this.$store.dispatch('campaigns/setAccounts', campaigns);
          pageAccountsPayload = campaigns.slice(0, 10);
        }
        this.$store.dispatch('campaigns/setPageAccounts', pageAccountsPayload);

        // Check for unsynced accounts after updating page accounts
        this.checkForUnsyncedAccounts();
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }

      if (!skipLoading) {
        this.loading = false;
      }
    },
    formatDate(date) {
      return moment(date).format('MMM Do YYYY');
    },
    async startCampaign(id) {
      const payload = {
        turn_on: true,
      };
      this.loading = true;
      try {
        const response = await updateCampaign(id, payload);
        this.$message({ type: 'success', message: response.message });
        this.fetchCampaign();
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.loading = false;
      }
    },
    async pauseCampaign(id) {
      const payload = {
        pause: true,
      };
      this.loading = true;
      try {
        const response = await updateCampaign(id, payload);
        this.$message({ type: 'success', message: response.message });
        this.fetchCampaign();
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.loading = false;
      }
    },
    handlePageChange(page) {
      this.currentPage = page;
      this.fetchSyncedCampaigns();
    },
    async checkContentItems() {
      if (!this.campaign?.id) return;

      try {
        const response = await getCampaignAutoItemsV2(this.campaign.id);
        this.hasContentItems =
          response.content_items && response.content_items.length > 0;
      } catch (err) {
        console.error('Error checking content items:', err);
        this.hasContentItems = false;
      }
    },
    handlePauseConfirm() {
      this.showPauseModal = false;
      if (this.pendingSyncAction) {
        this.startSync();
        this.pendingSyncAction = null;
      }
    },
    handlePauseCancel() {
      this.showPauseModal = false;
      // Reset the filter value since user cancelled
      if (this.pendingSyncAction) {
        this.filters[this.pendingSyncAction.filterKey] = null;
        this.pendingSyncAction = null;
      }
    },
    checkForUnsyncedAccounts() {
      const selectedFranchisees = Object.entries(
        this.$store.getters['campaigns/selectedAccounts']
      )
        .filter(([, isSelected]) => isSelected)
        .map(([id]) => Number(id));

      // If no accounts are selected, return false
      if (selectedFranchisees.length === 0) {
        this.hasUnsyncedAccounts = false;
        return;
      }

      // Check if any selected account is unsynced
      this.hasUnsyncedAccounts = selectedFranchisees.some((accountId) => {
        const account = this.$store.state.campaigns.allLoadedAccounts.find(
          (acc) => acc.account_id === accountId
        );
        // If account is not found in loaded accounts, consider it as unsynced
        if (!account) return true;

        // First check if push_type is null
        if (account.push_type === null) return true;

        // If push_type is not null, check campaign_updated_at
        return !account.campaign_updated_at;
      });
    },
    async fetchInProgressQueue() {
      try {
        const res = await campaignFranchiseeInProgress(this.campaignId);

        const { count } = res;

        // Keep the progress banner in sync with the backend queue. `total`
        // grows if the queue turns out larger than the initial estimate so the
        // bar never reports more completed than actually finished.
        this.syncInProgressRemaining = count;
        if (count > this.syncInProgressTotal) {
          this.syncInProgressTotal = count;
        }
        if (count > 0) {
          this.syncWasInProgress = true;
        }

        if (!count) {
          this.clearPollingInterval({ removeLoader: this.totalItems === 0 });
          if (this.totalItems) {
            await this.fetchSyncedCampaigns(true, {
              fetchAll: true,
            });
            this.pollingLoading = false;
            this.currentPage = 1;
          }
          if (this.syncWasInProgress) {
            this.$message({
              type: 'success',
              message:
                'Automation sync completed across all selected locations.',
            });
          }
          this.resetSyncProgress();
        }
      } catch {
        this.clearPollingInterval();
        this.resetSyncProgress();
      }
    },
    resetSyncProgress() {
      this.syncInProgressTotal = 0;
      this.syncInProgressRemaining = 0;
      this.syncWasInProgress = false;
    },
    startPolling() {
      if (this.pollingInterval) {
        this.clearPollingInterval();
      }

      this.pollingLoading = true;
      this.fetchInProgressQueue();
      this.pollingInterval = setInterval(this.fetchInProgressQueue, 3000);
    },
    clearPollingInterval(options = { removeLoader: true }) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
      if (options.removeLoader) {
        this.pollingLoading = false;
      }
    },
    handleSortChange({ order, prop }) {
      this.sortOrder = order;

      if (order) {
        this.sortOrder = order === 'ascending' ? 'asc' : 'desc';
      }

      this.sortField = prop;
      this.fetchSyncedCampaigns();
    },
  },
  components: {
    CampaignSyncedBulk,
    XplPagination,
    FilterSyncTable,
    XplSearch,
    SyncItemsModal,
    SyncCampaignPauseModal,
    PollingProgress,
  },
};
</script>
<style lang="scss" scoped>
.bb-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.bb-main {
  padding-left: 4rem;
  padding-right: 4rem;
  padding-bottom: 4rem;
}

.display-small {
  margin-top: 2rem;
  margin-bottom: 1rem;
  display: flex;
  justify-content: space-between;

  font-size: 16px;
  font-weight: 500;
  line-height: 24px;
  color: #272431;
}

.header-1 {
  display: flex;
  flex-direction: column;
  .name {
    font-size: 20px;
    font-weight: 600;
    line-height: 28px;
    color: #272431;
    margin-bottom: 4px;
  }
  .description {
    font-size: 14px;
    font-weight: 400;
    line-height: 20px;
    color: #272431;
  }
}
.go-back.v-2 {
  color: #6a6d7d;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  margin-bottom: 4px;
}

::v-deep .header-row-style {
  font-weight: 400;
  font-size: 12px;
  color: #6a6d7d;
  background-color: #f3f4f6 !important;
  line-height: 16px !important;
  padding: 10px 6px 10px 38px;
  width: 100%;
}

::v-deep .data-cell-style {
  font-weight: 500;
  font-size: 14px;
  color: #272431;
  line-height: 20px;
  background-color: #ffffff !important;
  padding: 16px 16px 12px 38px;
  :hover {
    cursor: default !important;
  }
}
.card-style {
  border-radius: 6px;
}
::v-deep .bb-card__body {
  padding: 20px;
}

.hov:hover {
  color: var(--xpl-color-secondary-lm) !important;
}

.campaign-archived {
  text-align: center;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.campaign-not-archived {
  padding: 24px 62px 48px 62px;
  height: auto;
}

.bottom-controls {
  margin-top: 2rem;
}

.buttons {
  display: flex;
  column-gap: 10px;
}
</style>
