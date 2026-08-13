<template>
  <div>
    <div class="bb-container">
      <header class="bb-header" v-if="!$isGrowthHubActive">
        <div class="display-medium">Marketing Automations</div>
      </header>
      <div class="bb-container inner">
        <aside :class="['bb-aside', { 'bb-height': !loaded }]">
          <div
            :class="[
              'item',
              tab === '' && archived_campaigns === null && !currentFolder
                ? 'active'
                : '',
            ]"
            @click.stop="handleFetchAndDeleteQuery(fetchCampaigns)"
          >
            All Automations
          </div>
          <div
            :class="[
              'item folder ',
              currentFolder === folder.id ? 'active' : '',
            ]"
            v-for="folder in folders"
            :key="folder.id"
            @click.stop="
              handleFetchAndDeleteQuery(fetchCampaignsInGroup, folder.id)
            "
          >
            <div class="folder-name">{{ folder.name }}</div>
            <HqManagedFolderBadge :folder="folder" />
            <span class="count" v-if="folder.count">{{ folder.count }}</span>
          </div>
          <div>
            <auto-campaign-group-name-apollo
              ref="new_auto_campaign_group_modal"
              @createGroup="createGroup"
            ></auto-campaign-group-name-apollo>
            <a
              href="#"
              data-test="add-new-group-link"
              @click.prevent.stop="newGroup"
              >+ Add Automation Group</a
            >
          </div>
          <div
            data-test-archived-campaigns-button
            :class="['item', tab === 'archived' ? 'active' : '']"
            @click.stop="handleFetchAndDeleteQuery(fetchArchivedCampaigns)"
          >
            Archived
          </div>
        </aside>
        <main :class="['bb-main', { 'bb-height': !loaded }]">
          <div>
            <div
              class="bb-row heading"
              :class="{ 'folder-group-heading': currentFolder }"
            >
              <div
                class="bb-col folder-heading-info"
                :style="currentFolder ? null : { width: '50%' }"
              >
                <div class="folder-heading">
                  <HqManagedFolderBadge
                    v-if="
                      isFolderAssignmentSyncEnabled &&
                      !$store.getters.isHQ &&
                      currentFolderObject
                    "
                    :folder="currentFolderObject"
                    tooltip-position="bottom-right"
                  />
                  <div v-if="currentFolder" class="folder-heading-title-row">
                    <span class="display-medium folder-heading-name">{{
                      currentFolderName
                    }}</span>
                    <div v-if="$store.getters.isHQ" class="synced-folder-badge">
                      <xpl-badge
                        :key="currentFolder"
                        :variant.attr="'inactive'"
                        data-test="synced-folder-badge"
                      >
                        <span>
                          Synced to
                          {{ currentFolderRecord?.synced_child_count ?? 0 }}
                          {{
                            (currentFolderRecord?.synced_child_count ?? 0) > 1
                              ? 'Child Accounts'
                              : 'Child Account'
                          }}
                        </span>
                      </xpl-badge>
                    </div>
                  </div>
                  <span v-else class="display-medium folder-heading-name">{{
                    currentFolderName
                  }}</span>
                </div>
              </div>
              <div v-if="currentFolder" class="bb-col folder-heading-actions">
                <button
                  v-if="showGoBackToHqAutomationGroup"
                  type="button"
                  class="xpl-button xpl-button--secondary"
                  data-test="go-back-to-hq-group"
                  @click="handleGoBackToHqAutomationGroup"
                >
                  Go back to HQ Group
                </button>
                <div
                  v-if="!isCurrentFolderHqManaged"
                  class="dropdown folder-heading-action"
                >
                  <button
                    type="button"
                    class="xpl-button xpl-button--secondary"
                    data-test="group-options-button"
                    @click.stop="show_options = !show_options"
                  >
                    Options
                  </button>
                  <div :class="['dropdown-menu', show_options ? 'show' : '']">
                    <a
                      href="#"
                      class="dropdown-item"
                      data-test="rename-group-link"
                      @click.prevent.stop="renameGroup"
                      >Rename</a
                    >
                    <a
                      href="#"
                      v-if="showSyncToAllChildAccountsOption"
                      class="dropdown-item"
                      data-test="sync-to-all-child-accounts"
                      @click.prevent.stop="syncToAllChildAccounts"
                    >
                      Sync to all child accounts
                    </a>
                    <a
                      href="#"
                      class="dropdown-item text-danger"
                      data-test="archive-group-link"
                      @click.prevent.stop="archiveGroup"
                      >Archive</a
                    >
                  </div>
                </div>
                <ApolloTooltip
                  v-else
                  text="This automation group is managed by HQ"
                  position="bottom-right"
                  data-test="hq-managed-options-tooltip"
                  class="folder-heading-action"
                >
                  <ApolloButton
                    variant="secondary"
                    :disabled="true"
                    data-test="hq-managed-options-button"
                  >
                    Options
                  </ApolloButton>
                </ApolloTooltip>
                <button
                  v-if="!archived_campaigns"
                  type="button"
                  class="xpl-button xpl-button--primary folder-heading-action"
                  @click="openCreateModal"
                >
                  Create an Automation
                </button>
              </div>
              <div
                class="bb-col"
                style="text-align: right; width: 33.33%; margin-left: 16.67%"
                v-if="!currentFolder"
              >
                <button
                  v-if="!archived_campaigns"
                  type="button"
                  class="xpl-button xpl-button--primary"
                  @click="openCreateModal"
                >
                  Create an Automation
                </button>
              </div>
            </div>

            <div class="bb-row search">
              <XplSearch v-model="searchQuery" placeholder="Search" />
            </div>

            <span class="unacrhive bb-inline-block">
              <ApolloButton
                variant="secondary"
                size="sm"
                v-if="selectedCampaigns.length && archived_campaigns"
                @click.prevent="unarchiveCampaigns"
              >
                Unarchive Selected Automations
              </ApolloButton></span
            >

            <div class="bb-row">
              <div class="bb-col" style="width: 50%; margin-bottom: 1.25rem">
                <ApolloButton
                  variant="secondary"
                  size="sm"
                  v-if="!archived_campaigns"
                  @click="selectAll"
                >
                  {{
                    selectedCampaigns.length !== 0
                      ? 'Deselect All'
                      : 'Select All'
                  }}
                </ApolloButton>

                <DropdownButton
                  label="Move To"
                  :onClick="moveToGroupHandler"
                  :isVisible="!archived_campaigns"
                  :disabled="selectedCampaigns.length == 0"
                  :dropdownValues="folders"
                  :selectedValue="undefined"
                >
                  <template #empty>
                    Create a new group first to move automations.
                  </template>
                </DropdownButton>

                <span class="left-space">
                  <ApolloButton
                    variant="primary"
                    state="warning"
                    size="sm"
                    v-if="selectedCampaigns.length && currentFolder"
                    @click="removeFromGroup"
                  >
                    Remove
                  </ApolloButton></span
                >
              </div>

              <div class="bb-col" style="width: 50%" align="end">
                <DropdownButton
                  label="Sort"
                  :onClick="selectSort"
                  :isVisible="!archived_campaigns"
                  :dropdownValues="sorting_options"
                  :selectedValue="selected_sort"
                />
                <MultiSectionDropdown
                  data-testid="dropdownButton-filter"
                  label="Filter"
                  :isVisible="!archived_campaigns"
                  :onClick="handleFilterSelection"
                  :dropdownValues="filterOptions"
                  :selectedItems="selectedFilters"
                />
              </div>
            </div>

            <EmptyState
              v-if="
                !campaigns.length && !currentFolder && loaded && !searchQuery
              "
            />

            <SortableList
              v-model="campaigns"
              :disabled="!isReorderEnabled"
              @end="updatedOrder"
              data-test-draggable
              v-loading="!loaded"
            >
              <div
                class="v2__card"
                v-for="campaign in campaigns"
                :key="campaign.id"
                :data-uuid="campaign.uuid"
                :data-id="campaign.id"
              >
                <div style="padding: 20px 26px" class="card-body">
                  <div class="bb-row">
                    <div class="bb-col" style="width: 16px; width: 4.17%">
                      <ApolloCheckbox v-model="campaign.selected" />
                    </div>
                    <div class="bb-col campaign-row__drag-handle">
                      <ApolloIcon icon="grip-dots-vertical" />
                    </div>
                    <div
                      style="width: 55px; width: 4.17%"
                      class="status-col bb-col"
                    >
                      <img
                        class="status-img"
                        src="https://assets.brandbot.com/public/icons/scheduled-items/draft.svg"
                        v-if="
                          !campaign.turned_on_at &&
                          !campaign.paused_at &&
                          !campaign.is_archived
                        "
                      />
                      <img
                        class="status-img"
                        src="https://assets.brandbot.com/public/icons/scheduled-items/play.svg"
                        v-if="
                          campaign.turned_on_at &&
                          !campaign.paused_at &&
                          !campaign.is_archived
                        "
                      />
                      <img
                        class="status-img"
                        src="https://assets.brandbot.com/public/icons/scheduled-items/paused.svg"
                        v-if="
                          !campaign.turned_on_at &&
                          campaign.paused_at &&
                          !campaign.is_archived
                        "
                      />
                      <img
                        class="status-img"
                        src="https://assets.brandbot.com/public/icons/scheduled-items/archived.svg"
                        v-if="campaign.is_archived"
                      />
                      <div
                        class="state draft"
                        v-if="
                          !campaign.turned_on_at &&
                          !campaign.paused_at &&
                          !campaign.is_archived
                        "
                      >
                        Draft
                      </div>
                      <div
                        class="state active"
                        v-if="
                          campaign.turned_on_at &&
                          !campaign.paused_at &&
                          !campaign.is_archived
                        "
                      >
                        Active
                      </div>
                      <div
                        class="state paused"
                        v-if="
                          !campaign.turned_on_at &&
                          campaign.paused_at &&
                          !campaign.is_archived
                        "
                      >
                        Paused
                      </div>
                      <div class="state archived" v-if="campaign.is_archived">
                        Archived
                      </div>
                    </div>
                    <div class="bb-col" style="padding-left: 0; width: 66.67%">
                      <div class="name">
                        <router-link
                          :data-test-campaign-link="campaign.uuid"
                          :to="{
                            name: 'campaign overview',
                            params: { uuid: campaign.uuid },
                          }"
                        >
                          {{ campaign.name }}
                        </router-link>
                      </div>

                      <div
                        class="display-caption subdued"
                        v-if="
                          !campaign.turned_on_at &&
                          !campaign.paused_at &&
                          !campaign.is_archived
                        "
                      >
                        Created on
                        {{ $filters.humanDateTime(campaign.created_at) }}
                      </div>
                      <div
                        class="display-caption subdued"
                        v-if="
                          campaign.turned_on_at &&
                          !campaign.paused_at &&
                          !campaign.is_archived
                        "
                      >
                        Last set live on
                        {{ $filters.humanDateTime(campaign.turned_on_at) }}
                      </div>
                      <div
                        class="display-caption subdued"
                        v-if="
                          !campaign.turned_on_at &&
                          campaign.paused_at &&
                          !campaign.is_archived
                        "
                      >
                        Last paused on
                        {{ $filters.humanDateTime(campaign.paused_at) }}
                      </div>
                      <div
                        class="display-caption subdued"
                        v-if="campaign.is_archived"
                      >
                        Archived on
                        {{ $filters.humanDateTime(campaign.deleted_at) }}
                      </div>
                      <div
                        v-if="
                          campaign.description !== '' || campaign.description
                        "
                        v-html="campaign.description"
                        class="campaign-description"
                      ></div>
                      <div style="margin-top: 10px">
                        <div
                          :data-test-sync-lock-icon="campaign.id"
                          class="sync-lock-indicator"
                          v-if="campaign.sync_type === 'sync_lock'"
                        >
                          <div>HQ - View Only</div>
                        </div>
                        <div
                          :data-test-sync-unlock-icon="campaign.id"
                          class="sync-lock-indicator"
                          v-if="campaign.sync_type === 'sync_unlock'"
                        >
                          <div>HQ - Content Editing Allowed</div>
                        </div>
                        <div
                          :data-test-sync-standard-icon="campaign.id"
                          class="sync-lock-indicator"
                          v-if="campaign.sync_type === 'standard'"
                        >
                          <div>HQ - Full Edit Access</div>
                        </div>
                        <div
                          :data-test-sync-lock-icon="campaign.id"
                          class="sync-lock-indicator"
                          v-if="campaign.sync_type === 'rules_only'"
                        >
                          <div>HQ - Rules Editing Allowed</div>
                        </div>
                      </div>
                    </div>
                    <div class="bb-col" style="width: 25%"></div>
                    <div
                      style="
                        display: flex;
                        justify-content: flex-end;
                        padding-right: 13px;
                        height: 100%;
                      "
                    >
                      <div class="stats_info" style="margin-right: 30px">
                        <div class="in" v-if="campaign.current">
                          {{ $filters.prettyNumber(campaign.current) }}
                        </div>
                        <div class="in" v-else>&mdash;</div>
                        <div class="display-caption">Current</div>
                      </div>
                      <div class="stats_info" style="margin-right: 30px">
                        <div class="all" v-if="campaign.total">
                          {{ $filters.prettyNumber(campaign.total) }}
                        </div>
                        <div class="all" v-else>&mdash;</div>
                        <div class="display-caption">All Time</div>
                      </div>
                      <div class="stats_info">
                        <div
                          class="conversion"
                          v-if="campaign.goal && !campaign.no_goals"
                        >
                          {{
                            $filters.prettyPercentage(
                              campaign.goal / campaign.total
                            )
                          }}
                        </div>
                        <div class="conversion" v-else>&mdash;</div>
                        <div class="display-caption">Conversion</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </SortableList>
          </div>
          <xpl-pagination
            v-if="viewPagination"
            v-show="loaded"
            data-test-pagination
            :total-pages="lastPage"
            :current-page="currentPage"
            @pageChange="handlePageChange"
          ></xpl-pagination>
        </main>
      </div>
    </div>
    <CreateCampaignsModal v-if="show_create_modal" />
    <NameCampaignModal
      v-if="show_scratch_modal"
      :folder-id="createCampaignFolderId"
    />
    <CreateCampaignsTemplate
      v-if="show_template_modal"
      :folder-id="createCampaignFolderId"
    />
    <SyncCampaignFolderModal
      v-if="currentFolder && $store.getters.featureFlags.folderAssignmentSync"
      v-model="show_sync_folder_modal"
      :folder-id="currentFolder"
      @synced="handleFolderSyncComplete"
    />
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';
import _ from 'lodash';
import moment from 'moment';
import SortableList from '@/components/lib/SortableList.vue';
import AutoCampaignGroupNameApollo from './AutoCampaignGroupNameApollo.vue';
import HqManagedFolderBadge from './HqManagedFolderBadge.vue';
import SyncCampaignFolderModal from './SyncCampaignFolderModal.vue';
import CreateCampaignsModal from './CreateCampaignsModal.vue';
import CreateCampaignsTemplate from './CreateCampaignsTemplate.vue';
import DropdownButton from '@/components/lib/DropdownButton.vue';
import EmptyState from './EmptyState.vue';
import MultiSectionDropdown from './MultiSectionDropdown.vue';
import NameCampaignModal from './NameCampaignModal.vue';
import XplSearch from '@/components/lib/XplSearch.vue';
import { getErrorMessage } from '@/utils/message-parser';

