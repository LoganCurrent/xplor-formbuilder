<template>
  <div class="inner-left-side-bar">
    <div class="campaign-container" id="campaign-container">
      <div class="campaign-setup">
        <AggregatedOverview
          :campaignId="campaign.id"
          :countOfSyncedChildAccounts="campaign?.count_synced_child_accounts"
          v-if="
            campaign?.count_synced_child_accounts > 0 &&
            (campaign?.status === 'active' ||
              campaign?.status === 'paused' ||
              campaign?.status === 'draft') &&
            $store.getters.isHQ
          "
        />
        <CampaignPerformanceV2
          :campaign="campaign"
          wrapperClass="card campaign-performance-v2"
          v-if="
            campaign?.count_synced_child_accounts === 0 &&
            (campaign?.status === 'active' || campaign?.status === 'paused')
          "
        />
        <div v-if="isHqSyncLabel" class="sync-lock-cont">
          <div style="display: flex; gap: 16px; align-items: center">
            <svg
              width="24"
              height="24"
              viewBox="0 0 16 17"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M3.12499 13.5203C3.12499 13.6238 3.20894 13.7078 3.31249 13.7078H4.99998V12.7703C4.99998 12.4596 5.25182 12.2078 5.56248 12.2078H7.43747C7.74812 12.2078 7.99996 12.4596 7.99996 12.7703V13.7078H9.68745C9.79103 13.7078 9.87495 13.6238 9.87495 13.5203V4.14532C9.87495 4.04176 9.79103 3.95782 9.68745 3.95782H3.31249C3.20894 3.95782 3.12499 4.04176 3.12499 4.14532V13.5203ZM3.31249 14.8328C2.58762 14.8328 2 14.2451 2 13.5203V4.14532C2 3.42045 2.58762 2.83282 3.31249 2.83282H9.68745C10.4123 2.83282 10.9999 3.42045 10.9999 4.14532V13.5203C10.9999 13.5839 10.9954 13.6466 10.9867 13.7078H12.6874C12.791 13.7078 12.8749 13.6239 12.8749 13.5203V9.04673C12.8749 8.98405 12.8436 8.9255 12.7915 8.89072L12.0004 8.36338C11.7419 8.19105 11.6721 7.84182 11.8444 7.58333C12.0167 7.32485 12.366 7.25501 12.6244 7.42733L13.4155 7.95468C13.7806 8.1981 13.9999 8.6079 13.9999 9.04673V13.5203C13.9999 14.2452 13.4123 14.8328 12.6874 14.8328H10.0625C10.0113 14.8328 9.96173 14.826 9.91455 14.8132C9.84083 14.8261 9.76493 14.8328 9.68745 14.8328H7.43747C7.12681 14.8328 6.87497 14.5809 6.87497 14.2703V13.3328H6.12497V14.2703C6.12497 14.5809 5.87313 14.8328 5.56248 14.8328H3.31249ZM4.24999 5.64531C4.24999 5.33465 4.50183 5.08281 4.81248 5.08281H5.18748C5.49814 5.08281 5.74998 5.33465 5.74998 5.64531C5.74998 5.95596 5.49814 6.2078 5.18748 6.2078H4.81248C4.50183 6.2078 4.24999 5.95596 4.24999 5.64531ZM4.81248 7.3328C4.50183 7.3328 4.24999 7.58464 4.24999 7.89529C4.24999 8.20595 4.50183 8.45779 4.81248 8.45779H5.18748C5.49814 8.45779 5.74998 8.20595 5.74998 7.89529C5.74998 7.58464 5.49814 7.3328 5.18748 7.3328H4.81248ZM4.24999 10.1453C4.24999 9.83462 4.50183 9.58278 4.81248 9.58278H5.18748C5.49814 9.58278 5.74998 9.83462 5.74998 10.1453C5.74998 10.4559 5.49814 10.7078 5.18748 10.7078H4.81248C4.50183 10.7078 4.24999 10.4559 4.24999 10.1453ZM7.81246 9.58278C7.50181 9.58278 7.24997 9.83462 7.24997 10.1453C7.24997 10.4559 7.50181 10.7078 7.81246 10.7078H8.18746C8.49812 10.7078 8.74996 10.4559 8.74996 10.1453C8.74996 9.83462 8.49812 9.58278 8.18746 9.58278H7.81246ZM7.24997 7.89529C7.24997 7.58464 7.50181 7.3328 7.81246 7.3328H8.18746C8.49812 7.3328 8.74996 7.58464 8.74996 7.89529C8.74996 8.20595 8.49812 8.45779 8.18746 8.45779H7.81246C7.50181 8.45779 7.24997 8.20595 7.24997 7.89529ZM7.81246 5.08281C7.50181 5.08281 7.24997 5.33465 7.24997 5.64531C7.24997 5.95596 7.50181 6.2078 7.81246 6.2078H8.18746C8.49812 6.2078 8.74996 5.95596 8.74996 5.64531C8.74996 5.33465 8.49812 5.08281 8.18746 5.08281H7.81246Z"
                fill="#272431"
              />
            </svg>
            <div
              v-if="campaign.sync_type === 'sync_lock'"
              class="sync-lock-text"
            >
              This is an HQ synced campaign. Content & Rules Locked.
            </div>
            <div
              v-if="campaign.sync_type === 'sync_unlock'"
              class="sync-lock-text"
            >
              This is an HQ synced campaign. Rules are Locked.
            </div>
            <div
              v-if="campaign.sync_type === 'rules_only'"
              class="sync-lock-text"
              data-test-rules-only-sync-option
            >
              This is an HQ synced campaign. Content is Locked.
            </div>
            <div
              v-if="campaign.sync_type === 'standard'"
              class="sync-lock-text"
            >
              This is an HQ synced campaign. Content & Rules are Unlocked.
            </div>
            <div v-if="showSeeHQAutomationButton">
              <span
                data-test-back-link
                @click="handleSwitchToHQ"
                class="go-back"
              >
                See HQ Automation
              </span>
            </div>
          </div>
        </div>
        <div v-if="!show_campaign_stats && campaign">
          <EnrollmentSetup
            v-if="
              (!campaign.turned_on_at && !campaign.paused_at) ||
              (!campaign.turned_on_at && campaign.paused_at)
            "
            :campaignProp="campaign"
            :allLiveCheck="allLiveCheck"
          />
          <div class="card exit-criteria" v-if="!campaign.turned_on_at">
            <div class="title">
              When should they exit the automation <span>(Optional)</span>
            </div>
            <GoalSetup
              data-test-goal-setup
              :campaignProp="campaign"
              :enrollmentRuleComplete="enrollmentRuleComplete"
              :editing_goals="edit_goals"
              :list="goals"
              type="goal"
              title="When a contact meets a goal(s)"
              noChosenText="Remove contacts from your automation if they perform your desired behavior(s)."
              addButtonText="Automation Goal"
            />
            <GoalSetup
              data-test-goal-setup
              :campaignProp="campaign"
              :enrollmentRuleComplete="enrollmentRuleComplete"
              :editing_goals="edit_goals"
              :list="alternative_exit"
              type="alternativeExit"
              title="When a contact performs alternative qualifying action(s)"
              noChosenText="Remove contacts if they should stop receiving additional messaging or follow up actions based on other qualifying events."
              addButtonText="Alternate Exit Rules"
            />
          </div>
          <div
            class="card settings"
            v-if="campaign && campaign.turned_on_at"
            :class="{ 'card-v2': campaignPageV2 }"
          >
            <div :class="{ 'card-body': true, 'card-body-v2': campaignPageV2 }">
              <div
                :class="{
                  title: true,
                  'title-v2': campaignPageV2,
                }"
              >
                <span>Automation Overview</span>
                <button
                  v-if="!hideButtons"
                  type="button"
                  class="xpl-button xpl-button--secondary"
                  @click="
                    this.$message({
                      type: 'error',
                      message: 'Please pause your campaign to edit it.',
                    })
                  "
                >
                  Edit
                </button>
              </div>
              <div :class="{ 'wrapper-v2': campaignPageV2 }">
                <div class="heading" :class="{ 'heading-v2': campaignPageV2 }">
                  <img
                    src="https://assets.brandbot.com/public/icons/timeline/enter-campaign.svg"
                    v-if="!campaignPageV2"
                  />
                  <xpl-icon
                    v-else
                    icon="sign-in"
                    size="20"
                    background-color="transparent"
                  ></xpl-icon>
                  Who is entering this automation?
                </div>
                <div class="inner">
                  <div
                    v-if="
                      campaign.enrollment_rule &&
                      campaign.enrollment_rule.rule &&
                      campaign.enrollment_rule.rule.length
                    "
                  >
                    <EnrollmentEnglish
                      v-if="campaign.enrollment_rule.rule[0].condition.quick"
                      :rule="campaign.enrollment_rule.rule[0]"
                    />
                    <RuleEnglishHybrid
                      v-else
                      :rule="campaign.enrollment_rule.rule"
                      :enrollment="true"
                    />
                  </div>
                  <div v-else>
                    You do not have an enrollment rule for this campaign.
                  </div>
                </div>
              </div>
            </div>
            <div class="card-body">
              <CampaignOverviewButtons
                :uuid="this.campaign.uuid"
                :campaign_prop="this.campaign"
                :add_contact_popover_text="getContactSectionPopoverText()"
                :add_segment_popover_text="getContactSectionPopoverText()"
                :disable_add_contact="!campaignIsActive"
                :disable_add_contact_popover="campaignIsActive"
                :disable_add_segment="!campaignIsActive"
                :disable_add_segment_popover="
                  !campaignIsArchived && campaignIsActive
                "
              />
            </div>
            <div
              class="exit-rules-wrapper"
              :class="{ 'wrapper-v2': campaignPageV2 }"
            >
              <div class="exit-rules-title">
                <xpl-icon
                  v-if="campaignPageV2"
                  icon="sign-out"
                  size="20"
                  background-color="transparent"
                ></xpl-icon>
                <div class="heading-v2" v-if="campaignPageV2">
                  Contacts leave when they reach any of the following goals
                </div>
                <div v-else>
                  Contacts exit when they meet the following goals or other
                  criteria
                </div>
              </div>
              <CampaignExitRules
                :noExitRules="`You have chosen to not define any goals for this ${campaignPageV2 ? 'automation' : 'campaign'}.`"
                title="Goals"
                :noRules="!goals.length"
                :exitRules="goals"
                emptyRuleText="This goal is empty"
                @toggle-drawer="(goal) => updateExitRuleDrawer('goals', goal)"
              ></CampaignExitRules>
              <CampaignExitRules
                noExitRules="You have chosen to not define any alternative exit rules for this campaign."
                title="Other Exit Criteria"
                :noRules="!alternative_exit.length"
                :exitRules="alternative_exit"
                emptyRuleText="This exit is empty"
                @toggle-drawer="
                  (goal) => updateExitRuleDrawer('alternative_exit', goal)
                "
              ></CampaignExitRules>
            </div>
          </div>
        </div>
      </div>
      <div class="campaign-container transparent">
        <div class="campaign-items-container">
          <div class="section-title">
            <div>
              <h1
                data-testid="auto-messages-automation"
                :class="{ 'xpl-text-title-3': campaignPageV2 }"
              >
                Auto-Messages to Contacts in this Automation Group Name
              </h1>
            </div>
            <div class="campaign-dropdown-container">
              <ApolloTooltip
                v-if="campaignIsArchived && !hideButtons"
                position="bottom-middle"
                text="This feature is disabled for archived automations"
              >
                <ApolloButton
                  :disabled="true"
                  variant="primary"
                  data-test-auto-message-add-button
                >
                  Add an auto-message
                </ApolloButton>
              </ApolloTooltip>
              <ApolloButton
                v-if="!campaignIsArchived && !hideButtons"
                variant="primary"
                @click.stop="show_add_message_dropdown = true"
                data-test-auto-message-add-button
              >
                Add an auto-message
              </ApolloButton>
              <ApolloDropdown
                :isOpen="show_add_message_dropdown"
                :closeOnSelect="true"
                @isOpenChange="(isOpen) => (show_add_message_dropdown = isOpen)"
              >
                <ApolloDropdownOption
                  :onClick="
                    () => {
                      campaign_item_type = 'email';
                    }
                  "
                >
                  <xpl-icon icon="envelope" /> <span>Auto-Email</span>
                </ApolloDropdownOption>
                <ApolloDropdownOption
                  v-if="$store.getters.contextAccount.sms_enabled"
                  :onClick="
                    () => {
                      campaign_item_type = 'sms';
                    }
                  "
                >
                  <xpl-icon icon="comment-alt" /> <span>Auto-SMS</span>
                </ApolloDropdownOption>
              </ApolloDropdown>
            </div>
          </div>
          <div
            class="card first-state"
            v-if="!campaignItemsEmails.length && !loading_items"
          >
            <div class="card-body">
              <div>
                <h1>Encourage action with targeted auto-messages</h1>
                <div class="actions">
                  <a
                    href="http://docs.brandbot.com/auto-campaigns/auto-messages-and-auto-actions/auto-emails"
                    class="btn btn-bb-learn-more"
                    target="_blank"
                    style="margin: 0"
                    >Learn more</a
                  >
                </div>
              </div>
              <div>
                <img
                  src="https://assets.brandbot.com/public/empty-states/auto-message.svg"
                  style="height: 90%; min-width: 320px"
                  alt="Messages"
                />
              </div>
            </div>
          </div>
          <div class="campaign-items" v-if="loading_items">
            <div class="campaign-item text-center">
              <div class="lds-ellipsis">
                <div></div>
                <div></div>
                <div></div>
                <div></div>
              </div>
            </div>
          </div>
          <div
            class="campaign-items campaign-item-v2"
            v-if="
              campaignItemsEmails.length && !loading_items && campaignPageV2
            "
          >
            <div
              v-for="campaign_item in campaignItemsEmails"
              :key="campaign_item.uuid"
            >
              <CampaignItemsListV2
                :campaignItem="campaign_item"
                :campaignIsArchived="campaignIsArchived"
              />
            </div>
          </div>

          <div
            class="campaign-items"
            v-if="
              campaignItemsEmails.length && !loading_items && !campaignPageV2
            "
          >
            <div
              class="campaign-item"
              :key="campaign_item.uuid"
              v-for="campaign_item in campaignItemsEmails"
              @click="$router.push('/campaigns/items/' + campaign_item.uuid)"
              :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
            >
              <div>
                <img
                  src="https://assets.brandbot.com/public/icons/scheduled-items/in-progress.svg"
                  v-if="!campaign_item.turned_on_at && !campaign_item.paused_at"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/scheduled-items/paused.svg"
                  v-if="campaign_item.paused_at"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/campaigns/active.svg"
                  v-if="campaign_item.turned_on_at"
                />
              </div>
              <div>
                <div class="header">
                  <ApolloIcon
                    icon="envelope"
                    v-if="campaign_item.type === 'email'"
                  />
                  <ApolloIcon
                    icon="message-writing"
                    v-if="campaign_item.type === 'sms'"
                  />
                  <h1>{{ campaign_item.name }}</h1>
                  <span class="status active" v-if="campaign_item.turned_on_at"
                    >Active</span
                  >
                  <span class="status paused" v-if="campaign_item.paused_at"
                    >Paused</span
                  >
                  <span
                    class="status draft"
                    v-if="
                      !campaign_item.turned_on_at && !campaign_item.paused_at
                    "
                    >Draft</span
                  >
                </div>
                <div class="small text-muted">
                  <div class="rule-bg" v-if="campaign_item.time_rule.choice">
                    <CampaignItemEnglish
                      :type="campaign_item.type"
                      :timeRule="campaign_item.time_rule"
                      :behaviorRule="campaign_item.behavior_rule"
                      :webHook="campaign_item.name"
                    />

                    <div v-if="showBehaviorRuleEnglish(campaign_item)">
                      <span class="behavior"
                        >Every contact who matches the following
                        conditions</span
                      >
                      <div style="margin-top: 0.5rem">
                        <RuleEnglishHybrid
                          :rule="campaign_item.behavior_rule.rule"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div
                class="metrics"
                v-if="campaign_item.turned_on_at || campaign_item.paused_at"
              >
                <div class="metric" v-if="campaign_item.type === 'email'">
                  <span
                    class="number text-muted"
                    v-if="!campaign_item.scheduled_emails"
                    >&mdash;</span
                  >
                  <span class="number" v-if="campaign_item.scheduled_emails">{{
                    $filters.prettyNumber(campaign_item.scheduled_emails)
                  }}</span>
                  Scheduled
                </div>
                <div class="metric" v-if="campaign_item.type === 'sms'">
                  <span
                    class="number text-muted"
                    v-if="!campaign_item.scheduled_sms"
                    >&mdash;</span
                  >
                  <span class="number" v-if="campaign_item.scheduled_sms">{{
                    $filters.prettyNumber(campaign_item.scheduled_sms)
                  }}</span>
                  Scheduled
                </div>
                <div class="metric" v-if="campaign_item.type === 'sms'">
                  <span class="number text-muted" v-if="!campaign_item.sent_sms"
                    >&mdash;</span
                  >
                  <span class="number" v-if="campaign_item.sent_sms">{{
                    $filters.prettyNumber(campaign_item.sent_sms)
                  }}</span>
                  Sent
                </div>
                <CampaignItemMetrics
                  :uuid="campaign_item.uuid"
                  :campaignItemType="campaign_item.type"
                  v-if="campaign_item.type === 'email'"
                />
              </div>
            </div>
          </div>

          <div class="section-title">
            <div>
              <h1
                data-testid="auto-actions-automation"
                :class="{ 'xpl-text-title-3': campaignPageV2 }"
              >
                Auto-Actions to Contacts in this Automation Group Name
              </h1>
            </div>

            <div class="campaign-dropdown-container">
              <ApolloTooltip
                v-if="campaignIsArchived && !hideButtons"
                position="bottom-middle"
                text="This feature is disabled for archived automations"
              >
                <ApolloButton
                  :disabled="true"
                  variant="primary"
                  data-test-auto-action-add-button
                >
                  Add an auto-action
                </ApolloButton>
              </ApolloTooltip>

              <ApolloButton
                v-if="!campaignIsArchived && !hideButtons"
                variant="primary"
                @click.stop="show_add_task_dropdown = true"
                data-test-auto-action-add-button
              >
                Add an auto-action
              </ApolloButton>
              <ApolloDropdown
                :isOpen="show_add_task_dropdown"
                :closeOnSelect="true"
                @isOpenChange="(isOpen) => (show_add_task_dropdown = isOpen)"
              >
                <ApolloDropdownOption
                  :onClick="
                    () => {
                      campaign_item_type = 'task';
                    }
                  "
                >
                  <xpl-icon icon="clipboard" />
                  <span>Task</span>
                </ApolloDropdownOption>
                <ApolloDropdownOption
                  :onClick="
                    () => {
                      campaign_item_type = 'phone_call';
                    }
                  "
                >
                  <xpl-icon icon="phone" />
                  <span>Phone Call</span>
                </ApolloDropdownOption>
                <ApolloDropdownOption
                  :onClick="
                    () => {
                      campaign_item_type = 'tag';
                    }
                  "
                >
                  <xpl-icon icon="tag" />
                  <span>Tag</span>
                </ApolloDropdownOption>
                <ApolloDropdownOption
                  v-if="isMTAccount"
                  :onClick="
                    () => {
                      campaign_item_type = 'mtAction';
                    }
                  "
                >
                  <img
                    src="https://assets.brandbot.com/public/icons/campaign-items/bolt-24px.svg"
                  />
                  <span>Mariana Tek Action</span>
                </ApolloDropdownOption>
                <ApolloDropdownOption
                  v-if="isMTAccount"
                  :onClick="
                    () => {
                      campaign_item_type = 'webHook';
                    }
                  "
                >
                  <img
                    src="https://assets.brandbot.com/public/icons/campaign-items/device_hub-24px.svg"
                  />
                  <span>Webhook</span>
                </ApolloDropdownOption>
              </ApolloDropdown>
            </div>
          </div>
          <div
            class="card first-state"
            v-if="!campaignItemsTasks.length && !loading_items"
          >
            <div class="card-body">
              <div>
                <h1>Manage the madness with tasks and phone call reminders</h1>
                <div class="actions">
                  <a
                    href="http://docs.brandbot.com/auto-campaigns/auto-messages-and-auto-actions/auto-tasks-reminders-and-tags"
                    class="btn btn-bb-learn-more"
                    style="margin: 0"
                    target="_blank"
                    >Learn more</a
                  >
                </div>
              </div>
              <div>
                <img
                  src="https://assets.brandbot.com/public/empty-states/tasks-reminders.svg"
                  style="height: 90%; min-width: 320px"
                  alt="Tasks & Phone Calls"
                />
              </div>
            </div>
          </div>
          <div class="campaign-items" v-if="loading_items">
            <div class="campaign-item text-center">
              <div class="lds-ellipsis">
                <div></div>
                <div></div>
                <div></div>
                <div></div>
              </div>
            </div>
          </div>
          <div
            class="campaign-items campaign-item-v2"
            v-if="canShowCampaignItemsTasks && campaignPageV2"
          >
            <div
              v-for="campaign_item in campaignItemsTasks"
              :key="campaign_item.uuid"
            >
              <CampaignItemsListV2
                :campaignItem="campaign_item"
                :campaignIsArchived="campaignIsArchived"
              />
            </div>
          </div>
          <div
            class="campaign-items"
            v-if="canShowCampaignItemsTasks && !campaignPageV2"
          >
            <div
              class="campaign-item"
              v-for="campaign_item in campaignItemsTasks"
              :key="campaign_item.uuid"
              @click="
                $router.push({
                  name: 'campaigns items',
                  params: {
                    uuid: campaign_item.uuid,
                    campaignItems: campaign_items,
                    campaign_id: campaign.id,
                  },
                })
              "
              :style="campaignIsArchived ? { 'pointer-events': 'none' } : ''"
            >
              <div>
                <img
                  src="https://assets.brandbot.com/public/icons/scheduled-items/in-progress.svg"
                  v-if="!campaign_item.turned_on_at && !campaign_item.paused_at"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/scheduled-items/paused.svg"
                  v-if="campaign_item.paused_at"
                />
                <img
                  src="https://assets.brandbot.com/public/icons/campaigns/active.svg"
                  v-if="campaign_item.turned_on_at"
                />
              </div>
              <div>
                <div class="header">
                  <ApolloIcon
                    icon="clipboard"
                    v-if="campaign_item.type === 'task'"
                  />
                  <ApolloIcon
                    icon="phone"
                    v-if="campaign_item.type === 'phone_call'"
                  />
                  <ApolloIcon icon="tag" v-if="campaign_item.type === 'tag'" />
                  <h1>{{ campaign_item.name }}</h1>
                  <span class="status active" v-if="campaign_item.turned_on_at"
                    >Active</span
                  >
                  <span class="status paused" v-if="campaign_item.paused_at"
                    >Paused</span
                  >
                  <span
                    class="status draft"
                    v-if="
                      !campaign_item.turned_on_at && !campaign_item.paused_at
                    "
                    >Draft</span
                  >
                </div>
                <div class="small text-muted">
                  <div class="rule-bg" v-if="campaign_item.time_rule.choice">
                    <CampaignItemEnglish
                      :type="campaign_item.type"
                      :timeRule="campaign_item.time_rule"
                      :behaviorRule="campaign_item.behavior_rule"
                      :webHook="campaign_item.name"
                    />

                    <div v-if="showBehaviorRuleEnglish(campaign_item)">
                      <span class="behavior"
                        >Every contact who matches the following
                        conditions</span
                      >
                      <div style="margin-top: 0.5rem">
                        <RuleEnglishHybrid
                          :rule="campaign_item.behavior_rule.rule"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div
                class="metrics"
                v-if="campaign_item.turned_on_at || campaign_item.paused_at"
              >
                <div class="metric">
                  <span
                    class="number text-muted"
                    v-if="
                      !campaign_item.created_tasks &&
                      !campaign_item.created_tags
                    "
                    >&mdash;</span
                  >
                  <span
                    class="number"
                    v-if="
                      campaign_item.created_tasks || campaign_item.created_tags
                    "
                    >{{
                      $filters.prettyNumber(
                        campaign_item.created_tasks ||
                          campaign_item.created_tags
                      )
                    }}</span
                  >
                  Created
                </div>
              </div>
            </div>
          </div>
        </div>
        <ConditionsSidebarHybrid
          v-if="conditions_sidebar"
          :contact_list="campaign.enrollment_rule"
          :enrollment="true"
        />
        <ConditionsSidebarHybrid
          v-if="selectedGoal"
          :contact_list="selectedGoal"
          :enrollment="false"
          :goalList="true"
        />
        <CampaignItemName
          v-if="campaign_item_type"
          :type="campaign_item_type"
          :campaignId="campaign.id"
          :campaignItems="campaign_items"
        />
        <CampaignGoalName
          v-if="show_campaign_goal_name"
          :campaignId="campaign.id"
        />
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import { switchMembership } from '@/api';
import EventBus from '@/event-bus';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';
import { shouldShowBehaviorRuleEnglish as showBehaviorRuleEnglish } from '@/utils/shouldShowBehaviorRuleEnglish';
import ConditionsSidebarHybrid from '../../Contacts/ContactLists/Conditions/ConditionsSidebarHybrid.vue';
import RuleEnglishHybrid from '../../Contacts/ContactLists/Conditions/RuleEnglishHybrid.vue';
import CampaignItemsListV2 from '../CampaignItemsListV2.vue';
import AggregatedOverview from './AggregatedOverview/AggregatedOverview.vue';
import CampaignExitRules from './CampaignExitRules.vue';
import CampaignGoalName from './CampaignGoalName.vue';
import CampaignItemEnglish from './CampaignItemEnglish.vue';
import CampaignItemMetrics from './CampaignItemMetrics.vue';
import CampaignItemName from './CampaignItemName.vue';
import CampaignOverviewButtons from './CampaignOverviewButtons.vue';
import CampaignPerformanceV2 from './CampaignPerformanceV2.vue';
import EnrollmentEnglish from './EnrollmentEnglish.vue';
import EnrollmentSetup from './EnrollmentSetup.vue';
import GoalSetup from './GoalSetup.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloDropdownOption from '@/components/lib/ApolloDropdownOption.vue';

