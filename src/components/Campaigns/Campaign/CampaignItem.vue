<template>
  <div
    :class="[edit_email ? 'edit-email' : 'campaign-item-cont']"
    v-if="campaign_item"
  >
    <EditEmail
      :campaignItem="campaign_item"
      :emailId="campaign_item.type_id"
      v-if="campaign_item.type === 'email' && edit_email"
    />
    <div v-if="!edit_email" class="off-white-bg sidebar">
      <div
        class="pos-fixed"
        :class="{ 'growth-hub-active': $isGrowthHubActive }"
      >
        <div
          :v-loading="!loading_items"
          style="height: calc(100vh-92px); width: 264px"
        >
          <CampaignItemsList
            :campaign_items="campaign_items"
            :selected_item_uuid="selected_item_uuid"
            :campaignItemEditStatus="campaign_item_edit_status"
          />
        </div>
      </div>
    </div>

    <div class="cont">
      <div
        class="campaign-item-container"
        v-if="campaign_item && campaign && !edit_email"
      >
        <a href="" class="go-back"></a>
        <router-link :to="'/campaigns/' + campaign.uuid" class="go-back"
          ><ApolloIcon icon="chevron-left" /> Back to
          {{ campaign.name }}</router-link
        >
        <div class="header">
          <span
            @mouseover="hover_edit = true"
            @mouseleave="hover_edit = false"
            v-if="item_name_edit === false"
            class="item-name bb-icon-text-wrapper"
            >{{ campaign_item.name
            }}<ApolloIcon
              icon="pen-2"
              class="edit-pencil-icon"
              v-if="!item_name_edit && hover_edit"
              style="cursor: pointer"
              @click="
                item_name_edit = true;
                campaign_item_edit_status = true;
              "
          /></span>
          <div class="name-change-text-box-save">
            <textarea
              v-if="item_name_edit === true"
              type="text"
              rows="5"
              cols="60"
              class="name-change-text-box"
              v-model="campaign_item.name"
            ></textarea>
            <button
              v-if="item_name_edit === true"
              type="button"
              class="xpl-button xpl-button--secondary name-save"
              @click="updateName"
            >
              Save
            </button>
          </div>

          <div class="actions actions-spacer" v-if="!hideButtons">
            <div class="dropdown">
              <button
                type="button"
                class="xpl-button xpl-button--secondary btn-marg"
                @click.stop="options_menu = !options_menu"
              >
                Options
              </button>
              <div
                :class="[
                  'dropdown-menu',
                  'dropdown-menu-right',
                  options_menu ? 'show' : '',
                ]"
              >
                <a
                  href="#"
                  class="dropdown-item"
                  @click.prevent="copyCampaignItem"
                  >Copy</a
                >
                <a
                  href="#"
                  class="dropdown-item text-danger"
                  v-if="!campaign_item.turned_on_at"
                  @click.prevent="deleteCampaignItem"
                  >Delete</a
                >
              </div>
            </div>
            <span
              v-if="
                campaign_item.name !== 'MT Action' &&
                campaign_item.name !== 'Webhook'
              "
            >
              <button
                type="button"
                class="xpl-button xpl-button--success"
                v-if="!campaign_item.turned_on_at && !campaign_item.paused_at"
                @click.prevent="toggleCampaignItemState"
                :disabled="
                  (!behaviorComplete || !taskComplete) &&
                  (!behaviorComplete || !emailComplete) &&
                  (!behaviorComplete || !tagComplete) &&
                  (!behaviorComplete || !smsComplete)
                "
              >
                Set&nbsp;Live
              </button>
            </span>

            <button
              type="button"
              class="xpl-button xpl-button--success"
              v-if="
                !campaign_item.turned_on_at &&
                !campaign_item.paused_at &&
                (campaign_item.name === 'MT Action' ||
                  campaign_item.name === 'Webhook')
              "
              @click.prevent="toggleCampaignItemState"
              :disabled="
                (!behaviorComplete || !taskComplete) &&
                (!behaviorComplete || !emailComplete) &&
                (!behaviorComplete || !MTtagComplete) &&
                (!behaviorComplete || !smsComplete)
              "
            >
              Set&nbsp;Live
            </button>
          </div>
        </div>

        <div
          class="campaign-item-inner"
          :style="
            campaign_item.type !== 'tag' ? 'margin-bottom: 2.375rem;' : ''
          "
        >
          <CampaignItemIsPaused
            :type="campaign_item.type"
            v-if="
              campaign_item.paused_at &&
              !campaign_item.turned_on_at &&
              !hideButtons
            "
          />
          <CampaignItemIsLive
            :type="campaign_item.type"
            v-if="
              !campaign_item.paused_at &&
              campaign_item.turned_on_at &&
              !hideButtons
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
                This is an HQ synced automation. Content & Rules Locked.
              </div>
              <div
                v-if="campaign.sync_type === 'rules_only'"
                class="sync-lock-text"
                data-test-rules-only-sync
              >
                This is an HQ synced automation. Content is Locked.
              </div>
              <div
                v-if="campaign.sync_type === 'sync_unlock'"
                class="sync-lock-text"
              >
                This is an HQ synced automation. Rules are Locked.
              </div>
            </div>
          </div>

          <CampaignItemSetup
            :campaignItemProp="campaign_item"
            :campaign="campaign"
          />

          <div
            class="card"
            v-if="
              (campaign_item.type === 'task' ||
                campaign_item.type === 'phone_call') &&
              !campaign_item.turned_on_at &&
              !campaign_item.paused_at &&
              behaviorComplete &&
              !taskComplete
            "
          >
            <div
              :class="[
                'card-header',
                'card-header-merged',
                'card-header-white',
              ]"
            >
              <div class="title">
                <span class="step-number">
                  <span>2</span>
                </span>
                {{
                  campaign_item.type === 'task'
                    ? 'Auto Scheduled Task'
                    : 'Auto Scheduled Phone Call Reminder'
                }}
              </div>
            </div>
            <div class="card-body">
              <form @submit.prevent>
                <div class="form-group">
                  <label v-if="campaign_item.type === 'task'">Task Name</label>
                  <label v-if="campaign_item.type === 'phone_call'"
                    >Phone Call Reminder Name</label
                  >
                  <input
                    type="text"
                    v-model="campaign_item.task.name"
                    class="form-control"
                    placeholder="Name"
                    @change="taskDidChange"
                  />
                </div>

                <div class="form-group">
                  <label v-if="campaign_item.type === 'task'"
                    >Task Note (optional)</label
                  >
                  <label v-if="campaign_item.type === 'phone_call'"
                    >Phone Call Reminder Note (optional)</label
                  >
                  <BBRichTextEditor
                    v-model="campaign_item.task.note"
                    placeholder="Add your content here..."
                    @change="taskDidChange"
                  />
                </div>

                <div class="form-group">
                  <label>Assignment (optional)</label>
                  <div
                    class="assigned"
                    v-if="!campaign_item.assigned_user"
                    @click="task_assignment_modal = !task_assignment_modal"
                  >
                    <span class="circle empty"></span>
                    <span>No assignment</span>
                  </div>
                  <div
                    class="assigned active"
                    v-if="campaign_item.assigned_user"
                    @click="task_assignment_modal = !task_assignment_modal"
                  >
                    <span
                      class="user-badge"
                      v-if="
                        campaign_item.assigned_user.first_name &&
                        campaign_item.assigned_user.last_name
                      "
                    >
                      {{ campaign_item.assigned_user.first_name.slice(0, 1)
                      }}{{ campaign_item.assigned_user.last_name.slice(0, 1) }}
                    </span>
                    <span class="user-badge" v-else>
                      {{ campaign_item.assigned_user.email.slice(0, 2) }}
                    </span>
                    <span>{{
                      campaign_item.assigned_user.first_name
                        ? campaign_item.assigned_user.first_name +
                          ' ' +
                          campaign_item.assigned_user.last_name
                        : campaign_item.assigned_user.email
                    }}</span>
                    <ApolloIcon
                      icon="xmark"
                      :size="16"
                      @click.stop="removeAssigned"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  class="xpl-button xpl-button--primary"
                  @click="save"
                  :disabled="!campaign_item.task.name"
                >
                  Save and Continue
                </button>
              </form>
            </div>
          </div>

          <div
            class="card"
            v-if="
              campaign_item.type === 'tag' &&
              behaviorComplete &&
              campaign_item.name !== 'MT Action'
            "
          >
            <div class="card-body">
              <div class="title">
                <span :class="['step-number', tagComplete ? 'complete' : '']">
                  <span v-if="!tagComplete">2</span>
                  <ApolloIcon icon="check-2" v-if="tagComplete" :size="16" />
                </span>
                Tag Details
                <button
                  style="margin-left: auto"
                  class="xpl-button xpl-button--secondary"
                  v-if="
                    campaign_item.tags.action &&
                    campaign_item.tags.tags &&
                    campaign_item.tags.tags.length &&
                    !edit_tags &&
                    !hideButtons
                  "
                  @click="editTags"
                >
                  Edit
                </button>
              </div>
              <div
                class="tag-types"
                v-if="
                  (!campaign_item.tags.action &&
                    campaign_item.tags.tags &&
                    !campaign_item.tags.tags.length) ||
                  (edit_tags && !campaign_item.tags.action)
                "
              >
                <div class="tag-type" @click="selectTagAction('tag')">
                  <div class="illustration tag"></div>
                  <div>
                    <div class="name">Add Tags</div>
                  </div>
                </div>
                <div class="tag-type" @click="selectTagAction('untag')">
                  <div class="illustration untag"></div>
                  <div>
                    <div class="name">Remove Tags</div>
                  </div>
                </div>
              </div>

              <div
                class="tag-types"
                v-if="edit_tags && campaign_item.tags.action"
              >
                <div
                  class="btn-back"
                  @click.prevent="campaign_item.tags.action = null"
                >
                  <ApolloIcon icon="chevron-left" />
                  Back to options
                </div>

                <TagAction
                  :tagAction="campaign_item.tags.action"
                  :campaignItemId="campaign_item.id"
                  :selectedTagsProp="campaign_item.tags.tags"
                />
              </div>

              <div
                class="tag-types"
                v-if="
                  campaign_item.tags.action &&
                  campaign_item.tags.tags &&
                  campaign_item.tags.tags.length &&
                  !edit_tags
                "
              >
                <div
                  class="stats"
                  v-if="campaign_item.turned_on_at || campaign_item.paused_at"
                  style="border-bottom: none"
                >
                  <div
                    :class="['stat', show_stat ? 'show' : '']"
                    style="flex-grow: 0"
                    @click="show_stat = false"
                  >
                    <h6>
                      {{
                        campaign_item.tags.action === 'tag'
                          ? 'Tagged'
                          : 'Untagged'
                      }}
                    </h6>
                    <span class="number">{{
                      $filters.prettyNumber(campaign_item.created_tags)
                    }}</span>
                  </div>
                </div>
                <p>
                  {{ campaign_item.tags.action === 'tag' ? 'Add' : 'Remove' }}
                  the following tag(s)
                </p>
                <div class="tags">
                  <span
                    class="tag"
                    v-for="tag in campaign_item.tags.tags"
                    :key="tag.id"
                    >{{ tag.name }}</span
                  >
                </div>
              </div>
            </div>
          </div>

          <!-- MT ACTION -->
          <div
            class="card"
            v-if="
              campaign_item.type === 'tag' &&
              behaviorComplete &&
              campaign_item.name === 'MT Action'
            "
          >
            <div class="card-body">
              <div class="title">
                <span :class="['step-number', MTtagComplete ? 'complete' : '']">
                  <span v-if="!MTtagComplete">2</span>
                  <ApolloIcon icon="check-2" v-if="MTtagComplete" :size="16" />
                </span>
                Mariana Tek Action Details
                <button
                  style="margin-left: auto"
                  class="xpl-button xpl-button--secondary"
                  v-if="
                    campaign_item.tags.action === 'tag' &&
                    campaign_item.tags.tags &&
                    campaign_item.tags.tags.length &&
                    !edit_tags &&
                    !hideButtons
                  "
                  @click="editTags"
                >
                  Edit
                </button>

                <button
                  style="margin-left: auto"
                  class="xpl-button xpl-button--secondary"
                  v-if="campaign_item.tags.action === 'untag'"
                  @click="editTags"
                >
                  Edit
                </button>
              </div>
              <div
                class="tag-types"
                v-if="
                  (!campaign_item.tags.action &&
                    campaign_item.tags.tags &&
                    !campaign_item.tags.tags.length) ||
                  (edit_tags && !campaign_item.tags.action)
                "
              >
                <div class="tag-type wizard" @click="selectTagAction('tag')">
                  <div class="illustration tag"></div>
                  <div>
                    <div class="name">Add Mariana Tek Tags</div>
                  </div>
                </div>
                <div class="tag-type wizard" @click="selectTagAction('untag')">
                  <div class="illustration untagy"></div>
                  <div>
                    <div class="name">
                      Give a Customer a Credit or Membership
                    </div>
                  </div>
                </div>
              </div>

              <div
                class="tag-types"
                v-if="edit_tags && campaign_item.tags.action"
              >
                <div
                  class="btn-back"
                  @click.prevent="campaign_item.tags.action = null"
                >
                  <ApolloIcon icon="chevron-left" />
                  Back to options
                </div>

                <TagAction
                  :tagAction="campaign_item.tags.action"
                  :campaignItemId="campaign_item.id"
                  :selectedTags="campaign_item.tags.tags"
                  :mtAction="campaign_item.name"
                />
              </div>

              <div
                class="tag-types"
                v-if="campaign_item.tags.action && !edit_tags"
              >
                <div
                  class="stats"
                  v-if="campaign_item.turned_on_at || campaign_item.paused_at"
                  style="border-bottom: none"
                >
                  <div
                    :class="['stat', show_stat ? 'show' : '']"
                    style="flex-grow: 0"
                    @click="show_stat = false"
                  >
                    <h6 v-if="campaign_item.tags.action === 'tag'">Tagged</h6>
                    <h6 v-if="campaign_item.tags.action === 'untag'">
                      Memberships & Credits
                    </h6>
                    <span
                      v-if="campaign_item.tags.action === 'tag'"
                      class="number"
                      >{{
                        $filters.prettyNumber(campaign_item.tags.tags.length)
                      }}</span
                    >
                    <span
                      v-if="campaign_item.tags.action === 'untag'"
                      class="number"
                      >{{ $filters.prettyNumber(1) }}</span
                    >
                  </div>
                </div>
                <p v-if="campaign_item.tags.action === 'tag'">
                  Add the following tag(s)
                </p>
                <p v-if="campaign_item.tags.action === 'untag'">
                  Give customer the following membership(s) and credit(s)
                </p>
                <div class="tags">
                  <template v-if="campaign_item.tags.action === 'tag'">
                    <span
                      v-for="tag in campaign_item.tags.tags"
                      :key="tag.id"
                      class="tag"
                      >{{ tag.name }}</span
                    >
                  </template>
                  <span
                    v-if="campaign_item.tags.action === 'untag'"
                    class="tag"
                    >{{ mtActionTag.name }}</span
                  >
                </div>
              </div>
            </div>
          </div>

          <div
            class="card"
            v-if="
              campaign_item.type === 'sms' &&
              behaviorComplete &&
              campaign_item.name === 'Webhook'
            "
          >
            <div class="card-body">
              <div class="title">
                <span :class="['step-number', smsComplete ? 'complete' : '']">
                  <span v-if="!smsComplete">2</span>
                  <ApolloIcon icon="check-2" v-if="smsComplete" :size="16" />
                </span>
                Webhook Details
                <button
                  style="margin-left: auto"
                  class="xpl-button xpl-button--secondary"
                  v-if="
                    (campaign_item.turned_on_at || campaign_item.paused_at) &&
                    campaign_item.sms.body &&
                    campaign_item.sms.body.length &&
                    !edit_sms &&
                    !hideButtons
                  "
                  @click="editSms"
                >
                  Edit
                </button>
              </div>
              <div
                class="stats"
                v-if="campaign_item.turned_on_at || campaign_item.paused_at"
              >
                <div
                  :class="['stat', show_stat === 'created' ? 'show' : '']"
                  style="flex-grow: 0"
                  @click="showStat('created')"
                >
                  <h6>Scheduled</h6>
                  <span class="number">{{
                    $filters.prettyNumber(campaign_item.scheduled_sms)
                  }}</span>
                </div>
                <div
                  :class="['stat', show_stat === 'sent' ? 'show' : '']"
                  style="flex-grow: 0"
                  @click="showStat('sent')"
                >
                  <h6>Sent</h6>
                  <span class="number">{{
                    $filters.prettyNumber(campaign_item.sent_sms)
                  }}</span>
                </div>
              </div>

              <SMSStats
                v-if="show_stat"
                :key="show_stat"
                :stat="show_stat"
                :campaignItemId="campaign_item.id"
              />

              <div v-if="!show_stat">
                <div
                  class="sms-setup"
                  v-if="
                    (!campaign_item.turned_on_at && !campaign_item.paused_at) ||
                    edit_sms
                  "
                >
                  <p>
                    Send this Webhook to the contacts based on the criteria set
                    above
                  </p>
                  <div class="row">
                    <div class="col-sm-6">
                      <form @submit.prevent>
                        <div class="form-group">
                          <label>Webhook post body:</label>
                          <textarea
                            class="form-control"
                            v-model="campaign_item.sms.body"
                            @change="smsBodyDidChange"
                          ></textarea>
                          <!-- <div :class="['small', campaign_item.sms.body.length <= 1000 ? 'text-muted' : 'text-danger']">Characters remaining: {{ 320 - campaign_item.sms.body.length }}</div> -->
                          <!-- <div class="small text-muted">If a Personalization Tag goes over the character limit, the SMS will break into multiple parts and count as multiple SMS sent.</div> -->
                        </div>
                        <div class="form-group">
                          <label>Webhook URL:</label>
                          <!-- <input class="form-control" v-model="hardURL"></input> -->
                          <input
                            type="text"
                            v-model="hardUrl"
                            class="form-control"
                            placeholder="enter your webhook url"
                          />
                          <!-- <div :class="['small', campaign_item.sms.body.length <= 1000 ? 'text-muted' : 'text-danger']">Characters remaining: {{ 320 - campaign_item.sms.body.length }}</div> -->
                          <!-- <div class="small text-muted">If a Personalization Tag goes over the character limit, the SMS will break into multiple parts and count as multiple SMS sent.</div> -->
                        </div>
                        <div class="form-group">
                          <button
                            type="button"
                            class="xpl-button xpl-button--primary"
                            :disabled="
                              !campaign_item.sms.body ||
                              !campaign_item.sms.body.length ||
                              campaign_item.sms.body.length > 320
                            "
                            @click="save"
                          >
                            Save
                          </button>
                        </div>
                      </form>
                    </div>
                    <div class="col-sm-6"></div>
                  </div>
                </div>
              </div>
              <div
                class="sms-setup"
                v-if="
                  (campaign_item.turned_on_at || campaign_item.paused_at) &&
                  !edit_sms
                "
              >
                <p>
                  Send this Webhook to the contacts based on the criteria set
                  above
                </p>
                <div class="alert alert-default">
                  <p class="jazz">
                    <span class="diffy">Webhook Post Body:</span>
                    {{ campaign_item.sms.body }}
                  </p>

                  <p class="jazz">
                    <span class="diffy">Webhook URL:</span> {{ hardUrl }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div
          class="card"
          v-if="
            campaign_item.type === 'sms' &&
            behaviorComplete &&
            campaign_item.name !== 'Webhook'
          "
        >
          <div class="card-body">
            <div class="title">
              <span :class="['step-number', smsComplete ? 'complete' : '']">
                <span v-if="!smsComplete">2</span>
                <ApolloIcon icon="check-2" v-if="smsComplete" :size="16" />
              </span>
              SMS Details
              <button
                style="margin-left: auto"
                class="xpl-button xpl-button--secondary"
                v-if="
                  (campaign_item.turned_on_at ||
                    campaign_item.paused_at ||
                    smsComplete) &&
                  campaign_item.sms.body &&
                  campaign_item.sms.body.length &&
                  !edit_sms &&
                  !hideButtons
                "
                @click="editSms"
              >
                Edit
              </button>
            </div>
            <div
              class="stats"
              v-if="
                campaign_item.turned_on_at ||
                (campaign_item.paused_at && smsComplete && !edit_sms)
              "
            >
              <div
                :class="['stat', show_stat === 'created' ? 'show' : '']"
                style="flex-grow: 0"
                @click="showStat('created')"
              >
                <h6>Scheduled</h6>
                <span class="number">{{
                  $filters.prettyNumber(campaign_item.scheduled_sms)
                }}</span>
              </div>
              <div
                :class="['stat', show_stat === 'sent' ? 'show' : '']"
                style="flex-grow: 0"
                @click="showStat('sent')"
              >
                <h6>Sent</h6>
                <span class="number">{{
                  $filters.prettyNumber(campaign_item.sent_sms)
                }}</span>
              </div>
            </div>

            <SMSStats
              v-if="show_stat"
              :key="show_stat"
              :stat="show_stat"
              :campaignItemId="campaign_item.id"
            />

            <div v-if="!show_stat">
              <div
                class="sms-setup"
                v-if="
                  (!campaign_item.turned_on_at &&
                    !campaign_item.paused_at &&
                    !smsComplete) ||
                  edit_sms
                "
              >
                <p>
                  Send this SMS to the contacts based on the criteria set above
                </p>
                <div class="row">
                  <div class="col-sm-6">
                    <form @submit.prevent>
                      <div class="form-group">
                        <label>Message you would like to send</label>
                        <textarea
                          class="form-control"
                          v-model="campaign_item.sms.body"
                          @change="smsBodyDidChange"
                        ></textarea>
                        <div
                          :class="[
                            'small',
                            campaign_item.sms.body.length <= 320
                              ? 'text-muted'
                              : 'text-danger',
                          ]"
                        >
                          Characters remaining:
                          {{ 320 - campaign_item.sms.body.length }}
                        </div>
                        <div class="small text-muted">
                          If a Personalization Tag goes over the character
                          limit, the SMS will break into multiple parts and
                          count as multiple SMS sent.
                        </div>
                      </div>
                      <div class="form-group">
                        <button
                          type="button"
                          class="xpl-button xpl-button--primary"
                          :disabled="
                            !campaign_item.sms.body ||
                            !campaign_item.sms.body.length ||
                            campaign_item.sms.body.length > 320
                          "
                          @click="save"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  </div>
                  <div class="col-sm-6">
                    <div
                      style="
                        margin-bottom: 0.5rem;
                        font-weight: 700;
                        font-size: 0.875rem;
                        line-height: 1rem;
                      "
                    >
                      Available Personalizations
                    </div>
                    <div class="personalizations-container">
                      <div
                        class="personalizations"
                        v-if="
                          $store.getters.contextAccount.active_vendors.indexOf(
                            'pike13'
                          ) > -1
                        "
                      >
                        <div class="personalization">
                          First Name
                          <a
                            href="#"
                            @click.prevent="
                              copyPersonalization('first_name', 'there')
                            "
                            >Copy</a
                          >
                        </div>
                        <div class="personalization">
                          Last Name
                          <a
                            href="#"
                            @click.prevent="
                              copyPersonalization('last_name', 'there')
                            "
                            >Copy</a
                          >
                        </div>
                        <div class="personalization">
                          Next Future Visit (e.g. Monday, June 8th)
                          <a
                            href="#"
                            @click.prevent="
                              copyPersonalization(
                                'direct_future_reservation',
                                'soon'
                              )
                            "
                            >Copy</a
                          >
                        </div>
                        <template
                          v-if="
                            $store.getters.contextAccount.franchise ||
                            $store.getters.contextAccount.family
                          "
                        >
                          <div
                            class="personalization"
                            v-for="merge_tag in $store.getters.contextAccount
                              .merge_tags"
                            :key="merge_tag.id"
                          >
                            {{ merge_tag.label }}
                            <a
                              href="#"
                              @click.prevent="
                                copyPersonalization(merge_tag.identifier, null)
                              "
                              >Copy</a
                            >
                          </div>
                        </template>
                      </div>
                      <div
                        class="personalizations"
                        v-if="
                          $store.getters.contextAccount.active_vendors.indexOf(
                            'pike13'
                          ) === -1
                        "
                      >
                        <div class="personalization">
                          First Name
                          <a
                            href="#"
                            @click.prevent="
                              copyPersonalization('first_name', 'there')
                            "
                            >Copy</a
                          >
                        </div>
                        <div class="personalization">
                          Last Name
                          <a
                            href="#"
                            @click.prevent="
                              copyPersonalization('last_name', 'there')
                            "
                            >Copy</a
                          >
                        </div>
                        <div
                          v-if="!$store.getters.isUIAVendor"
                          class="personalization"
                          data-test-last-instructor
                        >
                          Last Instructor
                          <a
                            href="#"
                            @click.prevent="
                              copyPersonalization('last_instructor')
                            "
                            >Copy</a
                          >
                        </div>
                        <div
                          v-if="!$store.getters.isUIAVendor"
                          class="personalization"
                          data-test-last-visit-date
                        >
                          Last visit date (e.g. May 7th)
                          <a
                            href="#"
                            @click.prevent="
                              copyPersonalization('last_visit_at')
                            "
                            >Copy</a
                          >
                        </div>
                        <template
                          v-if="
                            $store.getters.contextAccount.franchise ||
                            $store.getters.contextAccount.family ||
                            $store.getters.isUIAVendor
                          "
                        >
                          <div
                            class="personalization"
                            v-for="merge_tag in $store.getters.contextAccount
                              .merge_tags"
                            :key="merge_tag.id"
                          >
                            {{ merge_tag.label }}
                            <a
                              href="#"
                              @click.prevent="
                                copyPersonalization(merge_tag.identifier, null)
                              "
                              >Copy</a
                            >
                          </div>
                        </template>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div
                class="sms-setup"
                v-if="
                  (campaign_item.turned_on_at ||
                    campaign_item.paused_at ||
                    smsComplete) &&
                  !edit_sms
                "
              >
                <p>
                  Send this SMS to the contacts based on the criteria set above
                </p>
                <div class="alert alert-default">
                  {{ campaign_item.sms.body }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          :class="['card', 'pick-type', !behaviorComplete ? 'disabled' : '']"
          v-if="!campaign_item.type_id && campaign_item.type === 'email'"
        >
          <div class="card-body">
            <div class="title">
              <span class="step-number">2</span>
              Select the type of email you want to send
            </div>
            <div class="email-types">
              <div class="email-type" @click="selectMessageType('full')">
                <div class="illustration full-design"></div>
                <div>
                  <div class="name">Full Design with Drag and Drop</div>
                  (Fill it with brand colors, fonts, buttons and images)
                </div>
              </div>
              <div class="email-type" @click="selectMessageType('rich')">
                <div class="illustration rich-text"></div>
                <div>
                  <div class="name">Text Only</div>
                  (Something you would send a friend)
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          class="card email-details"
          v-if="campaign_item.type_id && campaign_item.type === 'email'"
        >
          <div class="card-header card-header-secondary card-header-merged">
            <div>
              Email Details
              <small class="text-muted" v-if="campaign_item.email"
                >Last updated
                {{ $filters.dateTime(campaign_item.email.updated_at) }}</small
              >
            </div>
            <div class="actions">
              <div class="dropdown" v-if="!campaign_item.turned_on_at">
                <button
                  type="button"
                  class="xpl-button xpl-button--secondary"
                  @click="email_options_menu = !email_options_menu"
                >
                  Options
                </button>
                <div
                  :class="[
                    'dropdown-menu',
                    'dropdown-menu-right',
                    email_options_menu ? 'show' : '',
                  ]"
                >
                  <a
                    href="#"
                    class="dropdown-item"
                    @click.prevent="show_template_modal = !show_template_modal"
                    >Save as Template</a
                  >
                  <a
                    href="#"
                    class="dropdown-item"
                    @click="startOver"
                    v-if="!hideButtons"
                    >Start Over</a
                  >
                </div>
              </div>
              <button
                type="button"
                class="xpl-button xpl-button--primary"
                @click="designEmail"
                v-if="!campaign_item.turned_on_at && !hideButtonContent"
              >
                Edit this Email
              </button>
              <button
                type="button"
                class="xpl-button xpl-button--secondary"
                v-if="campaign_item.turned_on_at && !hideButtonContent"
                @click="toggleCampaignItemState"
              >
                Pause and Edit
              </button>
            </div>
          </div>
          <div class="card-body">
            <div
              class="stats"
              v-if="
                campaign_item.email &&
                campaign_item.email.stats &&
                (campaign_item.turned_on_at || campaign_item.paused_at)
              "
            >
              <div
                :class="{ stat: true, show: show_stat === 'scheduled' }"
                @click.stop="showStat('scheduled')"
              >
                <h6>Scheduled</h6>
                <span class="number sent">{{
                  $filters.prettyNumber(campaign_item.scheduled_emails)
                }}</span>
              </div>
              <div
                :class="{ stat: true, show: show_stat === 'sent' }"
                @click.stop="showStat('sent')"
              >
                <h6>Sent</h6>
                <span class="number sent">{{
                  $filters.prettyNumber(campaign_item.email.stats.sent)
                }}</span>
              </div>
              <div
                :class="{ stat: true, show: show_stat === 'opened' }"
                @click.stop="showStat('opened')"
              >
                <h6>Opened</h6>
                <span class="number opened">{{
                  $filters.prettyPercentage(
                    campaign_item.email.stats.sent
                      ? campaign_item.email.stats.opened_unique /
                          campaign_item.email.stats.sent
                      : 0
                  )
                }}</span>
                <span class="sub-number">{{
                  $filters.prettyNumber(campaign_item.email.stats.opened_unique)
                }}</span>
              </div>
              <div
                :class="{ stat: true, show: show_stat === 'clicked' }"
                @click.stop="showStat('clicked')"
              >
                <h6>Clicked</h6>
                <span class="number clicked">{{
                  $filters.prettyPercentage(
                    campaign_item.email.stats.sent
                      ? campaign_item.email.stats.clicked_unique /
                          campaign_item.email.stats.sent
                      : 0
                  )
                }}</span>
                <span class="sub-number">{{
                  $filters.prettyNumber(
                    campaign_item.email.stats.clicked_unique
                  )
                }}</span>
              </div>
              <div
                :class="{ stat: true, show: show_stat === 'bounced' }"
                @click.stop="showStat('bounced')"
              >
                <h6>Bounces</h6>
                <span class="number bounced">{{
                  $filters.prettyPercentage(
                    campaign_item.email.stats.sent
                      ? campaign_item.email.stats.bounced /
                          campaign_item.email.stats.sent
                      : 0
                  )
                }}</span>
                <span class="sub-number">{{
                  $filters.prettyNumber(campaign_item.email.stats.bounced)
                }}</span>
              </div>
              <div
                :class="{ stat: true, show: show_stat === 'unsubscribed' }"
                @click.stop="showStat('unsubscribed')"
              >
                <h6>Unsubscribed</h6>
                <span class="number unsubscribed">{{
                  $filters.prettyPercentage(
                    campaign_item.email.stats.sent
                      ? campaign_item.email.stats.unsubscribed /
                          campaign_item.email.stats.sent
                      : 0
                  )
                }}</span>
                <span class="sub-number">{{
                  $filters.prettyNumber(campaign_item.email.stats.unsubscribed)
                }}</span>
              </div>
            </div>

            <EmailStat
              v-if="show_stat"
              :key="show_stat"
              :event="show_stat"
              :typeUuid="campaign_item.uuid"
              :campaignItemId="campaign_item.id"
            />

            <div v-if="!show_stat && campaign_item.email">
              <div class="row">
                <div class="col-md-2 label">Subject Line</div>
                <div class="col-md-10">
                  {{ campaign_item.email.subject }}
                  <div class="text-muted">
                    {{ campaign_item.email.pre_header }}
                  </div>
                </div>
              </div>
              <div class="row">
                <div class="col-md-2 label">From Info</div>
                <div class="col-md-10">
                  {{ campaign_item.email.from_name }}
                  <span class="text-muted"
                    >({{ campaign_item.email.from_address }})</span
                  >
                </div>
              </div>
            </div>
          </div>
        </div>
        <div
          class="preview"
          v-if="
            !show_stat &&
            campaign_item.type === 'email' &&
            campaign_item.type_id
          "
        >
          <div class="preview-header">
            <span>Email Preview</span>
            <div class="preview-types">
              <ApolloTabs v-model="previewMode">
                <ApolloTab target="desktop">
                  <ApolloIcon icon="monitor" :size="20" /> Desktop
                </ApolloTab>
                <ApolloTab target="mobile">
                  <ApolloIcon icon="mobile-2" :size="20" /> Mobile
                </ApolloTab>
              </ApolloTabs>
            </div>
            <div>
              <button
                type="button"
                class="xpl-button xpl-button--secondary"
                v-if="campaign_item.type_id"
                @click.stop="show_quick_send_modal = !show_quick_send_modal"
              >
                Quick Send
              </button>
              <button
                type="button"
                class="xpl-button xpl-button--secondary"
                v-if="campaign_item.type_id"
                @click="test_email = true"
              >
                Test Email
              </button>
            </div>
            <TestEmail
              v-if="test_email && campaign_item.type_id"
              :emailId="campaign_item.type_id"
            />
            <QuickSendModal
              v-if="show_quick_send_modal"
              :campaignItemId="campaign_item.id"
            />
          </div>
          <div class="">
            <div
              :class="{
                'preview-rendering': true,
                mobile: previewMode === 'mobile',
              }"
              v-html="preview_html"
            ></div>
            <div class="text-center" v-if="!preview_html">
              <BBLoader width="16px" height="16px" />
            </div>
          </div>
        </div>

        <div
          class="card"
          v-if="
            (campaign_item.turned_on_at ||
              campaign_item.paused_at ||
              taskComplete) &&
            (campaign_item.type === 'task' ||
              campaign_item.type === 'phone_call')
          "
        >
          <div
            :class="[
              'card-header',
              'card-header-merged',
              'card-header-white',
              !edit_task ? 'card-header-secondary' : '',
            ]"
          >
            <div class="title">
              <span class="step-number">2</span>
              Automated
              {{
                campaign_item.type === 'phone_call'
                  ? 'Phone Call Reminder'
                  : 'Task'
              }}
            </div>
            <button
              type="button"
              class="xpl-button xpl-button--secondary"
              @click="toggleCampaignItemState"
              v-if="campaign_item.turned_on_at && !hideButtons"
            >
              Pause and Edit
            </button>
            <button
              type="button"
              class="xpl-button xpl-button--secondary"
              v-if="
                (!campaign_item.paused_at &&
                  !campaign_item.turned_on_at &&
                  !edit_task) ||
                (taskComplete && campaign_item.paused_at && !edit_task) ||
                (hideButtonContent && !edit_task)
              "
              @click.prevent="editTask"
            >
              Edit
            </button>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click="save"
              v-if="edit_task"
              :disabled="!campaign_item.task.name"
            >
              Save
            </button>
          </div>
          <div class="card-body">
            <div
              class="stats"
              v-if="campaign_item.turned_on_at || campaign_item.paused_at"
            >
              <div
                :class="['stat', show_stat ? 'show' : '']"
                style="flex-grow: 0"
                @click="show_stat = !show_stat"
              >
                <h6>Active Tasks</h6>
                <span class="number">{{
                  $filters.prettyNumber(campaign_item.created_tasks)
                }}</span>
              </div>
            </div>
            <div class="" v-if="show_stat">
              <a href="#" class="go-back" @click.prevent="show_stat = false"
                ><ApolloIcon icon="chevron-left" /> Back to task</a
              >
              <div class="datatable">
                <div class="stats-header">
                  <h1>Tasks Created</h1>

                  <form @submit.prevent>
                    <div class="input-group">
                      <span class="input-group-addon">
                        <ApolloIcon icon="magnifier" :size="16" />
                      </span>
                      <input
                        type="search"
                        name="query"
                        v-model="query"
                        class="form-control"
                        placeholder="Search"
                      />
                    </div>
                  </form>
                </div>

                <table class="table bb-datatable">
                  <thead>
                    <tr>
                      <td></td>
                      <td>Name</td>
                      <td class="text-right">Due Date</td>
                      <td class="text-right">Created Date</td>
                      <td class="text-right">Task Status</td>
                      <td class="text-right"></td>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="contact in contacts.data" :key="contact.uuid">
                      <td style="cursor: initial"></td>
                      <td style="cursor: initial">
                        <router-link
                          :to="'/contacts/' + contact.uuid"
                          target="_blank"
                        >
                          {{
                            contact.first_name
                              ? contact.first_name + ' ' + contact.last_name
                              : contact.email
                          }}
                        </router-link>
                      </td>
                      <td style="cursor: initial" class="text-right">
                        {{ $filters.humanDate(contact.scheduled_at, false) }}
                      </td>
                      <td style="cursor: initial" class="text-right">
                        {{ $filters.humanDateTime(contact.created_at) }}
                      </td>
                      <td style="cursor: initial" class="text-right">
                        {{
                          contact.task_status === true
                            ? 'Complete'
                            : 'Incomplete'
                        }}
                      </td>
                      <td style="cursor: initial" class="text-right">
                        <a
                          href="#"
                          @click.prevent="
                            selectedContact = contact;
                            show_contact_activity = true;
                          "
                          >See Activity</a
                        >
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div class="pages">
                  <div class="pages-flip">
                    <div class="page-left" @click="previousPage()">
                      <ApolloIcon icon="arrow-left" />
                    </div>
                    <div class="page-right" @click="nextPage()">
                      <ApolloIcon icon="arrow-right" />
                    </div>
                  </div>
                  Page {{ contacts.current_page }} of {{ contacts.last_page }}
                </div>
              </div>
            </div>
            <form
              @submit.prevent
              v-if="
                (!show_stat && campaign_item.turned_on_at && !edit_task) ||
                (!edit_task && !show_stat)
              "
            >
              <div class="form-group">
                <label>Task Name</label>
                <div>{{ campaign_item.task.name }}</div>
              </div>

              <div class="form-group" v-if="campaign_item.task.note">
                <label>Task Note</label>
                <div v-html="campaign_item.task.note"></div>
              </div>

              <div class="form-group">
                <label>Task Assignment</label>
                <div
                  class="assigned"
                  style="cursor: initial"
                  v-if="!campaign_item.assigned_user"
                >
                  <span class="circle empty"></span>
                  <span>No assignment</span>
                </div>
                <div
                  class="assigned active"
                  style="cursor: initial"
                  v-if="campaign_item.assigned_user"
                >
                  <span
                    class="user-badge"
                    v-if="
                      campaign_item.assigned_user.first_name &&
                      campaign_item.assigned_user.last_name
                    "
                  >
                    {{ campaign_item.assigned_user.first_name.slice(0, 1)
                    }}{{ campaign_item.assigned_user.last_name.slice(0, 1) }}
                  </span>
                  <span class="user-badge" v-else>
                    {{ campaign_item.assigned_user.email.slice(0, 2) }}
                  </span>
                  <span>{{
                    campaign_item.assigned_user.first_name
                      ? campaign_item.assigned_user.first_name +
                        ' ' +
                        campaign_item.assigned_user.last_name
                      : campaign_item.assigned_user.email
                  }}</span>
                </div>
              </div>
            </form>
            <form @submit.prevent v-if="!show_task && edit_task">
              <div class="form-group" v-if="!hideButtons">
                <label>Task Name</label>
                <input
                  type="text"
                  v-model="campaign_item.task.name"
                  class="form-control"
                  placeholder="Task Name"
                  @change="taskDidChange"
                />
              </div>

              <div class="form-group" v-if="!hideButtons">
                <label>Task Note (optional)</label>
                <BBRichTextEditor
                  v-model="campaign_item.task.note"
                  placeholder="Add your content here..."
                  @change="taskDidChange"
                />
              </div>

              <div class="form-group">
                <label>Task Assignment (optional)</label>
                <div
                  class="assigned"
                  v-if="!campaign_item.assigned_user"
                  @click="task_assignment_modal = !task_assignment_modal"
                >
                  <span class="circle empty"></span>
                  <span>No assignment</span>
                </div>
                <div
                  class="assigned active"
                  v-if="campaign_item.assigned_user"
                  @click="task_assignment_modal = !task_assignment_modal"
                >
                  <span
                    class="user-badge"
                    v-if="
                      campaign_item.assigned_user.first_name &&
                      campaign_item.assigned_user.last_name
                    "
                  >
                    {{ campaign_item.assigned_user.first_name.slice(0, 1)
                    }}{{ campaign_item.assigned_user.last_name.slice(0, 1) }}
                  </span>
                  <span class="user-badge" v-else>
                    {{ campaign_item.assigned_user.email.slice(0, 2) }}
                  </span>
                  <span>{{
                    campaign_item.assigned_user.first_name
                      ? campaign_item.assigned_user.first_name +
                        ' ' +
                        campaign_item.assigned_user.last_name
                      : campaign_item.assigned_user.email
                  }}</span>
                  <ApolloIcon
                    icon="xmark"
                    :size="16"
                    @click.stop="removeAssigned"
                  />
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
      <TemplateSelection
        :campaignItem="campaign_item"
        :type="emailType"
        v-if="emailType && show_template_selection_modal"
      />
      <TemplateModal
        v-if="show_template_modal && campaign_item.email"
        :emailId="campaign_item.email.id"
        :email="campaign_item.email"
      />
      <TaskAssignModal
        v-if="task_assignment_modal"
        :type="campaign_item.type"
        :assignedUser="campaign_item.assigned_user"
      />
      <ContactActivity
        v-if="show_contact_activity"
        :campaign="campaign"
        :contact="selectedContact"
      />
      <div class="bottom-details">
        <div v-if="!edit_email" class="card">
          <div class="card-header card-header-merged card-header-secondary">
            Campaign Item Details
          </div>
          <div class="card-body">
            <div>
              This Campaign Item was created on
              {{ $filters.humanDateTime(campaign_item.created_at) }}
              <span v-if="campaign_item.turned_on_at"
                >and was started on
                {{ $filters.humanDateTime(campaign_item.turned_on_at) }}.</span
              >
              <span v-if="campaign_item.paused_at"
                >and was paused on
                {{ $filters.humanDateTime(campaign_item.paused_at) }}.</span
              >
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import { cloneDeep } from 'lodash';
import EditEmail from '@/components/ScheduledItems/EditEmail.vue';
import TestEmail from '@/components/ScheduledItems/TestEmail.vue';
import QuickSendModal from '@/components/ScheduledItems/QuickSendModal.vue';
import TemplateModal from '@/components/ScheduledItems/TemplateModal.vue';
import EmailStat from '@/components/ScheduledItems/EmailStats/EmailStat.vue';
import TemplateSelection from './TemplateSelection.vue';
import TaskAssignModal from './TaskAssignModal.vue';
import ContactActivity from './ContactActivity.vue';
import CampaignItemIsLive from './CampaignItemIsLive.vue';
import CampaignItemIsPaused from './CampaignItemIsPaused.vue';
import CampaignItemSetup from './CampaignItemSetup.vue';
import TagAction from './TagAction.vue';
import SMSStats from './SMSStats.vue';
import CampaignItemsList from './CampaignItemsList.vue';