const HQ_MANAGED_FOLDER_MESSAGE =
  'This automation group is managed by HQ and cannot be modified from this account';
const SYNCED_MOVE_TO_GROUP_NOTICE =
  'This automation is synced. Moving it into this group will also update the synced child accounts.';
const PARTIAL_SYNCED_MOVE_TO_GROUP_NOTICE =
  'Some of the selected automations are synced. Moving them into this group will also update the corresponding synced child accounts.';
const FOLDER_SYNC_POLL_INTERVAL_MS = 3000;
const FOLDER_SYNC_POLL_MAX_ATTEMPTS = 20;

export default {
  props: ['archived'],
  components: {
    CreateCampaignsModal,
    NameCampaignModal,
    CreateCampaignsTemplate,
    EmptyState,
    SortableList,
    DropdownButton,
    AutoCampaignGroupNameApollo,
    HqManagedFolderBadge,
    SyncCampaignFolderModal,
    MultiSectionDropdown,
    XplSearch,
  },
  data() {
    return {
      loadingPause: false,
      show_create_modal: false,
      show_scratch_modal: false,
      show_template_modal: false,
      campaigns: [],
      folders: [],
      searchQuery: '',
      loaded: false,
      currentFolder: null,
      show_options: false,
      show_sync_folder_modal: false,
      archived_campaigns: null,
      tab: '',
      sorting_options: [
        { value: 'newest', label: 'Newest' },
        { value: 'oldest', label: 'Oldest' },
      ],
      selectedFilters: {},
      selected_sort: null,
      perPage: 10,
      currentPage: 1,
      totalItems: 0,
      lastPage: 1,
      skipNextRefetch: false,
      folderSyncPollTimeout: null,
      folderSyncPollFolderId: null,
      folderSyncPollAttempts: 0,
      createCampaignFolderId: null,
    };
  },
  beforeRouteLeave(to, from, next) {
    const campaignsState = {
      tab: this.tab,
      currentFolder: this.currentFolder,
    };
    sessionStorage.setItem('campaignsState', JSON.stringify(campaignsState));
    next();
  },
  watch: {
    searchQuery() {
      // Suppressed when a caller (e.g. handleFetchAndDeleteQuery) is about
      // to issue its own fetch and just needs to reset state (XG-4844).
      if (this.skipNextRefetch) return;
      this.resetPagination();
      this.totalItems = 0;
      this.filterCampaigns();
    },
    currentPage() {
      if (this.skipNextRefetch) return;
      this.filterCampaigns();
    },
    currentFolder(newFolder, oldFolder) {
      if (newFolder !== oldFolder) {
        this.show_options = false;
        this.show_sync_folder_modal = false;
        if (
          this.folderSyncPollFolderId != null &&
          newFolder !== this.folderSyncPollFolderId
        ) {
          this.clearFolderSyncCountPolling();
        }
      }
    },
  },
  mounted() {
    // eslint-disable-next-line
    document.title = `Automation | ${this.$store.getters.brandName}`;
  },
  async created() {
    await this.fetchCampaignGroups();

    const savedState = sessionStorage.getItem('campaignsState');
    if (savedState) {
      try {
        const { tab, currentFolder } = JSON.parse(savedState);

        if (tab === 'archived') {
          this.tab = 'archived';
          this.currentFolder = null;
          this.fetchArchivedCampaigns();
        } else if (currentFolder) {
          this.tab = '';
          this.currentFolder = currentFolder;
          this.selected_sort = null;
          this.fetchCampaignsInGroup(currentFolder);
        } else {
          this.tab = '';
          this.currentFolder = null;

          this.fetchCampaigns();
        }

        sessionStorage.removeItem('campaignsState');
      } catch (error) {
        console.error(
          'Invalid JSON in sessionStorage for campaignsState:',
          error
        );
        this.tab = '';
        this.currentFolder = null;
        this.fetchCampaigns();
      }
    } else if (this.archived) {
      this.tab = 'archived';
      this.currentFolder = null;
      this.fetchArchivedCampaigns();
    } else {
      this.tab = '';
      this.currentFolder = null;
      this.fetchCampaigns();
    }

    EventBus.$on('auto_campaigns.create_modal.close', () => {
      this.show_create_modal = false;
      this.show_scratch_modal = false;
      this.createCampaignFolderId = null;
    });

    EventBus.$on('auto_campaigns.create_modal.choice', (mode) => {
      this.show_create_modal = false;

      if (mode === 'scratch') {
        this.show_scratch_modal = true;
      } else {
        this.show_template_modal = true;
      }
    });

    EventBus.$on('campaign_template.selection.close', () => {
      this.show_template_modal = false;
      this.createCampaignFolderId = null;
    });
  },
  beforeUnmount() {
    document.title = this.$store.getters.brandName;
    this.clearFolderSyncCountPolling();

    EventBus.$off('auto_campaigns.create_modal.close');
    EventBus.$off('auto_campaigns.create_modal.choice');
    EventBus.$off('campaign_template.selection.close');
  },
  computed: {
    viewPagination() {
      return this.totalItems > this.perPage && !this.currentFolder;
    },
    selectedCampaigns() {
      return this.campaigns.filter((c) => c.selected);
    },
    currentFolderRecord() {
      if (!this.currentFolder) {
        return null;
      }

      return this.folders.find((f) => f.id === this.currentFolder) ?? null;
    },
    currentFolderName() {
      if (this.currentFolder) {
        return this.currentFolderRecord
          ? this.currentFolderRecord.name
          : `Group ${this.currentFolder}`;
      }
      return this.archived_campaigns
        ? `Archived Automations`
        : `All Automations`;
    },
    currentFolderObject() {
      if (!this.currentFolder) {
        return null;
      }

      return this.folders.find((f) => f.id === this.currentFolder) || null;
    },
    isFolderAssignmentSyncEnabled() {
      return Boolean(this.$store.getters.featureFlags.folderAssignmentSync);
    },
    isCurrentFolderHqManaged() {
      if (!this.isFolderAssignmentSyncEnabled) {
        return false;
      }

      return this.isFolderHqManaged(this.currentFolderRecord);
    },
    showSyncToAllChildAccountsOption() {
      if (!this.$store.getters.isHQ) {
        return false;
      }

      if (this.$store.getters.featureFlags.folderAssignmentSync) {
        return !!this.currentFolder;
      }

      return true;
    },
    filterOptions() {
      let baseFilters = [
        {
          title: 'Status',
          items: [
            { value: 'active', label: 'Active' },
            { value: 'draft', label: 'Draft' },
            { value: 'paused', label: 'Paused' },
          ],
        },
      ];

      // Add source filter for child accounts
      if (this.$store.getters.contextAccount?.is_child) {
        baseFilters.push({
          title: 'Source',
          items: [
            { value: 'hq', label: 'HQ Automations' },
            { value: 'non_hq', label: 'Non-HQ Automations' },
          ],
        });
      }

      return baseFilters;
    },
    hqAccountId() {
      return this.$store.getters.contextAccount?.family?.account_id;
    },
    showGoBackToHqAutomationGroup() {
      return (
        (this.$store.state.user.is_hq_admin ||
          this.$store.getters.isBrandBotAdmin) &&
        this.hqAccountId &&
        this.currentFolderRecord?.hq_folder_id &&
        !this.$store.getters.isHQ &&
        this.currentFolder
      );
    },
    isReorderEnabled() {
      if (this.currentFolder) {
        return true;
      }

      if (this.tab === 'archived') {
        return false;
      }

      if (this.selected_sort) {
        return false;
      }

      if (this.searchQuery?.trim()) {
        return false;
      }

      if (Object.keys(this.selectedFilters).length) {
        return false;
      }

      return true;
    },
  },
  methods: {
    isFolderHqManaged(folder) {
      if (this.$store.getters.isHQ || !folder) {
        return false;
      }

      if (!this.isFolderAssignmentSyncEnabled) {
        return Boolean(folder.is_created_by_hq);
      }

      return Boolean(folder.is_created_by_hq || folder.hq_folder_id);
    },
    getFolderActionErrorMessage(err) {
      if (this.isFolderAssignmentSyncEnabled) {
        const errorPayload = err?.response?.data?.error;

        if (errorPayload?.code === 'HQ_FOLDER_MODIFICATION_BLOCKED') {
          return errorPayload.message || HQ_MANAGED_FOLDER_MESSAGE;
        }
      }

      return getErrorMessage(err);
    },
    pauseAllCampaigns() {
      const payload = {
        account_id: this.$store.getters.accountContextId,
      };
      this.$confirm(
        'Are you sure you want to pause all of your automations? You are always able to set each automation live if you need to at any time.'
      ).then(() => {
        this.loadingPause = true;
        api
          .campaignPauseAll(payload)
          .then((response) => {
            this.$message({ type: 'success', message: response });
            this.loadingPause = false;
          })
          .catch((err) => {
            this.loadingPause = false;
            this.$message({ type: 'error', message: err });
          });
      });
    },
    archiveGroup() {
      this.$confirm('This will archive this group. Continue?', 'Warning', {
        confirmButtonText: 'Archive',
        cancelButtonText: 'Cancel',
        type: 'warning',
      }).then(() => {
        const loading = this.$loading({
          lock: true,
          text: 'Loading',
          spinner: 'xpl-skeleton',
        });

        api
          .deleteCampaignGroup(this.currentFolder)
          .then((response) => {
            this.$message({
              type: 'success',
              message: response.message,
            });
            this.fetchCampaignGroups();
            this.fetchCampaigns();
            this.show_options = false;
            this.currentFolder = null;
            loading.close();
          })
          .catch((err) => {
            this.$message({
              type: 'error',
              message: this.getFolderActionErrorMessage(err),
            });
            loading.close();
          });
      });
    },
    renameGroup() {
      this.show_options = false;
      this.$prompt('Auto-Campaign Group Name', 'Rename', {
        confirmButtonText: 'Rename',
        cancelButtonText: 'Cancel',
        inputPattern: /^.{2,}$/,
        inputErrorMessage: 'Group name is too short.',
        inputValue: this.currentFolderName,
      }).then(({ value }) => {
        this.updateCampaignFolder({
          name: value,
          ...this.campaignFolderAssignmentSyncPayload(),
        });
      });
    },
    updateCampaignFolder(payload) {
      api
        .updateCampaignFolder(this.currentFolder, payload)
        .then((response) => {
          this.$message({
            type: 'success',
            message: response.message,
          });
          this.fetchCampaignGroups();
        })
        .catch((err) => {
          this.$message({
            type: 'error',
            message: this.getFolderActionErrorMessage(err),
          });
        });
    },
    campaignFolderAssignmentSyncPayload() {
      if (!this.$store.getters.featureFlags.folderAssignmentSync) {
        return {};
      }

      return { sync_to_children: true };
    },
    isCampaignSyncedToChildren(campaign) {
      return Number(campaign?.count_synced_child_accounts) > 0;
    },
    isFolderSyncedToChildren(folderId) {
      const folder = this.folders.find(
        (folderItem) => folderItem.id === folderId
      );

      return Number(folder?.synced_child_count) > 0;
    },
    shouldShowSyncedMoveNotice(folderId) {
      if (!this.$store.getters.isHQ || !this.isFolderAssignmentSyncEnabled) {
        return false;
      }

      if (!this.isFolderSyncedToChildren(folderId)) {
        return false;
      }

      return this.selectedCampaigns.some((campaign) =>
        this.isCampaignSyncedToChildren(campaign)
      );
    },
    getSyncedMoveNotice(folderId) {
      if (!this.shouldShowSyncedMoveNotice(folderId)) {
        return null;
      }

      const hasSyncedSelection = this.selectedCampaigns.some((campaign) =>
        this.isCampaignSyncedToChildren(campaign)
      );
      const hasUnsyncedSelection = this.selectedCampaigns.some(
        (campaign) => !this.isCampaignSyncedToChildren(campaign)
      );

      if (hasSyncedSelection && hasUnsyncedSelection) {
        return PARTIAL_SYNCED_MOVE_TO_GROUP_NOTICE;
      }

      return SYNCED_MOVE_TO_GROUP_NOTICE;
    },
    moveToGroup(folderId) {
      const syncedMoveNotice = this.getSyncedMoveNotice(folderId);
      if (syncedMoveNotice) {
        this.$message({
          type: 'info',
          message: syncedMoveNotice,
        });
      }

      const payload = {
        campaign_ids: this.selectedCampaigns.map((s) => s.id),
        campaign_folder_id: folderId,
        ...this.campaignFolderAssignmentSyncPayload(),
      };
      const loading = this.$loading({
        lock: true,
        text: 'Loading',
        spinner: 'xpl-skeleton',
      });

      api
        .linkCampaignToGroup(payload)
        .then((response) => {
          this.$message({
            type: 'success',
            message: response.message,
          });

          loading.close();

          this.fetchCampaignGroups();
          if (this.currentFolder) {
            this.fetchCampaignsInGroup(this.currentFolder);
          } else {
            this.fetchCampaigns();
          }
        })
        .catch((err) => {
          this.$message({
            type: 'error',
            message: err,
          });

          loading.close();
        });
    },
    removeFromGroup() {
      this.$confirm(
        'This will remove the campaign from this group. Continue?',
        'Warning',
        {
          confirmButtonText: 'Remove',
          cancelButtonText: 'Cancel',
          type: 'warning',
        }
      ).then(() => {
        const payload = {
          campaign_folder_id: this.currentFolder,
          campaign_ids: this.selectedCampaigns.map((s) => s.id),
          ...this.campaignFolderAssignmentSyncPayload(),
        };
        const loading = this.$loading({
          lock: true,
          text: 'Loading',
          spinner: 'xpl-skeleton',
        });

        api
          .unlinkCampaignToGroup(payload)
          .then((response) => {
            this.$message({
              type: 'success',
              message: response.message,
            });

            loading.close();

            this.fetchCampaignGroups();
            this.fetchCampaignsInGroup(this.currentFolder);
          })
          .catch((err) => {
            this.$message({
              type: 'error',
              message: err,
            });

            loading.close();
          });
      });
    },
    updatedOrder(event) {
      const newOrder = {};
      const id = event.item.dataset.id;
      const newIndex = event.newIndex;

      if (this.currentFolder) {
        this.campaigns.forEach((campaign, i) => {
          if (String(campaign.id) === String(id)) {
            newOrder[campaign.id] = `${newIndex}`;
          } else {
            newOrder[campaign.id] = `${i}`;
          }
        });
        api
          .updateCampaignOrderInCampaignFolder({
            folderId: this.currentFolder,
            order: newOrder,
          })
          .then((response) => {
            this.$message({
              type: 'success',
              message: response.message,
            });
          })
          .catch((err) => {
            this.$message({
              type: 'error',
              message: err,
            });
          });
      } else {
        const pageOffset = (this.currentPage - 1) * this.perPage;
        this.campaigns.forEach((campaign, i) => {
          newOrder[campaign.uuid] = pageOffset + i;
        });
        api
          .updateCampaignOrder({
            page: this.currentPage,
            order: newOrder,
          })
          .then((response) => {
            this.$message({
              type: 'success',
              message: response.message,
            });
          })
          .catch((err) => {
            this.$message({
              type: 'error',
              message: err,
            });
          });
      }
    },
    openCreateModal() {
      this.createCampaignFolderId =
        this.isFolderAssignmentSyncEnabled && this.currentFolder
          ? this.currentFolder
          : null;
      this.show_create_modal = true;
    },
    newGroup() {
      this.$refs.new_auto_campaign_group_modal.openModal();
    },
    syncToAllChildAccounts() {
      this.show_options = false;

      if (this.$store.getters.featureFlags.folderAssignmentSync) {
        this.show_sync_folder_modal = true;
        return;
      }

      this.createGroup({
        name: this.currentFolderName,
        sync_all_child_accounts: true,
        exist_in_parent: true,
      });
    },
    handleFolderSyncComplete() {
      this.startFolderSyncCountPolling();
    },
    async handleGoBackToHqAutomationGroup() {
      const hqFolderId = this.currentFolderRecord?.hq_folder_id;
      if (!this.hqAccountId || !hqFolderId) {
        return;
      }

      const payload = {
        account_id: this.hqAccountId,
        redirect_url: '/campaigns',
      };

      try {
        const response = await api.switchMembership(payload);
        await this.$store.dispatch('refreshUser');
        this.$message({ type: 'success', message: response });

        sessionStorage.setItem(
          'campaignsState',
          JSON.stringify({ tab: '', currentFolder: hqFolderId })
        );

        window.location.href = await buildAccountScopedHrefAfterSwitch(
          response.redirect_url || '/dashboard',
          { accountId: this.hqAccountId }
        );
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    startFolderSyncCountPolling() {
      this.clearFolderSyncCountPolling();

      const folderId = this.currentFolder;
      if (!folderId) {
        return;
      }

      this.folderSyncPollFolderId = folderId;
      this.folderSyncPollAttempts = 0;
      this.scheduleFolderSyncCountPoll();
    },
    scheduleFolderSyncCountPoll() {
      this.folderSyncPollTimeout = setTimeout(() => {
        this.runFolderSyncCountPoll();
      }, FOLDER_SYNC_POLL_INTERVAL_MS);
    },
    async runFolderSyncCountPoll() {
      const folderId = this.folderSyncPollFolderId;
      if (folderId == null) {
        return;
      }

      this.folderSyncPollAttempts += 1;

      await this.fetchCampaignGroups({ silent: true });

      if (this.currentFolder === folderId) {
        await this.fetchCampaignsInGroup(folderId, { silent: true });
      }

      if (
        this.folderSyncPollFolderId !== folderId ||
        this.folderSyncPollAttempts >= FOLDER_SYNC_POLL_MAX_ATTEMPTS
      ) {
        this.clearFolderSyncCountPolling();
        return;
      }

      this.scheduleFolderSyncCountPoll();
    },
    clearFolderSyncCountPolling() {
      if (this.folderSyncPollTimeout) {
        clearTimeout(this.folderSyncPollTimeout);
        this.folderSyncPollTimeout = null;
      }

      this.folderSyncPollFolderId = null;
      this.folderSyncPollAttempts = 0;
    },
    createGroup(name) {
      api
        .createCampaignFolder(name)
        .then((response) => {
          this.$message({
            type: 'success',
            message: response.message,
          });
          this.fetchCampaignGroups();
        })
        .catch((err) => {
          this.$message({
            type: 'error',
            message: err,
          });
        });
    },

    handlePageChange({ detail: page }) {
      this.currentPage = page;
    },

    async fetchCampaignGroups({ silent = false } = {}) {
      try {
        const response = await api.getCampaignFolders();
        this.folders = response.folders;
      } catch (err) {
        if (!silent) {
          this.$message({ type: 'error', message: err });
        }
      }
    },
    async fetchCampaigns(payload = {}) {
      const trimmedSearchQuery = this.searchQuery?.trim();
      const requestPayload = {
        ...payload,
        page: this.currentPage,
        limit: this.perPage,
        ...(trimmedSearchQuery && { query: trimmedSearchQuery }),
      };
      if (this.selected_sort) {
        requestPayload.sort = this.selected_sort;
      }

      this.tab = '';
      this.currentFolder = null;
      this.loaded = false;
      this.archived_campaigns = null;

      try {
        const response = await api.getAllCampaigns(requestPayload);

        this.campaigns = response.campaigns;
        this.totalItems = response.pagination?.total;
        this.lastPage = response.pagination?.last_page;

        const nonArchivedCampaigns = this.campaigns;
        this.campaigns = nonArchivedCampaigns.filter(
          (c) => c.is_archived === 0
        );

        this.campaigns = this.campaigns.map((campaign) => ({
          ...campaign,
          selected: false,
        }));

        this.loaded = true;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    fetchCampaignsInGroup(folderId, { silent = false } = {}) {
      if (!silent) {
        this.tab = '';
        this.archived_campaigns = null;
        this.currentFolder = folderId;
        this.loaded = false;
      } else if (this.currentFolder !== folderId) {
        return Promise.resolve();
      }

      return api
        .getCampaignFolder(folderId)
        .then((response) => {
          let campaigns = response.campaigns;

          if (this.selectedFilters['Status']) {
            campaigns = campaigns.filter((campaign) => {
              switch (this.selectedFilters['Status']) {
                case 'active':
                  return (
                    campaign.turned_on_at &&
                    !campaign.paused_at &&
                    !campaign.is_archived
                  );
                case 'draft':
                  return (
                    !campaign.turned_on_at &&
                    !campaign.paused_at &&
                    !campaign.is_archived
                  );
                case 'paused':
                  return (
                    !campaign.turned_on_at &&
                    campaign.paused_at &&
                    !campaign.is_archived
                  );
                default:
                  return true;
              }
            });
          }

          if (this.selectedFilters['Source']) {
            campaigns = campaigns.filter((campaign) => {
              if (this.selectedFilters['Source'] === 'hq') {
                return campaign.sync_type;
              } else if (this.selectedFilters['Source'] === 'non_hq') {
                return !campaign.sync_type;
              }
              return true;
            });
          }

          if (this.selected_sort) {
            campaigns = campaigns.sort((a, b) => {
              const dateA = moment(a.created_at, 'YYYY-MM-DD HH:mm:ss');
              const dateB = moment(b.created_at, 'YYYY-MM-DD HH:mm:ss');
              return this.selected_sort === 'newest'
                ? dateB.valueOf() - dateA.valueOf()
                : dateA.valueOf() - dateB.valueOf();
            });
          }

          this.campaigns = campaigns;
          this.totalItems = response?.pagination?.total;
          this.loaded = true;
        })
        .catch((err) => {
          if (!silent) {
            this.$message({ type: 'error', message: err });
          }
        });
    },
    async fetchArchivedCampaigns(payload = {}) {
      const trimmedSearchQuery = this.searchQuery?.trim();
      const requestPayload = {
        ...payload,
        page: this.currentPage,
        limit: this.perPage,
        ...(trimmedSearchQuery && { query: trimmedSearchQuery }),
      };
      if (this.selected_sort) {
        requestPayload.sort = this.selected_sort;
      }

      this.tab = 'archived';
      this.currentFolder = null;
      this.loaded = false;
      this.archived_campaigns = true;

      try {
        const response = await api.getAllArchivedCampaigns(requestPayload);
        this.campaigns = (response.campaigns ?? []).map((campaign) => ({
          ...campaign,
          selected: false,
        }));
        this.totalItems = response.pagination?.total ?? 0;
        this.lastPage = response.pagination?.last_page ?? 1;
        this.loaded = true;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },

    handleFetchAndDeleteQuery(fetchMethod, ...params) {
      // Tab transitions clear searchQuery and reset to page 1, both of
      // which could trigger watchers that would refetch on their own.
      // Suppress the watchers for this batch so the explicit fetchMethod
      // call below is the only request issued (XG-4844).
      this.withSuppressedRefetch(() => {
        this.searchQuery = '';
        this.selectedFilters = {};
        this.selected_sort = null;
        if (this.currentPage !== 1) {
          this.currentPage = 1;
        }
      });
      fetchMethod(...params);
    },

    async unarchiveCampaigns() {
      const campaignIds = this.selectedCampaigns.map((campaign) => campaign.id);
      this.loaded = false;
      const payload = {
        campaign_id: campaignIds,
      };
      try {
        const response = await api.unarchiveCampaigns(payload);
        this.$message({ type: 'success', message: response.message });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      //  After unarchiving we fetch the new list of campaigns
      this.currentFolder = null;
      try {
        const response = await api.getAllCampaigns();
        this.campaigns = response.campaigns;
        const nonArchivedCampaigns = this.campaigns;
        this.campaigns = nonArchivedCampaigns.filter(
          (c) => c.is_archived === 0
        );
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.archived_campaigns = null;
      this.loaded = true;
    },
    async selectAll() {
      const campaignsToSelect = this.campaigns;
      const anySelected = campaignsToSelect.some((c) => c.selected === true);

      this.campaigns = this.campaigns.map((c) => ({
        ...c,
        selected: !anySelected,
      }));
    },
    resetPagination() {
      if (this.currentPage === 1) return;
      this.withSuppressedRefetch(() => {
        this.currentPage = 1;
      });
    },
    // Runs `mutate` while temporarily suppressing the searchQuery and
    // currentPage watcher refetches. $nextTick is called AFTER `mutate`
    // so it attaches to Vue's currentFlushPromise — meaning the clear
    // runs only after the 'pre' watcher callbacks (which observe the
    // mutated state) have fired. Callers that already issue their own
    // fetch right after the mutation use this to avoid a duplicate
    // request from the watcher path (XG-4844).
    withSuppressedRefetch(mutate) {
      this.skipNextRefetch = true;
      mutate();
      this.$nextTick(() => {
        this.skipNextRefetch = false;
      });
    },
    filterCampaigns() {
      const payload = _.omitBy(
        {
          sort: this.selected_sort,
          filter: this.selectedFilters['Source'],
          status: this.selectedFilters['Status'],
        },
        _.isEmpty
      );

      if (this.currentFolder) {
        this.fetchCampaignsInGroup(this.currentFolder);
      } else if (this.tab === 'archived') {
        // Stay on the archived view when search/sort/page state changes
        // instead of silently flipping back to the active list (XG-4844).
        this.fetchArchivedCampaigns();
      } else {
        this.fetchCampaigns(payload);
      }
    },
    selectSort(item) {
      this.selected_sort =
        item.value !== this.selected_sort ? item.value : null;

      this.resetPagination();
      this.filterCampaigns();
    },
    moveToGroupHandler(item) {
      this.moveToGroup(item.id);
    },
    handleFilterSelection(section, value) {
      this.resetPagination();
      if (this.selectedFilters[section] === value) {
        delete this.selectedFilters[section];
      } else {
        this.selectedFilters = {
          ...this.selectedFilters,
          [section]: value,
        };
      }
      this.filterCampaigns();
    },
  },
};
</script>
<style lang="scss" scoped>
.v2__card {
  margin-bottom: 0.75rem;
}

.bb-header {
  display: block;
  width: 100%;
  position: fixed;
  z-index: 10;
  border-bottom: 1px solid var(--xpl-color-gray-400);
  padding-left: 1.25rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
}

.bb-main {
  margin-top: 3.75rem;
  overflow: hidden;

  #app.growth-hub-active & {
    margin-top: 0;
  }
}
.bb-height {
  height: calc(100vh - 6.75rem);
}
.bb-aside {
  margin-top: 3.75rem;
  width: 17rem;
  min-height: 100vh;
  #app.growth-hub-active & {
    margin-top: 0;
  }

  padding-top: 2.5rem;
}

.bb-aside .item {
  display: flex;
  padding-left: 1rem;
  padding-right: 1rem;
  padding-top: 0.375rem;
  padding-bottom: 0.375rem;
  font-size: 0.875rem;
  color: #2e4457;
  transition: all 150ms ease-in-out;
  margin-bottom: 0.375rem;
}

.folder {
  padding-left: 2rem !important;
  align-items: center;
}

.bb-aside .item:hover,
.bb-aside .item.active {
  cursor: pointer;
  background-color: var(--xpl-color-secondary-bg-lm);
}

.bb-aside .item.active {
  font-weight: 700;
}

.bb-aside .item .count {
  margin-left: auto;
  color: #617080;
}

.bb-aside .heading {
  padding-left: 1rem;
  margin-top: 1.875rem;
  font-size: 1rem;
  font-weight: 700;
  color: #00152a;
  margin-bottom: 1.25rem;
}

.bb-aside a {
  display: block;
  margin-top: 1rem;
  padding-left: 1rem;
  padding-bottom: 1rem;
  font-size: 0.875rem;
  color: #6923f4;
}

.container .container-inner {
  height: calc(100vh - 4rem);
  display: block;
  width: 100%;
  margin-top: 4rem;
  padding-top: 1.875rem;
  padding-left: 1.75rem;
  padding-right: 1.75rem;
}

.bb-main .heading {
  margin-bottom: 1.875rem;
}

.bb-main .heading .display-medium {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bb-row.search {
  margin-bottom: 2.5rem;
}

.bb-col img {
  display: block;
  max-width: 1.25rem;
  width: 1.25rem;
  min-width: 1.25rem;
  height: 1.25rem;
}

.bb-col .name {
  line-height: 1.5;
  font-weight: 700;
  color: #00152a;
  margin-bottom: 4px;
  transition: all 150ms ease-in-out;
  transition: text-decoration 150ms ease-in-out;
}

.bb-col .name:hover {
  cursor: pointer;
  text-decoration: underline;
  color: #6923f4;
}

.campaign-row__drag-handle {
  width: 6px;
  width: 4.17%;

  :deep(xpl-icon) {
    cursor: move;
    color: #afbcca;
  }
}

.bb-col .in,
.bb-col .all,
.bb-col .conversion {
  font-weight: 700;
  font-size: 1rem;
  text-align: right;
}

.stats_info .display-caption {
  line-height: 1.67;
  text-align: right;
}

.stats_info .in {
  color: var(--xpl-color-secondary-lm);
  display: flex;
  justify-content: flex-end;
}

.stats_info .all {
  color: #8301f1;
  display: flex;
  justify-content: flex-end;
}

.stats_info .conversion {
  color: #6923f4;
  display: flex;
  justify-content: flex-end;
}

.state {
  font-size: 0.875rem;
  font-weight: bold;
  line-height: 1.43;
  margin-bottom: 0.5rem;
}

.state.active {
  color: #49e295;
}

.state.paused {
  color: #8b9bac;
}

.state.draft {
  color: #8301f1;
}

.move-to {
  margin-bottom: 1.25rem;
}

.alert-warning {
  background-color: #fdf6ec;
  color: #e6a23c;
  width: 100%;
  padding: 8px 24px;
  margin: 0;
  box-sizing: border-box;
  border-radius: 4px;
  overflow: hidden;
  opacity: 1;
  font-size: 12px;
  line-height: 1.5em;
  margin-bottom: 1rem;
}

.alert-warning .alert-title {
  margin-bottom: 5px;
  font-size: 13px;
  line-height: 18px;
  font-weight: 700;
}

.sync-lock-indicator {
  border-color: transparent;
  border-radius: 9999px;
  border-width: 1px;
  display: inline-flex;
  align-items: center;
  font-weight: 600;
  font-size: 12px;
  line-height: 16px;
  background: #e4e6eb;
  color: #272431;
  height: 20px;
  padding: 11px 12px;
}

.campaign-description {
  margin-top: 4px;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  letter-spacing: 0em;
  text-align: left;
}

.light {
  color: #8b9bac;
}

.status-img {
  margin-bottom: 7px;
  width: 16px;
}

.status-col {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  margin: 4px 24px 0 26px;
}

.name > a {
  color: inherit;
}

.state.archived {
  color: #6a6d7d;
}

.unacrhive {
  margin-bottom: 1.25rem;
}

.left-space {
  margin-left: 1rem;
}

.selected-item {
  font-weight: bold;
  background-color: #f0e9fe;
  color: #874ff6;
}
.folder-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.folder-heading-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.folder-group-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.folder-group-heading .bb-col {
  float: none;
  margin-left: 0;
}

.folder-heading-info {
  flex: 1;
  min-width: 0;
}

.folder-heading-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-shrink: 0;
  gap: 0.5rem;
}

.folder-heading-action {
  flex-shrink: 0;
}

.synced-folder-badge {
  flex-shrink: 0;
  display: inline-flex;
}

.synced-folder-badge :deep(.xpl-badge) {
  background-color: var(--xpl-background-badge-grey);
  border-color: var(--xpl-border-badge-grey);
  color: var(--xpl-text-badge-gray);
  border-style: solid;
  border-width: var(--xpl-border-small);
  border-radius: var(--xpl-border-radius-full);
  font-size: var(--xpl-font-size-title-5);
  font-weight: var(--xpl-font-weight-medium);
  line-height: var(--xpl-size-125);
  padding: var(--xpl-space-2) var(--xpl-space-12);
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}

.folder-heading :deep(.hq-badge) {
  margin-left: 0;
  margin-right: 10px;
}

.folder-heading-name {
  min-width: 0;
  max-width: 30vw;
}
.folder-name {
  width: 80%;
  display: flex;
  line-break: anywhere;
}
.hide-pagination {
  display: none;
}
.loader-container {
  height: 50vh;
  display: flex;
  justify-content: center;
  align-items: center;
}

.search-container {
  width: 100%;
}
</style>