// eslint-disable-next-line
import 'tinymce/plugins/autoresize';
import 'tinymce/plugins/link';
import 'tinymce/plugins/lists';
import 'tinymce/plugins/paste';
import 'tinymce/plugins/textcolor';
import 'tinymce/plugins/wordcount';
import 'tinymce/themes/modern';

export default {
  props: ['uuid', 'campaign_prop'],
  components: {
    ConditionsSidebarHybrid,
    RuleEnglishHybrid,
    CampaignItemName,
    CampaignItemEnglish,
    CampaignGoalName,
    CampaignItemMetrics,
    EnrollmentSetup,
    GoalSetup,
    EnrollmentEnglish,
    CampaignOverviewButtons,
    CampaignExitRules,
    AggregatedOverview,
    CampaignPerformanceV2,
    CampaignItemsListV2,
    ApolloButton,
    ApolloTooltip,
    ApolloDropdown,
    ApolloDropdownOption,
  },
  data() {
    return {
      globalLoading: false,
      loading: false,
      show_contact_activity: false,
      show_campaign_stats: false,
      campaign_item_type: null,
      show_add_task_dropdown: false,
      show_add_message_dropdown: false,
      show_campaign_goal_name: false,
      selectedGoal: null,
      conditions_sidebar: false,
      goals_sidebar: false,
      edit_goals: false,
      edit_exit: false,
      show_options: false,
      campaign: null,
      campaign_items: [],
      contacts_expire: false,
      contacts_exit_complete: false,
      expiration_days: 1,
      loading_items: true,
      pop_visible: false,
      show_campaign_name_save_btn: false,
      contacts_warning_show: false,
      show_add_contact_modal: false,
      show_add_segment_modal: false,
      alternative_exit: [],
      goals: [],
      switchLoading: false,
    };
  },
  created() {
    this.campaign = this.campaign_prop;
    this.fetchCampaign();
    this.$store.dispatch('campaigns/setHideButtons', false);
  },
  mounted() {
    EventBus.$on('show_campaign_stats', (stat) => {
      this.show_campaign_stats = stat;
    });

    EventBus.$on('campaign.start', () => {
      this.fetchCampaign();
    });

    EventBus.$on('campaign.pause', () => {
      this.fetchCampaign();
    });

    EventBus.$on('campaign.entry_rule.refresh', () => {
      this.fetchCampaign();
    });

    EventBus.$on('contact_list.conditions_sidebar.close', () => {
      this.conditions_sidebar = false;
      // this.selectedGoal = null;
      // this.fetchCampaign();
    });

    EventBus.$on('campaign_item_name.modal.close', () => {
      this.campaign_item_type = null;
    });

    EventBus.$on('campaign.stats.close', () => {
      this.show_campaign_stats = false;
    });

    EventBus.$on('campaign_goal_name.modal.close', (payload) => {
      if (payload) {
        this.campaign = payload.campaign;
        this.selectedGoal = this.campaign.goals[this.campaign.goals.length - 1];
      }
      this.show_campaign_goal_name = false;
    });

    EventBus.$on('campaign.change.stat_values', () => {
      this.fetchCampaign();
    });
    EventBus.$on('campaign.goal.setup', async () => {
      this.edit_goals = true;
      this.loading_items = true;
      this.campaign_items = [];
      this.campaign = null;
      await window.sleep(500);
      this.fetchCampaign();
    });
    EventBus.$on('campaign.unarchived', () => {
      this.fetchCampaign();
    });
    EventBus.$on('add_segment_modal.close', () => {
      this.show_add_segment_modal = false;
    });
    EventBus.$on('add_contact_modal.close', () => {
      this.show_add_contact_modal = false;
    });
    EventBus.$on('goals.update', () => {
      this.fetchCampaign();
    });
    EventBus.$on('goal_name.updated', (payload) => {
      if (payload.type === 'goal') {
        this.updateItemName('goals', payload);
      } else {
        this.updateItemName('alternative_exit', payload);
      }
    });
  },
  beforeUnmount() {
    EventBus.$off('campaign.goal.setup');
    EventBus.$off('show_campaign_stats');
    EventBus.$off('campaign.start');
    EventBus.$off('campaign.pause');
    EventBus.$off('campaign.entry_rule.refresh');
    EventBus.$off('contact_list.conditions_sidebar.close');
    EventBus.$off('campaign_item_name.modal.close');
    EventBus.$off('campaign.stats.close');
    EventBus.$off('campaign_goal_name.modal.close');
    EventBus.$off('campaign.unarchived');
    EventBus.$off('campaign.change.stat_values');
  },
  computed: {
    isMTAccount() {
      // URL-aware account gate (BTQ2-152 / T86): compare the route-scoped
      // account id so a multi-account tab reflects its URL account, not the
      // session account. `accountContextId` is a string on account-prefixed
      // routes, so coerce to match the numeric id.
      return Number(this.$store.getters.accountContextId) === 1458;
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

      if (
        this.campaign &&
        this.campaign.sync_type &&
        this.campaign.sync_type === 'sync_lock'
      ) {
        return true;
      }

      if (
        this.campaign &&
        this.campaign.sync_type &&
        this.campaign.sync_type === 'sync_unlock'
      ) {
        return false;
      }

      return false;
    },
    campaignItemsEmails() {
      if (!this.campaign_items) {
        return [];
      }

      return this.campaign_items.filter(
        (c) => c.type === 'email' || c.type === 'sms'
      );
    },
    campaignItemsTasks() {
      if (!this.campaign_items) {
        return [];
      }

      return this.campaign_items.filter(
        (c) => c.type === 'task' || c.type === 'phone_call' || c.type === 'tag'
      );
    },
    enrollmentRuleComplete() {
      return (
        this.campaignIsArchived ||
        (this.campaign.enrollment_rule?.rule !== null &&
          this.campaign.enrollment_rule?.rule?.length)
      );
    },
    goalComplete() {
      return (
        this.campaign.no_goals ||
        (this.campaign.goals.length && this.campaign.goals[0].rule !== null)
      );
    },
    exitRuleComplete() {
      return (
        this.campaign.no_exit_rule ||
        (this.campaign.metadata.contacts_expire &&
          this.campaign.metadata.contacts_expire_days > 0)
      );
    },
    setUpComplete() {
      return this.enrollmentRuleComplete && this.goalComplete;
    },
    campaignIsArchived() {
      return this.campaign?.is_archived ?? false;
    },
    campaignIsActive() {
      return Boolean(this.campaign?.turned_on_at);
    },
    isHqSyncLabel() {
      if (!this.campaign?.sync_type) return false;

      const { sync_type } = this.campaign;

      if (['sync_lock', 'sync_unlock', 'standard'].includes(sync_type)) {
        return true;
      }

      if (sync_type === 'rules_only') {
        return true;
      }

      return false;
    },
    hqAccountId() {
      return this.$store.getters.contextAccount?.family?.account_id;
    },
    franchiseCampaignUuid() {
      return this.campaign?.franchise_campaign?.uuid;
    },
    showSeeHQAutomationButton() {
      return (
        (this.$store.state.user.is_hq_admin ||
          this.$store.getters.isBrandBotAdmin) &&
        this.hqAccountId &&
        this.franchiseCampaignUuid
      );
    },
    campaignPageV2() {
      return this.$store.getters.featureFlags.campaignPageV2;
    },
  },
  methods: {
    showBehaviorRuleEnglish,
    async switchAccount(accountId, campaignUuid) {
      sessionStorage.removeItem('campaignsState');

      const payload = {
        account_id: accountId,
        redirect_url: `/campaigns/${campaignUuid}`,
      };

      this.switchLoading = true;
      try {
        const response = await switchMembership(payload);
        await this.$store.dispatch('refreshUser');
        this.$message({ type: 'success', message: response });

        window.location.href = await buildAccountScopedHrefAfterSwitch(
          response.redirect_url || '/dashboard',
          { accountId }
        );
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.switchLoading = false;
      }
    },

    handleSwitchToHQ() {
      if (this.hqAccountId && this.franchiseCampaignUuid) {
        this.switchAccount(this.hqAccountId, this.franchiseCampaignUuid);
      }
    },

    updateItemName(listName, payload) {
      const list = this[listName];
      const index = list.findIndex((item) => item.id === payload.id);
      if (index !== -1) {
        this[listName] = list.map((item, i) =>
          i === index ? { ...item, name: payload.name } : item
        );
      }
    },
    updateExitRuleDrawer(listName, goal) {
      const list = this[listName];
      const idx = list.findIndex((g) => g.id === goal.id);
      if (idx !== -1) {
        this[listName] = list.map((g, i) =>
          i === idx ? { ...g, drawer: !g.drawer } : g
        );
      }
    },
    copyCampaign() {
      this.globalLoading = true;
      api
        .copyCampaign(this.campaign.id)
        .then((response) => {
          this.globalLoading = false;
          this.$message({ type: 'success', message: response });
          this.$router.push('/campaigns');
        })
        .catch((err) => {
          this.globalLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    away() {
      this.show_options = false;
      this.show_add_task_dropdown = false;
    },
    async fetchCampaign() {
      this.loading = true;
      try {
        const response = await api.getCampaign(
          this.uuid,
          'franchise_campaign,count_synced_child_accounts'
        );
        this.campaign = response.campaign;
        this.goals = response.campaign.goals.filter(
          (goal) => goal.is_alternative_exit === 0
        );
        this.alternative_exit = response.campaign.goals.filter(
          (goal) => goal.is_alternative_exit === 1
        );
        this.fetchCampaignItems();
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.loading = false;
    },
    fetchCampaignItems() {
      if (this.campaign) {
        api
          .getCampaignItems(this.campaign.id)
          .then((response) => {
            this.campaign_items = response.campaign_items;
            this.loading_items = false;
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }
    },
    showStat(stat) {
      if (this.show_campaign_stats !== stat) {
        this.show_campaign_stats = stat;
      } else {
        this.show_campaign_stats = false;
      }
    },
    editGoal(goal) {
      if (!this.edit_goals) {
        return;
      }

      this.selectedGoal = goal;
    },
    deleteGoal(goal) {
      // eslint-disable-next-line
      if (!confirm('Are you sure you want to delete this goal?')) {
        return;
      }

      const payload = {
        action: 'delete_goal',
        contact_list_id: goal.id,
      };

      api
        .deleteGoalCampaign(this.campaign.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.campaign = response.campaign;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    campaignSettings() {
      this.$router.push({
        name: 'campaign settings',
        params: { uuid: this.uuid, campaignId: this.campaign.id },
      });
    },
    getContactSectionPopoverText() {
      if (!this.campaignIsActive) {
        return 'You must start your automation to add contacts or a segment';
      } else if (this.campaignIsArchived) {
        return 'This feature is disabled for archived campaigns';
      }

      return '';
    },
    canShowCampaignItemsTasks() {
      return this.campaignItemsTasks.length && !this.loading_items;
    },
  },
  filters: {
    timeFrame(value) {
      if (value === 'all') {
        return 'All Time';
      }

      return value;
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
  align-items: flex-start;
  justify-content: space-between;
}

.nav-inner .name {
  display: flex;
  align-items: center;
  margin-right: 1rem;
  max-width: 85%;
  width: 80%;
}

.nav-inner .name span[contenteditable] {
  outline: 0;
  border: none;
  width: auto;
  text-overflow: ellipsis;
  white-space: nowrap;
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
  bottom: 1px;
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
  margin-top: 1.5rem;
}

.campaign .campaign-container .campaign-setup,
.campaign .campaign-container .campaign-items-container {
  width: 100%;
  max-width: 73.75rem;
  margin: auto;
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
  align-items: center;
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

.cancel {
  margin: left;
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

.sync-lock-cont {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: #e4e6eb;
  margin: 10px 0;
}
.sync-lock-text {
  color: #272431;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
}

.item-active {
  background: #f4f2ff;
}
.inner-left-side-bar {
  flex-grow: 1;
  padding: 24px 62px 48px;
}
.exit-criteria {
  margin-top: 24px;
  padding-left: 4rem;
  padding-top: 1.25rem;
  padding-bottom: 1.25rem;
  padding-right: 1.5rem;
}
.exit-criteria .title {
  font-weight: 700;
  color: #1d364b;
  line-height: 1.5rem;
  span {
    font-size: 12px;
    font-weight: 400;
    line-height: 16px;
    color: black;
    margin-left: 5px;
  }
}
.exit-rules-wrapper {
  border-top: solid 1px rgb(217, 231, 240);
  padding-top: 1.5rem;
  padding-bottom: 1.5rem;
  padding-left: 2rem;
  padding-right: 2rem;
  display: flex;
  flex-direction: column;
  row-gap: 1rem;
}

.go-back {
  color: var(--xpl-color-action-primary-lm);
  cursor: pointer;
  &:hover {
    color: var(--xpl-color-purple-800);
  }
}

.card.campaign-performance-v2 {
  border: 1px solid var(--xpl-color-gray-400);
  margin-bottom: 1.5rem;
  padding: 1.25rem 1.5rem 1rem 1.5rem;
  margin-top: 0;
}

.card-body-v2 {
  padding: 0;
  border-top: 0px !important;
}

.title-v2 {
  border-bottom: 1px solid #e1e2e8;
  padding: 1rem 1.5rem;
  margin-bottom: 0px !important;
  font-size: 1.25rem !important;
  font-weight: 600 !important;
}

.wrapper-v2 {
  padding: 1rem 1.5rem;
}

.card-v2 {
  border-radius: 8px;
}

.exit-rules-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.campaign-item-v2 {
  padding: 1rem;
  background: white;
  border: solid 1px rgb(217, 231, 240);
  border-radius: 0 0 8px 8px;
  gap: 1rem;
  display: flex;
  flex-direction: column;
}

.section-title h1.xpl-text-title-3 {
  font-size: 1.25rem;
  margin: 0;
  color: #302d3b;
  font-weight: 600;
}

.heading-v2 {
  font-weight: 500 !important;
  font-size: var(--xpl-size-font-title-4) !important;
}

.campaign-dropdown-container {
  position: relative;
}
</style>
