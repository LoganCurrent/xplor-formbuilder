<template>
  <div data-test-campaign-performance-v2>
    <div class="text-center" style="padding: 5rem" v-if="!campaign">
      <div class="lds-ellipsis">
        <div></div>
        <div></div>
        <div></div>
        <div></div>
      </div>
    </div>
    <div class="campaign" v-if="campaign" v-loading="globalLoading">
      <div class="nav-subheader">
        <div class="nav-inner">
          <div class="nav-inner-campaign-heading">
            <router-link
              data-test-back-link
              :to="{
                name: 'campaigns',
                params: { archived: campaign.is_archived },
              }"
              class="go-back"
              ><ApolloIcon icon="chevron-left" /> Back to
              {{
                this.campaign.is_archived
                  ? `Archived automations`
                  : 'Automations'
              }}
              list</router-link
            >
            <CampaignDescription :campaignProp="campaign"></CampaignDescription>
          </div>

          <div
            class="actions button-actions"
            style="position: relative"
            v-if="!hideOptionButtons"
          >
            <ApolloPopover
              position="top-left"
              :isOpen="pop_visible"
              @isOpenChange="pop_visible = $event.detail"
            >
              <template #trigger>
                <ApolloButton
                  data-test-start-button
                  variant="primary"
                  state="success"
                  v-if="
                    buttonVisibilityMap[
                      ButtonVisibilityOptions.START_CAMPAIGN_NO_LIVE_CHECK
                    ] &&
                    !hideButtons &&
                    !allLiveCheck &&
                    !campaignIsArchived
                  "
                  >{{ loading ? 'Starting...' : 'Start' }}
                </ApolloButton>
              </template>
              <template #default>
                <div>
                  <h3 class="campaign-pop-header">Heads up</h3>
                  <p class="xpl-text-body">
                    You have automated items that are not set live.
                  </p>
                  <p class="xpl-text-body">
                    These will not send until they are set live individually.
                  </p>
                  <p class="xpl-text-body">
                    Do you want to set the full automation live?
                  </p>
                </div>
                <div class="bb-button-row">
                  <ApolloButton
                    variant="secondary"
                    @click.stop="pop_visible = false"
                  >
                    Cancel
                  </ApolloButton>
                  <ApolloButton
                    variant="primary"
                    @click="(startCampaign(), (pop_visible = false))"
                  >
                    Start Automation
                  </ApolloButton>
                </div>
              </template>
            </ApolloPopover>
            <div style="margin-right: 6px">
              <button
                data-test-pause-button
                class="xpl-button xpl-button--secondary"
                v-if="
                  buttonVisibilityMap[
                    ButtonVisibilityOptions.PAUSE_ACTIVE_CAMPAIGN
                  ] && !hideButtons
                "
                @click="pauseCampaign"
              >
                Pause
              </button>

              <button
                data-test-start-button
                class="xpl-button xpl-button--success live"
                v-if="
                  buttonVisibilityMap[
                    ButtonVisibilityOptions.START_DRAFT_ALL_LIVE
                  ] &&
                  !hideButtons &&
                  allLiveCheck &&
                  !campaignIsArchived
                "
                @click="startCampaign"
                :disabled="!setUpComplete || loading"
              >
                {{ loading ? 'Starting...' : 'Start' }}
              </button>

              <button
                data-test-start-button
                class="xpl-button xpl-button--success live"
                v-if="
                  buttonVisibilityMap[ButtonVisibilityOptions.RESUME_LIVE] &&
                  !hideButtons &&
                  allLiveCheck &&
                  !campaignIsArchived
                "
                @click="startCampaign"
                :disabled="loading"
              >
                {{ loading ? 'Starting...' : 'Start' }}
              </button>
            </div>
            <button
              data-test-unarchive-button
              type="button"
              style="margin-right: 6px"
              class="xpl-button xpl-button--primary"
              v-if="campaignIsArchived"
              @click.stop="unarchiveCampaign"
            >
              Unarchive
            </button>
            <div>
              <ApolloTooltip
                v-if="campaignIsArchived"
                text="This feature is disabled for archived automations"
                position="bottom-middle"
              >
                <ApolloButton :disabled="true" variant="primary">
                  Options
                </ApolloButton>
              </ApolloTooltip>
              <ApolloButton
                v-if="!campaignIsArchived && !hideButtons"
                variant="secondary"
                @click.stop="show_options = true"
                data-test-options-button
              >
                Options
              </ApolloButton>
              <ApolloDropdown
                v-if="!campaignIsArchived && !hideButtons"
                :isOpen="show_options"
                :closeOnSelect="true"
                @isOpenChange="(isOpen) => (show_options = isOpen)"
              >
                <ApolloDropdownOption :onClick="() => campaignSettings()">
                  <span>Settings</span>
                </ApolloDropdownOption>

                <ApolloDropdownOption :onClick="() => copyCampaign()">
                  <span>Copy</span>
                </ApolloDropdownOption>

                <ApolloDropdownOption
                  v-if="!campaign.turned_on_at"
                  :onClick="() => deleteCampaign()"
                >
                  <span>Archive</span>
                </ApolloDropdownOption>

                <ApolloDropdownOption
                  v-if="showRefreshProductNamesOption"
                  :onClick="() => refreshEntryRuleProductNames()"
                  data-test-refresh-product-names-option
                >
                  <span>Refresh product names</span>
                </ApolloDropdownOption>
              </ApolloDropdown>
            </div>
          </div>
        </div>
      </div>
      <div style="display: flex">
        <div
          v-if="$store.getters.isHQ"
          :class="[
            active_tab === 'sync'
              ? 'left-side-bar height-fix'
              : 'left-side-bar',
          ]"
        >
          <div
            :class="[
              'side-bar-item',
              active_tab === 'overview' ? 'item-active' : '',
            ]"
            @click.prevent="toggleTab('overview')"
          >
            Automation Overview
          </div>
          <ApolloTooltip
            text="This feature is disabled for archived automations"
            position="bottom-middle"
            v-if="campaignIsArchived"
          >
            <div class="side-bar-item disabled">Sync Child Accounts</div>
          </ApolloTooltip>
          <div
            v-else
            :class="[
              'side-bar-item',
              active_tab === 'sync' ? 'item-active' : '',
            ]"
            @click.prevent="toggleTab('sync')"
          >
            Sync Child Accounts
          </div>
        </div>
        <router-view></router-view>
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import CampaignDescription from './CampaignDescription.vue';
import ApolloPopover from '@/components/lib/ApolloPopover.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloDropdownOption from '@/components/lib/ApolloDropdownOption.vue';
import { hasRefreshableEntryRuleProductNames } from '@/utils/campaignEntryRuleProducts';