export default {
  props: ['uuid', 'campaignItems', 'campaign_id'],
  components: {
    TemplateSelection,
    EditEmail,
    TestEmail,
    QuickSendModal,
    EmailStat,
    TemplateModal,
    TaskAssignModal,
    ContactActivity,
    CampaignItemIsLive,
    CampaignItemIsPaused,
    CampaignItemSetup,
    TagAction,
    SMSStats,
    CampaignItemsList,
  },
  data() {
    return {
      show_quick_send_modal: false,
      email_options_menu: false,
      test_email: false,
      edit_email: false,
      edit_task: false,
      edit_behavior: false,
      behavior_sidebar: false,
      show_task: false,
      options_menu: false,
      campaign: null,
      campaign_item: null,
      emailType: null,
      show_template_selection_modal: false,
      show_template_modal: false,
      show_stat: false,
      previewMode: 'desktop',
      preview_html: null,
      task_assignment_modal: false,
      contacts: [],
      selectedContact: null,
      show_contact_activity: false,
      query: '',
      task_complete: false,
      tag_complete: false,
      sms_complete: false,
      edit_tags: false,
      edit_sms: false,
      mtActionTag: {
        id: 66556,
        uuid: 'df35aaad-ef08-49e7-9823-c281a4caec40',
        type: 'brandbot',
        name: 'Pure Barre Irvine Monthly Unlimited',
        value: null,
        metadata: null,
        created_at: '2021-03-05 20:12:17',
        updated_at: '2021-03-05 20:12:17',
      },
      hardUrl: 'www.speedyoga.com',
      campaign_items: [],
      loading_items: true,
      selected_item_uuid: this.uuid,
      item_name_edit: false,
      campaign_item_edit_status: false,
      hover_edit: false,
    };
  },
  mounted() {
    EventBus.$on('quick_send.close', () => {
      this.show_quick_send_modal = false;
    });

    EventBus.$on('sms_stat.close', () => {
      this.show_stat = null;
    });

    EventBus.$on('scheduled_email.test_email.close', () => {
      this.test_email = false;
    });

    EventBus.$on('scheduled_email.template.close', () => {
      this.show_template_modal = false;
    });

    EventBus.$on('campaign_item.template.close', () => {
      this.emailType = null;
      this.show_template_selection_modal = false;
    });

    EventBus.$on('campaign_item.template.selected', (email) => {
      this.show_template_selection_modal = false;
      this.emailType = null;
      this.campaign_item.type_id = email.id;
      this.campaign_item.email = email;
      this.edit_email = true;
      this.campaign_item_edit_status = true;
    });

    EventBus.$on('scheduled_item.email.edit.close', () => {
      this.edit_email = false;
      this.fetchCampaignItem();
      this.fetchEmailPreview();
      this.emailPerformance();
    });

    EventBus.$on('task.assign_modal.close', () => {
      this.task_assignment_modal = false;
    });

    EventBus.$on('task.assign_modal.choose', (assignedUser) => {
      this.campaign_item.assigned_user = assignedUser;
      this.campaign_item_edit_status = true;
    });

    EventBus.$on('contact_activity.sidebar.close', () => {
      this.show_contact_activity = false;
    });

    EventBus.$on('scheduled_email.stats.close', () => {
      this.show_stat = false;
    });

    EventBus.$on('campaign_item.refresh', async (payload) => {
      if (payload) {
        this.campaign_item.time_rule.choice = payload.choice;
        this.campaign_item.time_rule.relative = payload.relative;
        this.campaign_item.time_rule.relative_count = payload.relative_count;
        this.campaign_item.behavior_rule.rule = payload.rule;
      } else {
        const previousRule = this.campaign_item?.behavior_rule?.rule;
        const hadRule = Array.isArray(previousRule) && previousRule.length > 0;
        const ruleSnapshot = hadRule ? cloneDeep(previousRule) : null;
        await this.fetchCampaignItem();
        const choice = this.campaign_item?.time_rule?.choice;
        const behaviorRule = this.campaign_item?.behavior_rule;
        const fetchedRule = behaviorRule?.rule;
        const fetchMissingRule =
          !Array.isArray(fetchedRule) || fetchedRule.length === 0;
        if (
          ruleSnapshot &&
          fetchMissingRule &&
          behaviorRule &&
          (choice === 'behavior' || choice === 'both')
        ) {
          this.campaign_item.behavior_rule = {
            ...this.campaign_item.behavior_rule,
            rule: ruleSnapshot,
          };
        }
      }
    });

    EventBus.$on('campaign_item.pause', () => {
      this.toggleCampaignItemState();
    });

    EventBus.$on('campaign_item.start', () => {
      this.toggleCampaignItemState();
    });

    EventBus.$on('campaign_item.save', () => {
      this.save();
    });

    EventBus.$on('tag_action.close', () => {
      this.fetchCampaignItem();
      this.edit_tags = false;
    });
    EventBus.$on('campaign_items_list.refresh', () => {
      this.fetchCampaignItems(this.campaign.id);
    });
    EventBus.$on('campaign_item.toggle', (payload) => {
      this.edit_email = false;
      this.edit_task = false;
      this.edit_behavior = false;
      this.edit_tags = false;
      this.edit_sms = false;
      api
        .getCampaignItem(payload.uuid)
        .then((response) => {
          this.campaign_item = response.campaign_item;
          this.campaign = response.campaign;
          this.selected_item_uuid = payload.uuid;
          this.item_name_edit = false;
          if (
            response.campaign_item.type !== 'email' &&
            response.campaign_item.task &&
            response.campaign_item.task.name
          ) {
            this.task_complete = true;
          }
          if (
            response.campaign_item &&
            response.campaign_item.type === 'email' &&
            response.campaign_item.type_id
          ) {
            this.fetchEmailPreview();
            this.emailPerformance();
          }

          if (
            response.campaign_item &&
            (response.campaign_item.type === 'task' ||
              response.campaign_item.type === 'phone_call') &&
            response.campaign_item.type_id
          ) {
            this.fetchContactsCreatedTask();
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    });
    EventBus.$on('campaign_item.edit_status.true', () => {
      this.campaign_item_edit_status = true;
    });
    EventBus.$on('campaign_item.edit_status.false', () => {
      this.campaign_item_edit_status = false;
    });
    EventBus.$on('uia.condition.selection', (payload) => {
      this.campaign_item.behavior_rule.rule = payload;
    });
  },
  created() {
    this.fetchCampaignItem();
    if (this.campaignItems?.length) {
      this.campaign_items = this.campaignItems;
    } else if (this.campaign_id) {
      this.fetchCampaignItems(this.campaign_id);
    }
    if (!this.$store.getters.contextAccount.did_setup_brand) {
      this.$router.push('/quick-brand');
    }
  },
  beforeUnmount() {
    EventBus.$off('quick_send.close');
    EventBus.$off('campaign_item.save');
    EventBus.$off('scheduled_email.test_email.close');
    EventBus.$off('campaign_item.template.close');
    EventBus.$off('campaign_item.template.selected');
    EventBus.$off('scheduled_email.template.close');
    EventBus.$off('scheduled_item.email.edit.close');
    EventBus.$off('task.assign_modal.close');
    EventBus.$off('task.assign_modal.choose');
    EventBus.$off('contact_activity.sidebar.close');
    EventBus.$off('scheduled_email.stats.close');
    EventBus.$off('campaign_item.refresh');
    EventBus.$off('campaign_item.pause');
    EventBus.$off('campaign_item.start');
    EventBus.$off('tag_action.close');
    EventBus.$off('sms_stat.close');
    EventBus.$off('campaign_items_list.refresh');
    EventBus.$off('campaign_item.toggle');
    EventBus.$off('campaign_item.edit_status');
    EventBus.$off('uia.condition.selection');
  },
  watch: {
    // smsBody(to, from) {
    //   if(to !== undefined && from !== undefined) {
    //     EventBus.$emit('campaign_item.edit_status.true');
    //     this.edit_sms = true;
    //   }
    // }
  },
  computed: {
    //      smsBody() { return this.campaign_item?.sms?.body },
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
      const syncType = this.campaign?.sync_type;
      const isSyncLock = syncType === 'sync_lock';
      if (syncType && (isSyncLock || syncType === 'rules_only')) {
        return true;
      }

      if (syncType && syncType === 'sync_unlock') {
        return false;
      }

      return false;
    },
    isHqSyncLabel() {
      const syncType = this.campaign?.sync_type;
      return (
        ['sync_unlock', 'sync_lock'].includes(syncType) ||
        syncType === 'rules_only'
      );
    },
    hideButtonContent() {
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
    behaviorComplete() {
      if (!this.campaign_item) {
        return false;
      }

      return (
        (this.campaign_item.time_rule.choice !== null ||
          (this.campaign_item.behavior_rule.rule &&
            this.campaign_item.behavior_rule.rule.length)) &&
        this.campaign_item.updated_at > this.campaign_item.created_at
      );
    },
    emailComplete() {
      if (!this.campaign_item || !this.campaign_item.email) {
        return false;
      }

      return (
        this.campaign_item.type === 'email' &&
        this.campaign_item.type_id &&
        this.campaign_item.email.subject &&
        this.campaign_item.email.from_name &&
        this.campaign_item.email.replyto_address
      );
    },
    taskComplete() {
      if (
        this.campaign_item &&
        (this.campaign_item.type === 'task' ||
          this.campaign_item.type === 'phone_call')
      ) {
        return (
          this.campaign_item.task.name &&
          this.campaign_item.updated_at > this.campaign_item.created_at &&
          this.task_complete
        );
      }

      return false;
    },
    tagComplete() {
      if (this.campaign_item && this.campaign_item.type === 'tag') {
        return (
          this.campaign_item.updated_at > this.campaign_item.created_at &&
          this.campaign_item.tags &&
          this.campaign_item.tags.tags &&
          this.campaign_item.tags.tags.length &&
          this.campaign_item.tags.action
        );
      }

      return false;
    },
    MTtagComplete() {
      if (this.campaign_item && this.campaign_item.type === 'tag') {
        return (
          this.campaign_item.updated_at > this.campaign_item.created_at &&
          this.mtActionTag &&
          this.campaign_item.tags.action
        );
      }

      return false;
    },
    smsComplete() {
      if (this.campaign_item && this.campaign_item.type === 'sms') {
        return (
          this.campaign_item.updated_at > this.campaign_item.created_at &&
          this.campaign_item.sms.body &&
          this.campaign_item.sms.body.length
        );
      }

      return false;
    },
  },
  methods: {
    smsBodyDidChange(evt) {
      this.edit_sms = true;
      this.campaign_item_edit_status = true;
      //force focus text area due to vue's blinky lifecycle
      try {
        const textareaDataV = Object.values(evt.target.attributes)
          .map((x) => x.localName)
          .filter((x) => x.startsWith('data-v'))[0];
        setTimeout(function () {
          document.querySelector('textarea[' + textareaDataV + ']')?.focus();
        }, 100);
      } catch (e) {
        console.error(e);
      }
    },
    taskDidChange() {
      this.edit_task = true;
      this.campaign_item_edit_status = true;
    },
    copyPersonalization(personalization, fallback = 'Fallback') {
      let personalizationString = `[%${personalization} | ${fallback}%]`;
      if (!fallback || !fallback.length) {
        personalizationString = `[%${personalization}%]`;
      }
      this.$copyText(`${personalizationString}`).then(
        () => {
          this.$message({ type: 'success', message: 'Copied!' });
        },
        () => {
          this.$message({
            type: 'error',
            message: 'Something wrong happened while trying to copy...',
          });
        }
      );
    },
    editTags() {
      if (this.campaign_item.turned_on_at) {
        this.$message({
          type: 'error',
          message: 'Please pause this item before making any edits.',
        });
        return;
      }
      //this.campaign_item_edit_status = true;
      this.edit_tags = !this.edit_tags;
    },
    editSms() {
      if (this.campaign_item.turned_on_at) {
        this.$message({
          type: 'error',
          message: 'Please pause this item before making any edits.',
        });
        return;
      }
      //this.campaign_item_edit_status = true;
      this.edit_sms = !this.edit_sms;
    },
    selectTagAction(action) {
      this.edit_tags = true;
      this.campaign_item.tags.action = action;
    },
    async fetchCampaignItem() {
      try {
        const response = await api.getCampaignItem(this.uuid);
        this.campaign_item = response.campaign_item;
        this.campaign = response.campaign;
        if (
          response.campaign_item.type !== 'email' &&
          response.campaign_item.task &&
          response.campaign_item.task.name
        ) {
          this.task_complete = true;
        }
        if (
          response.campaign_item &&
          response.campaign_item.type === 'email' &&
          response.campaign_item.type_id
        ) {
          this.fetchEmailPreview();
          this.emailPerformance();
        }

        if (
          response.campaign_item &&
          (response.campaign_item.type === 'task' ||
            response.campaign_item.type === 'phone_call') &&
          response.campaign_item.type_id
        ) {
          this.fetchContactsCreatedTask();
        }
        if (!this.campaign_id) {
          this.fetchCampaignItems(response.campaign.id);
        }
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    startOver() {
      const payload = {
        type_id: null,
      };

      api
        .updateCampaignItem(this.campaign_item.id, payload)
        .then((response) => {
          this.$message({
            type: 'success',
            message: 'You have started your auto-email over.',
          });
          this.campaign_item = response.campaign_item;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    showStat(stat) {
      if (this.show_stat !== stat) {
        this.show_stat = stat;
      } else {
        this.show_stat = false;
      }
    },
    removeAssigned() {
      this.campaign_item.assigned_user = null;
    },
    fetchContactsCreatedTask(page = 0) {
      api
        .contactsCreatedTask(this.campaign_item.id, page)
        .then((response) => {
          this.contacts = response.contacts;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    previousPage() {
      if (this.contacts.current_page === 1) {
        return;
      }

      if (!this.contacts.prev_page_url) {
        return;
      }

      const page = this.contacts.prev_page_url.split('=')[1];
      this.fetchContactsCreatedTask(page);
    },
    nextPage() {
      if (this.contacts.current_page === this.contacts.last_page) {
        return;
      }

      if (!this.contacts.next_page_url) {
        return;
      }

      const page = this.contacts.next_page_url.split('=')[1];
      this.fetchContactsCreatedTask(page);
    },
    copyCampaignItem() {
      api
        .copyCampaignItem(this.campaign_item.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.$router.push(`/campaigns/${this.campaign.uuid}`);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    deleteCampaignItem() {
      // eslint-disable-next-line
      if (!confirm('Are you sure you want to delete this campaign item?')) {
        return;
      }

      api
        .deleteCampaignItem(this.campaign_item.id)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.$router.push(`/campaigns/${this.campaign.uuid}`);
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    toggleCampaignItemState() {
      if (!this.campaign_item) {
        return;
      }

      let payload;
      if (this.campaign_item.turned_on_at) {
        payload = {
          pause: true,
        };
      } else {
        payload = {
          turn_on: true,
        };
      }

      api
        .updateCampaignItem(this.campaign_item.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.campaign_item.turned_on_at = response.campaign_item.turned_on_at;
          this.campaign_item.paused_at = response.campaign_item.paused_at;
          this.campaign_item.updated_at = response.campaign_item.updated_at;

          if (payload.turn_on) {
            // eslint-disable-next-line no-undef
            analytics.track('Set an Automation Item live', {
              'Automation ID': this.campaign.id,
              'Automation Name': this.campaign.name,
              'Automation Item Name': response.campaign_item.name,
            });
          }

          if (payload.pause) {
            // eslint-disable-next-line no-undef
            analytics.track('Paused an Automation Item', {
              'Automation ID': this.campaign.id,
              'Automation Name': this.campaign.name,
              'Automation Item Name': response.campaign_item.name,
            });
          }
          EventBus.$emit('campaign_items_list.refresh');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    selectMessageType(type) {
      this.emailType = type;
      this.show_template_selection_modal = true;
    },
    saveBehavior() {
      const payload = {
        choice: this.campaign_item.time_rule.choice,
        relative: this.campaign_item.time_rule.relative,
        relative_count: this.campaign_item.time_rule.relative_count,
      };

      api
        .updateCampaignItem(this.campaign_item.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.edit_task = false;
          this.edit_behavior = false;
          this.campaign_item.updated_at = response.campaign_item.updated_at;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    updateName() {
      const payload = {
        name: this.campaign_item.name,
      };

      api
        .updateCampaignItem(this.campaign_item.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchCampaignItems(this.campaign.id);
          this.item_name_edit = false;
          this.campaign_item_edit_status = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    save() {
      let payload;
      if (this.campaign_item.type === 'email') {
        payload = {
          choice: this.campaign_item.time_rule.choice,
          relative: this.campaign_item.time_rule.relative,
          relative_count: this.campaign_item.time_rule.relative_count,
        };
      }

      if (
        this.campaign_item.type === 'task' ||
        this.campaign_item.type === 'phone_call' ||
        this.campaign_item.type === 'tag'
      ) {
        const assignedUserId = this.campaign_item.assigned_user;

        payload = {
          choice: this.campaign_item.time_rule.choice,
          relative: this.campaign_item.time_rule.relative,
          relative_count: this.campaign_item.time_rule.relative_count,
          action: `new_${this.campaign_item.type}`,
          task_name: this.campaign_item.task.name,
          task_note: this.campaign_item.task.note,
          assigned_user_id: assignedUserId,
        };
      }

      if (this.campaign_item.type === 'sms') {
        payload = {
          choice: this.campaign_item.time_rule.choice,
          relative: this.campaign_item.time_rule.relative,
          relative_count: this.campaign_item.time_rule.relative_count,
          sms_body: this.campaign_item.sms.body,
        };
      }

      api
        .updateCampaignItem(this.campaign_item.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          if (this.campaign_item.type === 'email' && response.email) {
            this.campaign_item.type_id = response.email.id;
          }

          if (
            this.campaign_item.type === 'task' ||
            this.campaign_item.type === 'phone_call'
          ) {
            this.task_complete = true;
          }

          if (this.campaign_item.type === 'sms') {
            this.sms_complete = true;
            this.edit_sms = false;
          }

          this.edit_task = false;
          this.edit_behavior = false;
          this.campaign_item.updated_at = response.campaign_item.updated_at;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
      this.campaign_item_edit_status = false;
    },
    fetchEmailPreview() {
      if (!this.campaign_item.type_id) {
        return;
      }

      this.preview_html = null;
      api
        .getEmailPreview(this.campaign_item.type_id)
        .then((response) => {
          this.preview_html = response.html;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    emailPerformance() {
      if (this.campaign_item.type === 'email') {
        api
          .emailPerformance(this.campaign_item.uuid)
          .then((response) => {
            this.campaign_item.email = {
              ...this.campaign_item.email,
              stats: response.stats,
            };
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }
    },
    designEmail() {
      this.edit_email = true;
    },
    editBehavior() {
      if (
        this.campaign_item.behavior_rule.rule &&
        this.campaign_item.behavior_rule.rule.length &&
        this.campaign_item.behavior_rule.rule[0].condition.quick
      ) {
        this.selectedOption = this.currentEnrollmentRule.condition.uuid;
      } else {
        this.conditions_sidebar = true;
      }
    },
    async fetchCampaignItems(id) {
      try {
        const response = await api.getCampaignItems(id);
        this.campaign_items = response.campaign_items;
        this.loading_items = false;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    editTask() {
      this.edit_task = !this.edit_task;
      //this.campaign_item_edit_status = true;
    },
  },
};
</script>

<style lang="scss" scoped>
.campaign-item-container {
  margin: auto;
  padding-top: 2.375rem;
  padding-left: 8rem;
  padding-right: 8rem;
  padding-bottom: 2.375rem;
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
  font-weight: 700;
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

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 1.5rem;
  margin-bottom: 2.375rem;
}

.header input {
  font-size: 1.625rem;
  color: #1d364b;
  background-color: transparent;
  outline: 0;
  border: none;
  width: 45rem;
  padding: 0;
}

.header .actions {
  display: flex;
}

.header .actions .btn:first-child {
  margin-right: 0.5rem;
}

.campaign-item-inner .step {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  font-size: 1rem;
  color: #60676e;
  margin-top: 2rem;
}

.campaign-item-inner .step:first-child {
  margin-top: 0;
}

.campaign-item-inner .step .step-number {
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

.campaign-item-inner .step.active .step-number {
  background-color: #43a2e0;
}

.campaign-item-inner .step.complete .step-number {
  background-color: #00dd8c;
}

.campaign-item-inner .card {
  margin-top: 2rem;
}

.card-body .choices {
  margin-top: 1.5rem;
  margin-bottom: 1.5rem;
}

.card-body .choices .choice {
  display: flex;
  margin-bottom: 1.5rem;
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.25;
  color: #1d364b;
}

.card-body .choices .choice .small {
  max-width: 36rem;
  margin-top: 6px;
}

.card-body .choices .choice .icon {
  line-height: 1.25;
  font-size: 1rem;
  margin-right: 0.875rem;
}

.card-body .choices .choice .label {
  cursor: pointer;
}

.options-inner {
  margin-bottom: 2rem;
}

.options-inner input[type='number'] {
  width: 4rem;
  display: inline-block;
}

.email-types,
.tag-types {
  padding-left: 2.5rem;
  margin-top: 1rem;
}

.email-types .email-type,
.tag-types .tag-type {
  padding: 0.75rem;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  margin-bottom: 0.5rem;
  border-radius: 6px;
  font-size: 0.875rem;
  line-height: 1.43;
  background-color: rgb(255, 255, 255);
  border: solid 1px rgb(217, 231, 240);
  color: rgb(139, 155, 172);
  font-style: italic;
}

.email-types .email-type .name,
.tag-types .tag-type .name {
  color: rgb(29, 54, 75);
}

.email-types .email-type:last-child,
.tag-types .tag-type:last-child {
  margin-bottom: 0;
}

.email-types .email-type:hover,
.email-types .email-type.active,
.tag-types .tag-type:hover,
.tag-types .tag-type.active {
  cursor: pointer;
  // box-shadow: 0 2px 4px 0 rgb(217, 231, 240);
  background-color: rgb(255, 255, 255);
  border: solid 1px rgb(53, 186, 255);
}

.email-types .email-type .illustration,
.tag-types .tag-type .illustration {
  flex-shrink: 0;
  flex-grow: 0;
  display: inline-block;
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  width: 2.5rem;
  height: 2.5rem;
  margin-right: 1rem;
  transition: all 150ms ease-in-out;
  border-radius: 6px;
  background-color: rgb(239, 246, 253);
}

.email-types .email-type .illustration.full-design {
  background-image: url('https://assets.brandbot.com/public/scheduled-emails/full-design-default.svg');
}

.email-types .email-type:hover .illustration.full-design,
.email-types .email-type.active .illustration.full-design {
  background-image: url('https://assets.brandbot.com/public/scheduled-emails/full-design-hover.svg');
}

.email-types .email-type .illustration.rich-text {
  background-image: url('https://assets.brandbot.com/public/scheduled-emails/rich-text-default.svg');
}

.email-types .email-type:hover .illustration.rich-text,
.email-types .email-type.active .illustration.rich-text {
  background-image: url('https://assets.brandbot.com/public/scheduled-emails/rich-text-hover.svg');
}

.tag-types .tag-type .illustration.tag {
  background-size: 70%;
  background-image: url('https://assets.brandbot.com/public/icons/campaigns/tag.svg');
}

.tag-types .tag-type:hover .illustration.tag {
  background-size: 70%;
  background-image: url('https://assets.brandbot.com/public/icons/campaigns/tag.svg');
}

.tag-types .tag-type .illustration.untag {
  background-size: 70%;
  background-image: url('https://assets.brandbot.com/public/icons/campaigns/untag.svg');
}

.tag-types .tag-type:hover .illustration.untag {
  background-size: 70%;
  background-image: url('https://assets.brandbot.com/public/icons/campaigns/untag.svg');
}

.tag-types .tag-type .illustration.untagy {
  background-size: 70%;
  background-image: url('https://assets.brandbot.com/public/icons/campaign-items/condition_icons_expanded.svg');
}

.tag-types .tag-type:hover .illustration.untagy {
  background-size: 70%;
  background-image: url('https://assets.brandbot.com/public/icons/campaign-items/condition_icons_expanded.svg');
}

.card-header-secondary small {
  margin-left: 1rem;
}

.card .row {
  line-height: 1.25rem;
  color: rgb(29, 54, 75);
  margin-top: 1rem;
  font-size: 0.875rem;
}

.card .row:first-child {
  margin-top: 0;
}

.card .label {
  font-weight: 700;
}

.card {
  flex-shrink: 0;
  flex-grow: 0;
}

.card:first-child .card-body {
  padding-bottom: 2rem;
}

.preview {
  border: solid 1px rgb(217, 231, 240);
  border-top: none;
  padding: 1rem;
  background-color: rgb(247, 248, 249);
  width: 100%;
  flex-grow: 0;
  flex-shrink: 0;
}

.preview-header {
  margin-top: -1rem;
  margin-left: -1rem;
  width: calc(100% + 2rem);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: white;
  padding-left: 1.25rem;
  padding-right: 1.25rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: rgb(29, 54, 75);
}

.preview-types .icon {
  cursor: pointer;
  margin-right: 1rem;
}

.preview-types .icon:last-child {
  margin-right: 0;
}

.preview-rendering {
  width: 100%;
  max-width: 100%;
  margin-right: auto;
  margin-left: auto;
  transition: all 300ms ease-in-out;
  pointer-events: none;
}

.preview-rendering.mobile {
  width: 320px;
}

.card.ready {
  border-radius: 0;
  // box-shadow: 0 1px 0 0 rgba(217, 231, 240, 0.5);
  border: solid 1px var(--xpl-color-gray-400);
  margin-bottom: 2rem;
}

.card.ready .card-body {
  border: 0;
  padding: 1rem;
  width: 100%;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  flex-direction: row;
}

.card.ready .card-body h6 {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.5rem;
  color: #1d364b;
}

.card.ready .card-body p {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.125rem;
}

.card.ready .card-body .button {
  margin-left: auto;
}

.card.ready :deep(xpl-icon) {
  margin-right: 1rem;
}

.stats {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  margin-bottom: 2rem;
  margin-left: -1.5rem;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  padding-bottom: 1rem;
  width: calc(100% + 3rem);
  border-bottom: solid 1px rgb(236, 236, 236);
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

.stats .stat .number.sent {
  color: #084e8a;
}
.stats .stat .number.delivered {
  color: #00848e;
}
.stats .stat .number.opened {
  color: #6923f4;
}
.stats .stat .number.clicked {
  color: #5c6ac4;
}
.stats .stat .number.bounced {
  color: #f49342;
}
.stats .stat .number.unsubscribed {
  color: #ec6b6b;
}

.stats .stat .sub-number {
  margin-top: 0.375rem;
  font-size: 0.75rem;
  color: #212b36;
  text-align: center;
}

.card .actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card .actions .dropdown {
  margin-right: 0.5rem;
}

.edit-email {
  position: absolute;
  width: 100%;
  top: 0;
  left: 0;
  z-index: 1100;
  background: whitesmoke;
  padding-top: 3rem;
}

.card.set-live .card-body {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  padding-top: 1.5rem;
  padding-bottom: 1.5rem;
}

.card.set-live .card-body button {
  margin-top: 0.875rem;
}

.assigned {
  width: 100%;
  flex-shrink: 0;
  flex-grow: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: rgb(97, 112, 128);
}

.circle {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 99rem;
  margin-right: 0.75rem;
}

.assigned span {
  margin-right: 0.75rem;
}

.assigned :deep(xpl-icon[icon='xmark']) {
  cursor: pointer;
  opacity: 0;
  margin-left: auto;
  transition: all 300ms ease-in-out;
}

.assigned:hover :deep(xpl-icon[icon='xmark']) {
  opacity: 1;
}

.assigned.active {
  color: #2e4457;
}

.empty {
  border: 1px dashed #b7bfc6;
}

.full {
  border: 1px solid #b7bfc6;
}

.rule-bg {
  margin-top: 1rem;
  position: relative;
  background-color: #f2fafe;
  padding: 0.75rem;
  padding-bottom: 0;
  border-radius: 6px;
  width: 28rem;
}

.stats-header {
  display: flex;
  justify-content: space-between;
}

h1 {
  font-size: 1.25rem;
  color: rgb(33, 43, 54);
}

.datatable {
  margin-top: 2rem;
}

.card {
  border: none;
  background-color: rgb(255, 255, 255);
  // box-shadow: 0 4px 4px 0 rgba(97, 112, 128, 0.05);
}

.card-body .title {
  display: flex;
  justify-content: flex-start;
  align-items: center;
}

.step-number {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 99rem;
  background-color: var(--xpl-color-secondary-lm);
  margin-right: 1rem;
  color: white;
  font-size: 0.75rem;
}

.card.pick-type.disabled {
  pointer-events: none;
  opacity: 0.5;
}

.title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 700;
  color: #1d364b;
  line-height: 1.5rem;
  font-size: 1rem;
  margin-bottom: 0.25rem;
}

.step-number {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 99rem;
  background-color: var(--xpl-color-secondary-lm);
  margin-right: 1rem;
  color: white;
  font-size: 0.75rem;
}

.step-number.complete {
  background-color: white;
  border: 2px solid var(--xpl-color-secondary-lm);
  color: var(--xpl-color-secondary-lm);
}

.card {
  border: none;
  background-color: rgb(255, 255, 255);
  // box-shadow: 0 4px 4px 0 rgba(97, 112, 128, 0.05);
}

.card-header.card-header-merged {
  height: auto;
  padding-left: 1.5rem;
  padding-top: 1.25rem;
  padding-bottom: 1.25rem;
  padding-right: 1.5rem;
}

.card.email-details {
  box-shadow: none;
  border-radius: 0;
  border-top-right-radius: 6px;
  border-top-left-radius: 6px;
  border: solid 1px rgb(217, 231, 240);
}

.btn-back {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  color: rgb(105, 139, 156);
  font-size: 0.75rem;
  margin-bottom: 1.5rem;
}

.tags {
  margin-top: 1rem;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  align-items: center;
}

.tags .tag {
  flex-grow: 0;
  flex-shrink: 0;
  background-color: var(--xpl-color-gray-400);
  color: #2e4457;
  border-radius: 6px;
  position: relative;
  display: inline-block;
  padding: 0.5rem 0.75rem;
  margin-right: 0.5rem;
  line-height: 1;
  margin-bottom: 0.5rem;
  white-space: nowrap;
  overflow: hidden;
  max-width: 100%;
  text-overflow: ellipsis;
  font-size: 0.75rem;
  font-weight: 700;
  text-align: center;
  opacity: 0.8;
}

.tags .tag:last-child {
  margin-right: 0;
}

.sms-setup {
  padding-left: 2.5rem;
}

.sms-setup p {
  margin-top: 1.5rem;
  margin-bottom: 2rem;
}

.personalization {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.875rem;
  color: rgb(29, 54, 75);
  line-height: 1.25rem;
  margin-top: 1rem;
}

.personalizations .personalization:first-child {
  margin-top: 0;
}

.personalization a {
  color: rgb(46, 68, 87);
  text-decoration: underline;
}

.personalization a:hover {
  text-decoration: none;
}

.jazz {
  color: grey;
}
.diffy {
  color: #212529;
}
.wizard {
  align-items: center !important;
}

.off-white-bg {
  background-color: #f3f4f6;
}
.sidebar {
  width: 264px;
  position: fixed;
  height: 100vh;
  overflow-y: auto;
  overflow-x: hidden;
  top: 0;
  margin-top: 3rem;
}
.cont {
  flex-grow: 1;
  margin-left: 272px;
}

.item-name {
  font-size: 1.625rem;
  color: #1d364b;
  background-color: transparent;
  outline: 0;
  border: none;
  padding: 0;
}

.name-change-text-box {
  border: 1px solid #d9e7f0;
  border-radius: 6px;
}
.name-change-text-box-save {
  display: flex;
  align-items: center;
}
.name-save {
  margin-left: 10px;
}
.actions-spacer {
  margin-left: 10px;
}
.campaign-item-cont {
  display: flex;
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
.bottom-details {
  padding: 0 8rem 0 8rem;
  margin-bottom: 4.75rem;
}
.btn-marg {
  margin-right: 0.5rem;
}

.pos-fixed {
  &.growth-hub-active {
    margin-top: 11px;
  }
}
</style>