// eslint-disable-next-line
import 'tinymce/plugins/autoresize';
import 'tinymce/plugins/link';
import 'tinymce/plugins/lists';
import 'tinymce/plugins/paste';
import 'tinymce/plugins/textcolor';
import 'tinymce/plugins/wordcount';
import 'tinymce/themes/modern';

export const ButtonVisibilityOptions = {
  START_CAMPAIGN_NO_LIVE_CHECK: 'startCampaignNoLiveCheck',
  START_DRAFT_ALL_LIVE: 'startDraftAllLive',
  RESUME_LIVE: 'resumeLive',
  PAUSE_ACTIVE_CAMPAIGN: 'pauseActiveCampaign',
};

export default {
  props: ['uuid'],
  components: {
    CampaignDescription,
    ApolloPopover,
    ApolloButton,
    ApolloTooltip,
    ApolloDropdown,
    ApolloDropdownOption,
  },
  data() {
    return {
      globalLoading: false,
      loading: false,
      show_options: false,
      campaign: null,
      campaign_items: [],
      pop_visible: false,
      show_campaign_name_save_btn: false,
      description: null,
      description_valid: true,
      description_count: 0,
      active_tab: 'overview',
      focus_description: false,
      ButtonVisibilityOptions,
    };
  },
  created() {
    this.fetchCampaign();
    if (this.$route.name === 'campaign synced') {
      this.active_tab = 'sync';
    } else if (this.$route.name === 'campaign overview') {
      this.active_tab = 'overview';
    }
  },
  mounted() {
    EventBus.$on('campaign.refresh', () => {
      this.fetchCampaign();
    });
    EventBus.$on('campaign_item_name.modal.close', () => {
      this.campaign_item_name = false;
      this.campaign_item_type = null;
    });
    EventBus.$on('campaign.goal.setup', async () => {
      this.edit_goals = true;
      this.loading_items = true;
      this.campaign_items = [];
      this.campaign = null;
      await window.sleep(500);
      this.fetchCampaign();
    });
    EventBus.$on('campaign.description.update', () => {
      this.fetchCampaign();
    });
    EventBus.$on('campaign.unarchived', () => {
      this.fetchCampaign();
    });
  },
  beforeUnmount() {
    EventBus.$off('campaign_item_name.modal.close');
    EventBus.$off('campaign.goal.setup');
    EventBus.$off('campaign.description.update');
    EventBus.$off('campaign.unarchived');
    EventBus.$off('campaign.refresh');
  },
  computed: {
    hideOptionButtons() {
      return this.$store.getters['campaigns/hideButtons'];
    },
    allActionsAreLive() {
      return this.campaign_items.map((item) => {
        if (item.turned_on_at === null && item.paused_at === null) {
          // draft mode
          return false;
        } else if (item.paused_at != null && item.turned_on_at === null) {
          // paused mode
          return false;
        }
        return true;
      });
    },
    allLiveCheck() {
      return Object.values(this.allActionsAreLive).every((v) => v === true);
    },
    hideButtons() {
      if (this.$store.state.user.is_hq_admin) {
        return false;
      }

      // this magical array contains some non-BB users who can sync campaigns
      if (
        this.$store.getters.isBrandBotAdmin ||
        this.$store.getters.isCampaignSuperUser
      ) {
        return false;
      }

      if (this.campaign.sync_type && this.campaign.sync_type === 'sync_lock') {
        return true;
      }

      if (
        this.campaign.sync_type &&
        this.campaign.sync_type === 'sync_unlock'
      ) {
        return false;
      }

      return false;
    },
    enrollmentRuleComplete() {
      return (
        this.campaign.enrollment_rule?.rule !== null &&
        this.campaign.enrollment_rule?.rule?.length
      );
    },
    goalComplete() {
      return (
        this.campaign.no_goals ||
        (this.campaign.goals.length && this.campaign.goals[0].rule !== null)
      );
    },
    setUpComplete() {
      return this.enrollmentRuleComplete && this.goalComplete;
    },
    campaignIsArchived() {
      if (this.campaign?.is_archived === 1) {
        return true;
      }
      return false;
    },

    buttonVisibilityMap() {
      const oldCondition =
        !this.$store.getters.featureFlags.newCampaignStartButtonLogic;

      const { status, turned_on_at, paused_at } = this.campaign ?? {};

      return {
        [ButtonVisibilityOptions.START_CAMPAIGN_NO_LIVE_CHECK]: oldCondition
          ? !turned_on_at
          : status === 'draft' || status === 'paused',
        [ButtonVisibilityOptions.START_DRAFT_ALL_LIVE]: oldCondition
          ? !turned_on_at && !paused_at
          : status === 'draft',
        [ButtonVisibilityOptions.RESUME_LIVE]: oldCondition
          ? !turned_on_at && paused_at
          : status === 'paused',
        [ButtonVisibilityOptions.PAUSE_ACTIVE_CAMPAIGN]: oldCondition
          ? turned_on_at && !paused_at
          : status === 'active',
      };
    },
    showRefreshProductNamesOption() {
      return (
        this.$store.getters.featureFlags.enableProductNamesRefresh &&
        this.$store.getters.currentUserActiveVendor === 'marianatek' &&
        hasRefreshableEntryRuleProductNames(
          this.campaign?.enrollment_rule?.rule
        )
      );
    },
  },
  methods: {
    async copyCampaign() {
      this.globalLoading = true;
      try {
        const response = await api.copyCampaign(this.campaign.id);
        this.$message({ type: 'success', message: response });
        this.$router.push('/campaigns');
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.globalLoading = false;
    },
    async refreshEntryRuleProductNames() {
      this.globalLoading = true;
      try {
        const response = await api.refreshEntryRuleProductNames(
          this.campaign.uuid
        );

        if (response.updated) {
          this.$message({ type: 'success', message: response.message });
          await this.fetchCampaign();
          EventBus.$emit('campaign.entry_rule.refresh');
        } else {
          this.$message({ type: 'info', message: response.message });
        }
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.globalLoading = false;
    },
    away() {
      this.show_options = false;
      this.show_add_task_dropdown = false;
    },
    async fetchCampaign() {
      try {
        const response = await api.getCampaign(this.uuid);
        this.campaign = response.campaign;
        this.description = null;
        this.description = response.campaign.description;
        this.fetchCampaignItems();
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchCampaignItems() {
      if (this.campaign) {
        try {
          const response = await api.getCampaignItems(this.campaign.id);
          this.campaign_items = response.campaign_items;
          this.loading_items = false;
        } catch (err) {
          this.$message({ type: 'error', message: err });
        }
      }
    },
    async deleteCampaign() {
      try {
        const response = await api.deleteCampaign(this.campaign.id);
        this.$router.push('/campaigns/');
        this.$message({ type: 'success', message: 'Campaign Archived' });
        return response;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async startCampaign() {
      const payload = {
        turn_on: true,
      };
      this.loading = true;
      try {
        const response = await api.updateCampaign(this.campaign.id, payload);
        this.loading = false;
        this.$message({ type: 'success', message: response.message });
        this.campaign = response.campaign;
        this.campaign.turned_on_at = response.campaign.turned_on_at;
        this.campaign.paused_at = response.campaign.paused_at;
        this.fetchCampaign();
        this.edit_exit = false;
        this.edit_goals = false;
        EventBus.$emit('campaign.start');
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.loading = false;
    },
    async pauseCampaign() {
      const payload = {
        pause: true,
      };
      try {
        const response = await api.updateCampaign(this.campaign.id, payload);
        this.$message({ type: 'success', message: response.message });
        this.campaign.turned_on_at = response.campaign.turned_on_at;
        this.campaign.paused_at = response.campaign.paused_at;
        this.campaign = response.campaign;
        this.fetchCampaign();
        this.edit_exit = false;
        this.edit_goals = false;
        EventBus.$emit('campaign.pause');
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    campaignSettings() {
      this.$router.push({
        name: 'campaign settings',
        params: { uuid: this.uuid, campaignId: this.campaign.id },
      });
    },
    toggleTab(tab) {
      if (tab === this.active_tab) {
        return;
      }
      this.active_tab = tab;
      if (tab === 'sync') {
        this.$router.push({
          name: 'campaign synced',
          params: { campaign_prop: this.campaign, uuid: this.campaign.uuid },
        });
      } else if (tab === 'overview') {
        console.log(this.campaign);
        this.$router.push({
          name: 'campaign overview',
          params: { campaign_prop: this.campaign, uuid: this.campaign.uuid },
        });
      }
    },
    onClickOutside() {
      this.focus_description = false;
    },
    async unarchiveCampaign() {
      const payload = {
        campaign_id: [this.campaign.id],
      };
      try {
        const response = await api.unarchiveCampaigns(payload);
        this.$message({ type: 'success', message: response.message });
        EventBus.$emit('campaign.unarchived');
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.fetchCampaign();
    },
  },
};
</script>
<style lang="scss">
.rule-bg .conditions-container {
  padding-top: 0.5rem !important;
  padding-bottom: 1rem !important;
}

.rule-bg .conditions-container .see-more {
  padding-left: 0 !important;
}

.rule-bg .see-more .see-more-inner,
.rule-bg .see-more .gradient {
  padding-left: 1.5rem !important;
}

.rule-bg .conditions-container.expanded .see-more-inner {
  padding-left: 1.5rem !important;
  padding-bottom: 1rem !important;
}

.rule-bg .conditions-container .see-more .see-more-inner {
  background-color: #f2fafe !important;
}

.rule-bg .see-more .gradient {
  background: linear-gradient(
    rgba(242, 250, 254, 0),
    rgba(242, 250, 254, 1)
  ) !important;
}

.rule-bg .time,
.rule-bg .behavior {
  color: rgb(0, 21, 42);
  font-size: 0.875rem !important;
}
</style>
<style lang="scss" scoped>
.nav-subheader {
  padding: 24px 32px 24px 32px;
  height: auto;
  max-width: 100%;
  border-bottom: none;
}
.nav-inner {
  max-width: 100%;
  width: 100%;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

/* Prevent the title column from growing with the contenteditable name (nowrap),
   which was resizing the description editor below at full width. */
.nav-inner-campaign-heading {
  flex: 1;
  min-width: 0;
}

.nav-inner .name {
  display: flex;
  align-items: center;
  margin-right: 1rem;
  max-width: 85%;
  width: 80%;
  min-width: 0;
}

.nav-inner .name > div:first-child {
  min-width: 0;
  flex: 1;
  overflow: hidden;
}

.nav-inner .name span[contenteditable] {
  outline: 0;
  border: none;
  display: block;
  width: 100%;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}

.nav-inner .pill {
  padding-right: 0.75rem;
  padding-left: 0.75rem;
  padding-top: 0.25rem;
  padding-bottom: 0.25rem;
  border-radius: 5px;
  border: none;
  height: auto;
  min-width: 3.25rem;
  font-size: 0.75rem;
  letter-spacing: 0.2px;
  color: #ffffff;
  text-transform: uppercase;
  position: relative;
  bottom: 5px;
}

.nav-inner .pill.pill-success {
  background-image: linear-gradient(to right, #49e295, #5ef6bc);
}

.nav-inner .pill.pill-secondary {
  color: black;
  background-color: #d8d8d8;
  text-overflow: normal;
  white-space: normal;
}

.nav-inner .name .pill {
  margin-left: 0.875rem;
}

.nav-inner .actions {
  display: flex;
  align-items: flex-start;
}

.nav-inner .actions .btn {
  margin-right: 1rem;
}

.nav-inner .actions .dropdown .btn {
  margin-right: 0;
}

.campaign .campaign-container {
  width: 100%;
  background-color: var(--xpl-color-background-lm);
}

.campaign .campaign-container.transparent {
  background-color: transparent;
}

.campaign .campaign-container .campaign-setup,
.campaign .campaign-container .campaign-items-container {
  width: 100%;
  max-width: 73.75rem;
  margin: auto;
  padding-top: 24px;
  padding-left: 4rem;
  padding-right: 4rem;
  padding-bottom: 2.5rem;
}

.campaign-container .step {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  font-size: 1rem;
  color: #60676e;
  margin-top: 2rem;
}

.campaign-container .step:first-child {
  margin-top: 0;
}

.campaign-container .step .step-number {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 99rem;
  background-color: #afbcca;
  margin-right: 1rem;
  color: white;
  font-size: 0.75rem;
}

.campaign-container .step.active .step-number {
  background-color: #43a2e0;
}

.campaign-container .step.complete .step-number {
  background-color: #00dd8c;
}

hr {
  margin-top: 2.5rem;
  margin-bottom: 2.5rem;
  border-color: rgb(217, 231, 240);
}

.step + .card {
  margin-top: 2rem;
}

.step + .card .card-body {
  display: flex;
  flex-direction: column;
}

.alert.alert-secondary {
  margin-top: 0.75rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding: 1.5rem;
  border-radius: 5px;
  border: none;
  background-color: rgba(243, 247, 249, 0.57);
  font-size: 0.75rem;
  color: rgb(111, 131, 147);
}

.alert.alert-secondary .btn {
  margin-top: 1rem;
}

.btn-bb-learn-more {
  margin-left: auto;
  margin-right: auto;
}

.campaign-container h1 {
  font-size: 1rem;
  font-weight: 700;
  color: rgb(75, 76, 80);
}

.card.first-state {
  margin-top: 0;
  border-top-left-radius: 0;
  border-top-right-radius: 0;
}

.card.first-state .card-body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-left: 2rem;
  padding-right: 2rem;
}

.card.first-state h1 {
  font-size: 1.25rem;
  font-weight: 400;
  line-height: 1.75rem;
  color: #6923f4;
  margin-bottom: 1rem;
}

.card.first-state p {
  max-width: 18.75rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: #8b9bac;
  margin-bottom: 1.5rem;
}

.card.first-state .actions {
  display: flex;
  justify-content: flex-start;
  align-items: center;
}

.card.first-state .actions .btn:first-child {
  margin-right: 1rem;
}

.card.first-state .actions .btn-link {
  font-size: 0.75rem;
  line-height: 1rem;
  color: #1d364b;
}

.conditions .icon {
  font-size: 1rem;
  color: var(--xpl-color-secondary-lm);
  margin-right: 0.5rem;
}

.conditions .name {
  margin-top: 1rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: #1d364b;
}

.conditions .details {
  padding-left: 1.75rem;
}

.conditions .details {
  text-transform: capitalize;
  color: #8b9bac;
  font-size: 0.75rem;
  line-height: 1rem;
}

.conditions .details .title {
  font-weight: 700;
  line-height: 1.25rem;
  display: block;
  margin-top: 0.25rem;
  display: block;
  color: #617080;
}

.card.goals .card-body {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: #617080;
}

.card.goals .actions {
  margin-top: 1rem;
  margin-bottom: 2.5rem;
}

.card.goals .actions span {
  font-size: 0.625rem;
  letter-spacing: 0.1px;
  color: #b3bac2;
  text-transform: uppercase;
  margin-right: 1rem;
  margin-left: 1rem;
}

.card.goals .actions a {
  font-size: 0.875rem;
  line-height: 0.875rem;
  letter-spacing: 0.1px;
  color: #47525d;
  text-decoration: underline;
}

.conditions .conditions-goals {
  display: flex;
  align-items: flex-start;
  border-bottom: solid 1px var(--xpl-color-background-lm);
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
}

.conditions .conditions-goals > div:first-child {
  width: 100%;
}

.conditions .conditions-goals h1 {
  font-size: 0.875rem;
  font-weight: normal;
  margin-bottom: 0;
  margin-top: 0.5rem;
  font-weight: 700;
  color: rgb(65, 67, 68);
}

.conditions .conditions-goals:first-child {
  padding-top: 0;
}

.conditions .conditions-goals:last-child {
  border-bottom: none;
}

.conditions-goals .rule-bg,
.campaign-item .rule-bg,
.inner .rule-bg {
  border-radius: 6px;
  position: relative;
  background-color: #f2fafe;
  padding: 0.75rem;
  padding-bottom: 0;
  padding-top: 0.5rem;
  border-radius: 6px;
  width: 45rem;
  margin-top: 0.75rem;
}

.inner .rule-bg {
  margin-top: 1rem;
  margin-bottom: 1rem;
}

.conditions-goals .empty {
  font-size: 0.875rem;
  padding-bottom: 0.75rem;
}

.btn-link.btn-new-goal {
  margin-right: auto;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: rgb(46, 68, 87);
  text-decoration: underline;
  cursor: pointer;
}

.conditions-goals .metrics {
  margin-left: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card.goals .conditions-goals .actions {
  margin: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-left: auto;
}

.card.goals .conditions-goals .actions .btn {
  margin-right: 0.5rem;
}

.conditions-goals .metrics .icon {
  font-size: 1rem;
  margin-right: 0.5rem;
}

.conditions-goals .metrics .contacts {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  font-size: 1rem;
  font-weight: 700;
  color: rgb(0, 21, 42);
}

.conditions-goals .metrics img {
  width: 1rem;
  height: 1rem;
  flex-grow: 0;
  flex-shrink: 0;
  margin-right: 1rem;
}

.conditions-goals .metrics .goal-percentage {
  color: #617080;
  margin-right: 1.5rem;
}

.conditions-goals .left-side {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-left: auto;
}

.left-side .drawer {
  margin-left: 2rem;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
}

.left-side .drawer :deep(xpl-icon) {
  color: #afbcca;
}

.card.exit-rules .card-body > div {
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: rgb(96, 103, 110);
  margin-bottom: 1rem;
  cursor: pointer;
}

.card.exit-rules .card-body > div .icon {
  margin-right: 0.5rem;
}

.card.exit-rules .card-body > div a {
  font-size: 0.75rem;
  font-style: italic;
  text-decoration: underline;
  color: rgb(139, 155, 172);
}

.card.exit-rules .card-body .options-inner {
  margin-bottom: 1.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: rgb(29, 54, 75);
}

.card.exit-rules .card-body .options-inner input {
  margin-left: 0.75rem;
  margin-right: 0.75rem;
}

.card.exit-rules.inactive {
  opacity: 0.4;
}

.card .card-body .heading {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  color: rgb(29, 54, 75);
  margin-bottom: 0.5rem;
}

.card .card-body .heading img {
  width: 1rem;
  height: 1rem;
  display: block;
  margin-right: 1rem;
}

.card .card-body .inner {
  padding-left: 2rem;
  font-size: 0.75rem;
  line-height: 1.85;
  color: #00152a;
}

.section-title {
  border-top-left-radius: 6px;
  border-top-right-radius: 6px;
  background-color: rgb(255, 255, 255);
  border: solid 1px rgb(217, 231, 240);
  border-bottom: none;
  padding: 1rem;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.section-title h1 {
  font-size: 1rem;
  line-height: 1.5;
  color: rgb(75, 76, 80);
}

.campaign-items {
  margin-bottom: 2rem;
}

.campaign-items .campaign-item {
  cursor: pointer;
  padding: 1rem;
  background-color: rgb(255, 255, 255);
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  border: solid 1px #d9e7f0;
  border-bottom-color: transparent;
  transition: all 150ms ease-in-out;
}

.campaign-items .campaign-item:last-child {
  border-bottom-color: #d9e7f0;
}

.campaign-items .campaign-item:hover {
  border: 1px solid var(--xpl-color-secondary-lm);
  // box-shadow: 0 0 5px 0 rgba(0,0,0,0.10);
}

.campaign-items .campaign-item .header {
  display: flex;
  justify-content: flex-start;
  align-items: center;
}

.campaign-items .campaign-item .header :deep(xpl-icon) {
  color: rgb(217, 231, 240);
}

.campaign-items .campaign-item .header .status {
  margin-left: 0.75rem;
  font-size: 0.75rem;
  font-weight: bold;
}

.campaign-items .campaign-item .header .status.active {
  color: rgb(116, 221, 144);
}

.campaign-items .campaign-item .header .status.paused {
  color: rgb(139, 155, 172);
}

.campaign-items .campaign-item .header .status.draft {
  color: rgb(50, 162, 237);
}

/*  .campaign-items .campaign-item .rule-bg {
    margin-top: .5rem;
  }
*/
.campaign-items .campaign-item .metrics {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-left: auto;
  margin-top: auto;
  margin-bottom: auto;
}

.campaign-items .campaign-item .metrics .metric {
  font-size: 0.75rem;
  line-height: 1.5;
  letter-spacing: 0.2px;
  color: rgb(118, 130, 141);
  margin-right: 0.5rem;
}

.campaign-items .campaign-item .metrics .metric .number {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  letter-spacing: 0.2px;
  color: rgb(46, 68, 87);
}

.campaign-items .campaign-item img {
  flex-shrink: 0;
  flex-grow: 0;
  width: 2rem;
  height: 2rem;
  margin-right: 1.5rem;
}

.campaign-items .campaign-item h1 {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5;
  color: rgb(76, 79, 82);
  margin-bottom: 0.25rem;
}

.card.paused,
.card.started {
  // box-shadow: 0 2px 4px 0 rgba(217, 231, 240, 0.5);
  border: none;
}

.card.paused .card-header {
  padding: 0;
  border: none;
  background-image: linear-gradient(
    to right,
    rgb(187, 211, 242),
    rgb(169, 203, 224)
  );
  height: 0.6875rem;
}

.card.started .card-header {
  padding: 0;
  border: none;
  background-image: linear-gradient(
    to right,
    rgb(70, 232, 136),
    rgb(94, 246, 188)
  );
  height: 0.6875rem;
}

.card.paused .card-body,
.card.started .card-body {
  border: solid 1px rgb(217, 231, 240);
  border-top: none;
  padding-top: 1rem;
  padding-left: 1.25rem;
  padding-bottom: 1rem;
  padding-right: 1.25rem;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
}

.card.paused .card-body h1,
.card.started .card-body h1 {
  font-size: 1rem;
  line-height: 1.5;
  color: rgb(29, 54, 75);
}

.card.paused .card-body .btn,
.card.started .card-body .btn {
  margin-left: auto;
}

.card.paused .card-body img,
.card.started .card-body img {
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  flex-grow: 0;
  margin-right: 1.25rem;
}

.stats {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
}

.stats .stat {
  flex: calc(100% / 6 - 1rem);
  flex-shrink: 0;
  flex-grow: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  flex-direction: column;
  min-width: 6.25rem;
  padding: 0.75rem;
  padding-top: 1rem;
  border-radius: 6px;
  background-color: #ffffff;
  border: solid 1px #d6e0e8;
  margin-right: 0.5rem;
  transition: all 150ms ease-in-out;
}

.stats .stat:hover,
.stats .stat.show {
  border-color: var(--xpl-color-secondary-lm);
  background-color: var(--xpl-color-secondary-bg-lm);
}

.stats .stat.show h6 {
  color: var(--xpl-color-secondary-lm);
}

.stats .stat:last-child {
  margin-right: 0;
}

.stats .stat h6 {
  text-align: center;
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.8px;
  color: #8b9bac;
  margin-bottom: 0.375rem;
  text-transform: uppercase;
}

.stats .stat .number {
  text-align: center;
  font-size: 1.25rem;
}

.stats .stat .number.in-campaign {
  color: var(--xpl-color-secondary-lm);
}
.stats .stat .number.history {
  color: rgb(92, 106, 196);
}
.stats .stat .number.goal {
  color: rgb(92, 106, 196);
}

.stats .stat .sub-number {
  margin-top: 0.375rem;
  font-size: 0.75rem;
  color: #212b36;
  text-align: center;
}

.section-title .dropdown-menu-right {
  left: -10rem;
}

.section-title .dropdown-item {
  display: flex;
  align-items: center;
  transition: none;
}

.section-title .dropdown-item:hover {
  background-color: white;
  color: white;
  background: linear-gradient(45deg, #3ab8ff 0%, #00cfff 100%);
}

.section-title .dropdown-item :deep(xpl-icon) {
  color: #cdd7e2;
  margin-right: 1rem;
}

.section-title .dropdown-item:hover :deep(xpl-icon) {
  color: white;
}

.card.settings .card-body {
  border-top: solid 1px rgb(217, 231, 240);
  font-size: 1rem;
  color: rgb(97, 112, 128);
}

.card.settings .card-body .title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.3px;
  color: #212b36;
}

.card.settings .card-body .title button {
  flex-shrink: 0;
  flex-grow: 0;
  opacity: 0.75;
}

.card.settings .inner {
  font-size: 0.875rem;
}

.exit-rule {
  font-size: 0.875rem;
  color: rgb(65, 67, 68);
  font-weight: 700;
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
}

.campaign-items-container .card {
  margin-bottom: 1.5rem;
}

.inner.goals .rule-bg {
  padding: 1rem;
  width: 100% !important;
  background-color: rgb(243, 247, 249);
  font-size: 0.825rem;
  line-height: 1.85;
  color: rgb(46, 68, 87);
}
.add-contacts {
  margin: 0 0 0 2rem;
}
.contact-header {
  font-size: 14px;
  font-style: normal;
  font-weight: 700;
  line-height: 18px;
  letter-spacing: 0em;
  color: rgb(29, 54, 75);
}
.contact-subdued-text {
  font-size: 12px;
  font-style: normal;
  font-weight: 400;
  line-height: 15px;
  letter-spacing: 0em;
  text-align: left;
  color: #617080;
  margin: 4px 0 16px 0;
  display: block;
}
.grey-filter {
  filter: invert(93%) sepia(26%) saturate(547%) hue-rotate(175deg)
    brightness(93%) contrast(89%);
  margin-right: 1rem;
}
</style>

<style lang="scss" scoped>
@import 'src/scss/global/_variables.scss';

.campaign-pop-text {
  font-weight: 700;
  font-size: 0.875rem;
  line-height: 1rem;
  font-family: 'Muli', sans-serif;
  height: 100vh;
  padding: 15px;
}

.confirm-pop {
  min-width: 5rem;
  background: var(--xpl-color-secondary-lm);
  border: 1px solid var(--xpl-color-secondary-lm);
  border-radius: 5rem;
  cursor: pointer;
  color: #fff;
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.43;
  padding: 6px 1rem;
  outline: none;
  text-align: center;
  text-decoration: none;
  margin-left: 10px;

  &:hover {
    background: linear-gradient(45deg, #3ab8ff 0%, #00cfff 100%);
    background: -webkit-linear-gradient(45deg, #3ab8ff 0%, #00cfff 100%);
    border-color: transparent;
    color: $white-color;
    text-decoration: none;
  }
}

.pop-footer {
  display: flex;
  justify-content: flex-end;
  align-content: center;
  background-color: #f3f7f9;
  font-size: 0.875rem;
  border-radius: 0 0 3px 3px;
  padding: 15px;
  border-top: 1px solid #e9ecef;
}

.padding-pop {
  display: block;
  padding: 15px;
}

.popper-text {
  margin-bottom: 0.5rem;
  word-break: normal;
  text-align: left;
}

.left-side-bar {
  display: flex;
  flex-direction: column;
  background-color: #ffffff;
  font-size: 14px;
  font-weight: 400;
  line-height: 20px;
  padding: 10px;
}
.side-bar-item {
  padding: 10px 98px 10px 10px;
  white-space: nowrap;

  &:hover {
    cursor: pointer;
  }
}
.item-active {
  background: #f4f2ff;
}
.inner-left-side-bar {
  flex-grow: 1;
}

.height-fix {
  min-height: 100vh;
}
.disabled {
  cursor: not-allowed !important;
  // --tw-shadow: 0 0 #0000;
  //   box-shadow: var(--tw-ring-offset-shadow, 0 0 #0000), var(--tw-ring-shadow, 0 0 #0000), var(--tw-shadow);
  background-color: var(--xpl-color-action-disabled-lm);
  color: var(--xpl-color-text-secondary-lm);
}

.button-actions {
  top: 18px;
}
</style>
