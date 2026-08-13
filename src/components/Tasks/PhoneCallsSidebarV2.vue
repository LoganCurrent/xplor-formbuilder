<template>
  <div class="container" v-if="!loading">
    <transition name="slidy">
      <div class="tasks-sidebar">
        <div :class="[scheduledTaskId ? 'actions' : 'actions-overide']">
          <SidebarActions
            :scheduled_task="scheduled_task"
            :scheduledTaskId="scheduledTaskId"
            @toggle-status="toggleStatus"
            @delete-task="deleteTask"
          />

          <span class="actions-cancel">
            <a href="#" class="go-back" @click.prevent="closeSidebar">
              <ApolloIcon icon="xmark" />
            </a>
          </span>
        </div>
        <hr class="header-line" />
        <div class="sidebar-body">
          <div
            :class="[
              active_tab === 'sms'
                ? 'sidebar-body-left'
                : 'sidebar-body-left boost',
            ]"
          >
            <div style="padding: 1rem">
              <form @submit.prevent>
                <span
                  class="task-name"
                  v-if="scheduled_task.task.name && !edit_name"
                  @click.stop="edit_name = true"
                  >{{ scheduled_task.task.name }}</span
                >
                <input
                  type="text"
                  v-model.trim="scheduled_task.task.name"
                  class="form-control task"
                  placeholder="Write a task name"
                  v-if="!scheduled_task.task.name || edit_name"
                  v-click-away.prevent="away"
                  @click.stop
                  ref="taskName"
                />
              </form>
            </div>
            <div v-if="scheduled_task.associated_contact">
              <div
                v-if="scheduledTaskId"
                :class="['outcome', friendlyOutcome ? 'active' : '']"
              >
                <div class="label-format">Outcome:</div>
                <div style="width: 100%">
                  <div style="width: 100%">
                    <form class="form-inline" @submit.prevent>
                      <ApolloSelect
                        v-model="outcome"
                        placeholder="Outcomes"
                        @change="saveOutcome"
                        filterable
                        :choices="outcomeChoices"
                        style="min-width: 190px"
                      />
                    </form>
                  </div>
                  <div
                    class="alert alert-secondary"
                    @click.stop
                    v-if="follow_up && !follow_up_reminder"
                  >
                    <div class="header">
                      <ApolloIcon icon="circle-info" />
                      Would you like to plan a follow up action?
                      <ApolloIcon icon="xmark" @click="follow_up = false" />
                    </div>
                    <div class="actions">
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click="createFollowReminder(null)"
                      >
                        Add another Phone Call Reminder
                      </button>
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click="add_note = true"
                      >
                        Add a Note to Contact's Timeline
                      </button>
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click="send_email = true"
                      >
                        Send a personal email
                      </button>
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click="send_sms = true"
                        v-if="scheduled_task.associated_contact.brandbot_phone"
                      >
                        Send an SMS
                      </button>
                    </div>
                  </div>
                  <div
                    class="alert alert-secondary"
                    @click.stop
                    v-if="follow_up && follow_up_reminder"
                  >
                    <div class="header">
                      <ApolloIcon icon="circle-info" />
                      When do you want to follow up?
                      <ApolloIcon
                        icon="xmark"
                        @click="
                          follow_up = false;
                          follow_up_reminder = false;
                        "
                      />
                    </div>
                    <div class="actions">
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click="createFollowReminder(1)"
                      >
                        Tomorrow
                      </button>
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click="createFollowReminder(3)"
                      >
                        3 Days
                      </button>
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click="createFollowReminder(7)"
                      >
                        7 Days
                      </button>
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click="custom_date = true"
                      >
                        Custom
                      </button>

                      <form @submit.prevent>
                        <ApolloInputDate
                          v-if="custom_date"
                          v-model="custom_date_holder"
                          placeholder="Pick a date"
                          style="width: 100%"
                        />
                        <ApolloButton
                          variant="primary"
                          @click="createFollowReminder('custom')"
                          v-if="custom_date"
                          >Save</ApolloButton
                        >
                      </form>
                    </div>
                  </div>
                </div>
              </div>
              <SendEmail
                :to="scheduled_task.associated_contact.email"
                :to_id="scheduled_task.associated_contact.id"
                v-if="send_email && scheduled_task.associated_contact"
              />
              <SendSMSModal
                :contactId="scheduled_task.associated_contact.id"
                v-if="
                  send_sms && scheduled_task.associated_contact.brandbot_phone
                "
              />
              <AddNote
                v-if="add_note && scheduled_task.associated_contact"
                :contactId="scheduled_task.associated_contact.id"
              />
            </div>
            <hr class="header-line" />
            <div class="first-row">
              <div class="due-date">
                <BBForm @submit.prevent>
                  <BBFormItem>
                    <label class="label-format">Due Date:</label>
                    <div>
                      <ApolloInputDate
                        :clearable="false"
                        format="MMM-dd-yyyy"
                        v-model="scheduled_task.scheduled_at"
                        placeholder="Pick a date"
                        style="width: 100%"
                        @change="saveDueDate"
                      />
                    </div>
                  </BBFormItem>
                </BBForm>
              </div>
              <div class="assignee-task">
                <form @submit.prevent>
                  <label
                    class="label-format"
                    style="margin-bottom: 11px !important"
                  >
                    Assignee:
                  </label>
                  <div class="multiselect-container">
                    <ApolloFilterableSelect
                      v-model="assignee"
                      :choices="teamMembersChoices"
                      placeholder="Select"
                      value-key="uuid"
                      @input="assigneeSelected"
                    />
                    <svg
                      class="people-icon"
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                    >
                      <path
                        fill-rule="evenodd"
                        clip-rule="evenodd"
                        d="M12.8802 7.10892C12.8802 7.87304 12.5766 8.60586 12.0363 9.14617C11.496 9.6865 10.7632 9.99004 9.99904 9.99004C9.23492 9.99004 8.5021 9.6865 7.96179 9.14617C7.42147 8.60586 7.11792 7.87304 7.11792 7.10892C7.11792 6.34481 7.42147 5.61198 7.96179 5.07166C8.5021 4.53135 9.23492 4.22781 9.99904 4.22781C10.7632 4.22781 11.496 4.53135 12.0363 5.07166C12.5766 5.61198 12.8802 6.34481 12.8802 7.10892ZM12.9505 10.6504C13.678 10.0438 14.201 9.22779 14.4484 8.31339C14.6957 7.39898 14.6553 6.43059 14.3327 5.53996C14.0101 4.64933 13.421 3.87969 12.6455 3.33574C11.87 2.79181 10.9457 2.5 9.99846 2.5C9.05121 2.5 8.12695 2.79181 7.35143 3.33574C6.57592 3.87969 5.98678 4.64933 5.66421 5.53996C5.34163 6.43059 5.30125 7.39898 5.54858 8.31339C5.7959 9.22779 6.31892 10.0438 7.04647 10.6504C5.91199 11.1867 4.94472 12.0215 4.24821 13.0653C3.55171 14.1092 3.15219 15.3228 3.09242 16.5763C3.08687 16.8022 3.16996 17.0212 3.32393 17.1865C3.47788 17.3519 3.69046 17.4504 3.91616 17.4609C4.14184 17.4715 4.36269 17.3932 4.53139 17.243C4.7001 17.0927 4.80327 16.8824 4.81879 16.657C4.88162 15.3253 5.45483 14.069 6.41944 13.1489C7.38403 12.2287 8.66594 11.7153 9.99904 11.7153C11.3321 11.7153 12.6141 12.2287 13.5787 13.1489C14.5433 14.069 15.1165 15.3253 15.1793 16.657C15.1822 16.7721 15.2079 16.8854 15.2551 16.9904C15.3024 17.0953 15.3701 17.1898 15.4544 17.2682C15.5386 17.3467 15.6377 17.4075 15.7457 17.4472C15.8538 17.4868 15.9687 17.5045 16.0837 17.499C16.1987 17.4937 16.3115 17.4654 16.4154 17.4158C16.5192 17.3663 16.6122 17.2966 16.6888 17.2106C16.7654 17.1246 16.8239 17.0242 16.8612 16.9153C16.8985 16.8064 16.9136 16.6911 16.9057 16.5763C16.8457 15.3226 16.4461 14.109 15.7494 13.0651C15.0526 12.0213 14.0852 11.1866 12.9505 10.6504Z"
                        fill="#272431"
                      />
                    </svg>
                  </div>
                </form>
              </div>
            </div>
            <hr class="header-line" />

            <div>
              <div class="section">
                <div
                  class="assigned-associated"
                  v-if="!scheduled_task.associated_contact"
                  @click.stop="associate_modal = true"
                >
                  <ApolloIcon icon="user" class="person" />
                  <span class="name-detail">No associated contact</span>
                </div>
                <div
                  class="assigned-associated active"
                  v-if="scheduled_task.associated_contact"
                >
                  <div class="contacts-container">
                    <div class="contact-details-menu">
                      <div class="label-format">Contact Details</div>
                      <div class="dropdown" ref="dropdown">
                        <button
                          data-testid="ellipsis-dropdown"
                          :class="[
                            optionsDropdown
                              ? 'active xpl-button xpl-button--secondary dropdown-btn'
                              : 'xpl-button xpl-button--secondary dropdown-btn',
                          ]"
                          @click.stop="optionsDropdown = !optionsDropdown"
                        >
                          <ApolloIcon icon="dots-vertical" />
                        </button>
                        <div
                          :class="[
                            'dropdown-menu',
                            'dropdown-menu-right',
                            'menu-right',
                            optionsDropdown ? 'show' : '',
                          ]"
                        >
                          <a
                            class="dropdown-item"
                            @click.stop="associate_modal = true"
                          >
                            {{
                              scheduled_task.associated_contact
                                ? 'Switch'
                                : 'Add'
                            }}
                            account</a
                          >
                          <a
                            class="dropdown-item"
                            @click.stop="removeAssociated"
                          >
                            Remove contact</a
                          >
                        </div>
                      </div>
                    </div>
                    <div class="contact-details new">
                      <RouterLink
                        :to="`/contacts/${scheduled_task.associated_contact.uuid}`"
                        target="_blank"
                        v-if="
                          scheduled_task.associated_contact.first_name ||
                          scheduled_task.associated_contact.last_name
                        "
                      >
                        <div class="name-detail new">
                          <span
                            class="item-icon"
                            v-if="scheduled_task.associated_contact.first_name"
                          >
                            {{ scheduled_task.associated_contact.first_name }}
                            {{ scheduled_task.associated_contact.last_name }}
                          </span>
                          <ApolloIcon icon="arrow-diagonal-out-2" />
                        </div>
                      </RouterLink>
                      <div class="meta-detail new">
                        <ApolloIcon icon="envelope" />
                        <span
                          v-if="scheduled_task.associated_contact.email"
                          class="contact-detail"
                        >
                          {{ scheduled_task.associated_contact.email }}
                        </span>
                        <span class="contact-detail" v-else>
                          No email available
                        </span>

                        <ApolloTooltip
                          class="item"
                          effect="dark"
                          content="Copied"
                          placement="top"
                          :manual="true"
                          v-model="isEmailTooltipVisible"
                          popper-class="mt-auto-account-creation-tooltip 1"
                        >
                          <ApolloIcon
                            v-if="scheduled_task.associated_contact.email"
                            icon="copy"
                            data-testid="copy-icon"
                            @click="
                              copyToClipboard(
                                scheduled_task.associated_contact.email,
                                'email'
                              )
                            "
                          />
                        </ApolloTooltip>
                        <span
                          v-if="scheduled_task.associated_contact.email"
                          :class="
                            scheduled_task.associated_contact.email_optin
                              ? 'pill pill-details pill-success'
                              : 'pill pill-details pill-warning'
                          "
                        >
                          {{
                            scheduled_task.associated_contact.email_optin
                              ? 'Opted-in'
                              : 'Opted-out'
                          }}
                        </span>
                      </div>

                      <div class="meta-detail new">
                        <ApolloIcon icon="phone" :size="16" />
                        <span
                          class="contact-detail"
                          v-if="
                            scheduled_task.associated_contact.brandbot_phone
                          "
                        >
                          {{ scheduled_task.associated_contact.brandbot_phone }}
                        </span>
                        <span class="no-contact-detail" v-else>
                          No phone number
                        </span>

                        <ApolloTooltip
                          class="item"
                          effect="dark"
                          content="
                          Copied
                        "
                          placement="top"
                          :manual="true"
                          v-model="isPhoneTooltipVisible"
                          popper-class="mt-auto-account-creation-tooltip 1"
                        >
                          <ApolloIcon
                            v-if="
                              scheduled_task.associated_contact.brandbot_phone
                            "
                            icon="copy"
                            @click="
                              copyToClipboard(
                                scheduled_task.associated_contact
                                  .brandbot_phone,
                                'phone'
                              )
                            "
                          />
                        </ApolloTooltip>
                        <span
                          v-if="
                            scheduled_task.associated_contact.brandbot_phone
                          "
                          :class="
                            scheduled_task.associated_contact
                              .unsubscribed_sms_at
                              ? 'pill pill-details pill-warning'
                              : 'pill pill-details pill-success'
                          "
                        >
                          {{
                            scheduled_task.associated_contact
                              .unsubscribed_sms_at
                              ? 'Opted-out'
                              : 'Opted-in'
                          }}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <AssociateContactModal
                  :scheduledTaskId="scheduledTaskId"
                  v-if="associate_modal"
                  :associatedContact="scheduled_task.associated_contact"
                />
              </div>
            </div>

            <div class="section top">
              <hr class="header-line" />
              Call Script &amp; Tips
              <form class="form note" @submit.prevent>
                <span
                  v-if="!scheduled_task.task.note && !edit_note"
                  @click.stop="edit_note = true"
                  >Add call script &amp; tips</span
                >
                <span
                  v-if="scheduled_task.task.note && !edit_note"
                  @click.stop="edit_note = true"
                  v-html="scheduled_task.task.note"
                ></span>
                <BBRichTextEditor
                  v-model="scheduled_task.task.note"
                  @click.stop
                  v-if="edit_note"
                  v-click-away="away"
                  placeholder="Add call script & tips"
                />
              </form>
            </div>
          </div>
          <div
            :class="[
              active_tab === 'sms'
                ? 'sidebar-body-right'
                : 'sidebar-body-right boost',
            ]"
          >
            <div class="xpl-secondary-nav">
              <nav>
                <ul>
                  <li
                    class="xpl-nav-item"
                    :class="{
                      'nav-item': true,
                      active: activeTabStyle === 'email',
                    }"
                  >
                    <a
                      class="nav-link"
                      :class="{
                        'nav-item': true,
                        active: activeTabStyle === 'email',
                      }"
                      @click="active_tab = 'email'"
                    >
                      Email
                    </a>
                  </li>
                  <li
                    class="xpl-nav-item"
                    :class="{
                      'nav-item': true,
                      active: activeTabStyle === 'sms',
                    }"
                  >
                    <a
                      class="nav-link"
                      :class="{
                        'nav-item': true,
                        active: activeTabStyle === 'sms',
                      }"
                      @click="active_tab = 'sms'"
                    >
                      SMS
                    </a>
                  </li>
                </ul>
              </nav>
              <hr class="header-line" />
            </div>
            <div v-if="active_tab === 'sms'" class="editor sms">
              <div class="editor-label">Send a SMS</div>
              <textarea
                class="text-body"
                v-model="sms_body"
                autocomplete="off"
                placeholder="SMS Message"
                rows="4"
              ></textarea>
              <span class="counter">{{ sms_body.length }} / 160</span>
              <span></span>
              <div class="buttons-text-save">
                <span class="small-save bb-inline-block">
                  <ApolloButton
                    @click.prevent="sendMessage"
                    :loading="sendLoading"
                    :disabled="
                      !sms_body || sms_body.length < 1 || invalidSMSPhone
                    "
                    >Send SMS</ApolloButton
                  ></span
                >
                <ApolloButton variant="secondary" @click.stop="closeSidebar">
                  Cancel
                </ApolloButton>
              </div>
            </div>
            <div v-if="active_tab === 'email'" class="editor email">
              <div class="editor-label">Send an Email</div>
              <div class="email show" style="display: block">
                <div class="email-dialog">
                  <div class="email-content">
                    <div class="email-body">
                      <BBForm @submit.prevent>
                        <BBFormItem>
                          <label>From</label>
                          <ApolloSelect
                            filterable
                            v-model="from"
                            placeholder="Select a Verified Email"
                            style="width: 100%"
                            value-key="uuid"
                            :choices="verifiedEmailChoices"
                          />
                        </BBFormItem>
                        <BBFormItem>
                          <label>Subject</label>
                          <ApolloInput
                            v-model="subject"
                            placeholder="Subject"
                          />
                        </BBFormItem>
                        <BBFormItem>
                          <label>Use a Template</label>
                          <ApolloSelect
                            filterable
                            v-model="template"
                            placeholder="Use a Template"
                            style="width: 100%"
                            @change="seedTemplate"
                            value-key="id"
                            :choices="templateChoices"
                          />
                        </BBFormItem>
                        <BBFormItem>
                          <label>Email</label>
                          <BBRichTextEditor
                            v-model="body"
                            placeholder="Add your Email Content here..."
                            @click.stop
                          />
                        </BBFormItem>
                      </BBForm>
                    </div>
                    <div>
                      <span class="small-save bb-inline-block">
                        <ApolloButton
                          variant="primary"
                          @click="sendEmail"
                          :disabled="!subject || !body || !from || invalidEmail"
                          :loading="sendLoading"
                          >Send Email</ApolloButton
                        ></span
                      >
                      <button
                        type="button"
                        class="xpl-button xpl-button--secondary"
                        @click.stop="closeSidebar"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="delete-container">
              <ApolloButton
                v-if="!scheduledTaskId"
                variant="primary"
                :disabled="
                  !scheduled_task.task.name || !scheduled_task.scheduled_at
                "
                @click="saveTask"
                >Save Task</ApolloButton
              >
            </div>
            <!--          <form class="comments-form">-->
            <!--            <div class="user-badge">{{ $store.state.user.initials }}</div>-->
            <!--            <textarea placeholder="Add a note" class="form-control comment" v-model="comment" rows="1" style="resize: none;"></textarea>-->
            <!--            <button type="button" ref="post_comment" class="xpl-button xpl-button&#45;&#45;primary" @click="postComment">Add Note</button>-->
            <!--          </form>-->
            <!--          <div class="comments">-->
            <!--            <img class="no-comments" src="https://assets.brandbot.com/public/empty-states/comment-section.svg" v-if="!scheduled_task.comments || !scheduled_task.comments.length" />-->
            <!--            <div class="comment" v-for="comment in scheduled_task.comments" :key="comment.id">-->
            <!--              <div class="user-badge" :aria-label="comment.author.first_name ? comment.author.first_name + ' ' + comment.author.last_name : comment.author.email">{{ comment.author.first_name ? comment.author.first_name.slice(0,1) + comment.author.last_name.slice(0,1) : comment.author.email.slice(0,2) }}</div>-->
            <!--              <div>-->
            <!--                {{ comment.body }}-->
            <!--                <div class="small text-muted">-->
            <!--                  {{ $filters.humanDateTime(comment.created_at) }}-->
            <!--                  <span v-if="$store.state.user.id === comment.user_id">&middot;</span>-->
            <!--                  <a href="#" @click.stop="deleteComment(comment.uuid)" class="text-muted" v-if="$store.state.user.id === comment.user_id">Delete</a>-->
            <!--                </div>-->
            <!--              </div>-->
            <!--            </div>-->
            <!--          </div>-->
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>
<script>
import * as api from '@/api';
import { buildAssigneePayload } from '@/utils/scheduledTaskPayload';
import AddNote from '@/components/Contacts/AddNote.vue';
import SendEmail from '@/components/Contacts/ContactDetail/SendEmail.vue';
import SendSMSModal from '@/components/Contacts/SendSMSModal.vue';
import EventBus from '@/event-bus';
import _ from 'lodash';
import moment from 'moment';
import AssociateContactModal from './AssociateContactModal.vue';
import SidebarActions from './SidebarActions.vue';

export default {
  props: ['scheduledTaskId', 'scheduledPlanId', 'associatedContact'],
  components: {
    AssociateContactModal,
    AddNote,
    SendEmail,
    SendSMSModal,
    SidebarActions,
  },
  data() {
    return {
      active_tab: 'sms',
      edit_name: false,
      edit_note: false,
      associate_modal: false,
      scheduled_task: {
        task: {
          name: null,
          note: null,
        },
        scheduled_at: null,
        assigned_user: null,
        associated_contact: this.associatedContact
          ? this.associatedContact
          : null,
        comments: [],
      },
      sms_body: '',
      to: '',
      from: '',
      subject: '',
      body: '',
      template: null,
      templates: [],
      verified_emails: [],
      assignee: '',
      team_members: [],
      query: '',
      contacts: null,
      associated_contact: null,
      sendLoading: false,
      follow_up: false,
      follow_up_reminder: false,
      custom_date: false,
      custom_date_holder: null,
      send_email: false,
      add_note: false,
      send_sms: false,
      outcome: null,
      edit_outcome: false,
      outcomes: [
        {
          value: 'no-answer',
          label: 'No Answer',
        },
        {
          value: 'busy',
          label: 'Busy',
        },
        {
          value: 'wrong-number',
          label: 'Wrong Number',
        },
        {
          value: 'send-sms',
          label: 'Send SMS instead of calling',
        },
        {
          value: 'left-voicemail',
          label: 'Left voicemail',
        },
        {
          value: 'connected',
          label: 'Connected',
        },
      ],
      comment: null,
      optionsDropdown: false,
      isEmailTooltipVisible: false,
      isPhoneTooltipVisible: false,
      contact_details: null,
      loading: false,
    };
  },
  mounted() {
    document.body.classList.add('stop-scroll');
    this.fetchTask();
    this.fillVerifiedEmails();
    this.fetchTemplates();
    if (this.scheduled_task.task.name === null) {
      this.$refs.taskName?.focus();
    }
    document.addEventListener('click', this.closeDropdown);
  },
  created() {
    if (!this.scheduledTaskId) {
      this.edit_name = true;
    }

    this.fetchTeamMembers();

    EventBus.$on('send_sms.close', () => {
      this.send_sms = false;
    });

    EventBus.$on('contact_detail.send_email.close', () => {
      this.send_email = false;
    });

    EventBus.$on('add_note.close', this.handleAddNoteClose);

    EventBus.$on('scheduled_task.assign.close', () => {
      this.assign_modal = false;
    });

    EventBus.$on('scheduled_task.associate.close', () => {
      this.associate_modal = false;
    });

    EventBus.$on('scheduled_task.assign_modal.choose', (assignedUser) => {
      this.scheduled_task.assigned_user = assignedUser;
      if (this.scheduledTaskId) {
        this.saveTask();
      }
    });

    EventBus.$on('scheduled_task.associate.choose', (associatedContact) => {
      this.optionsDropdown = false;
      this.scheduled_task.associated_contact = associatedContact;
      this.fetchContact();
      if (this.scheduledTaskId) {
        this.saveTask();
      }
    });
  },
  beforeUnmount() {
    EventBus.$off('scheduled_task.associate.close');
    EventBus.$off('scheduled_task.associate.choose');
    EventBus.$off('send_sms.close');
    EventBus.$off('contact_detail.send_email.close');
    EventBus.$off('add_note.close', this.handleAddNoteClose);
    EventBus.$off('scheduled_task.assign.close');
    EventBus.$off('scheduled_task.assign_modal.choose');
    document.body.classList.remove('stop-scroll');
    document.removeEventListener('click', this.closeDropdown);
  },
  watch: {
    scheduledTaskId() {
      this.fetchTask();
    },
    query() {
      this.searchContacts();
    },
  },
  computed: {
    activeTabStyle() {
      return this.active_tab;
    },
    outcomeChoices() {
      return this.outcomes.map((item) => ({
        label: item.label,
        value: item.value,
      }));
    },
    teamMembersChoices() {
      return (this.team_members || []).map((g) => ({
        groupName: g.name,
        options: (g.group || []).map((m) => ({ label: m.email, value: m })),
      }));
    },
    friendlyOutcome() {
      if (!this.scheduled_task.task.outcome) {
        return null;
      }

      return this.outcomes.filter(
        (o) => o.value === this.scheduled_task.task.outcome
      )[0].value;
    },
    invalidSMSPhone() {
      if (
        this.contact_details?.brandbot_phone &&
        !this.contact_details?.unsubscribed_sms_at
      ) {
        return false;
      }
      return true;
    },
    invalidEmail() {
      if (this.contact_details?.email && this.contact_details?.email_optin) {
        return false;
      }
      return true;
    },
    verifiedEmailChoices() {
      return this.verified_emails.map((email) => ({
        label: email.email,
        value: email,
      }));
    },
    templateChoices() {
      return this.templates.map((t) => ({
        label: t.name,
        value: t,
      }));
    },
  },
  methods: {
    handleAddNoteClose() {
      this.add_note = false;
    },
    async fetchContact() {
      try {
        const response = await api.getContact(
          this.scheduled_task.associated_contact.uuid
        );
        this.contact_details = response.contact;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async createFollowReminder(timeframe = null) {
      if (timeframe === null) {
        this.follow_up_reminder = true;
        return;
      }

      if ([1, 3, 7, 'custom'].indexOf(timeframe) === -1) {
        return;
      }

      const flagEnabled =
        this.$store.state.featureFlags.taskGroupAssigneeTypeFix;
      const payload = {
        phone_call: true,
        name: `Follow Up: ${this.scheduled_task.task.name}`,
        note: this.scheduled_task.task.note,
        ...buildAssigneePayload(
          this.scheduled_task.assigned_user,
          flagEnabled,
          this.scheduled_task.assigned_type
        ),
        associated_contact_id: this.scheduled_task.associated_contact
          ? this.scheduled_task.associated_contact.id
          : null,
      };

      if (timeframe === 'custom') {
        payload.scheduled_at = this.custom_date_holder;
      } else {
        payload.scheduled_at = moment()
          .add(timeframe, 'days')
          .format('YYYY-MM-DD');
      }

      try {
        const response = await api.createScheduledTask(payload);
        this.$message({ type: 'success', message: response.message });
        this.follow_up = false;
        this.follow_up_reminder = false;
        this.closeSidebar();
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async saveOutcome() {
      const target = event.target || event.srcElement;
      if (!this.outcome || !this.scheduledTaskId) {
        return;
      }

      target.disabled = true;

      const payload = {
        outcome: this.outcome,
      };

      try {
        const response = await api.editScheduledTask(
          this.scheduledTaskId,
          payload
        );
        this.$message({ type: 'success', message: response.message });
        target.disabled = false;
        this.edit_outcome = false;
        this.scheduled_task.task.outcome = payload.outcome;
        this.follow_up = true;
      } catch (err) {
        target.disabled = false;
        this.$message({ type: 'error', message: err });
      }
    },
    saveDueDate() {
      if (this.scheduledTaskId) {
        this.saveTask();
      }
    },
    async fetchContacts() {
      try {
        const response = await api.getContacts('all', 0, '', this.query);
        this.contacts = response.contacts;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    searchContacts: _.debounce(function debounce() {
      this.fetchContacts();
    }, 750),
    async fetchTeamMembers() {
      try {
        const response = await api.getTeamMembers();
        this.team_members = response.multi;
        let label_groups = response.multi || [];
        this.team_members = label_groups.map((x) => ({ ...x, label: x.name }));
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    assigneeSelected(selectedOption) {
      const isGroup = this.team_members
        .filter((x) => x.label == 'Groups')[0]
        .group.find((x) => x.id === selectedOption.id);

      if (!isGroup) {
        this.scheduled_task.assigned_user = {
          type: 'user',
          id: selectedOption.id,
          uuid: selectedOption.uuid,
          first_name: selectedOption.first_name,
          last_name: selectedOption.last_name,
          email: selectedOption.email,
        };
      } else {
        this.scheduled_task.assigned_user = {
          type: 'group',
          uuid: selectedOption.uuid,
          id: selectedOption.id,
          name: selectedOption.email,
          email: selectedOption.email,
        };
      }
      if (this.scheduledTaskId) {
        this.saveTask();
      }
      return false;
    },
    seedTemplate(t) {
      this.body = t.body;
    },
    async sendEmail() {
      if (!this.from.uuid) {
        return;
      }
      const payload = {
        verified_email_id: this.from.uuid,
        subject: this.subject,
        body: this.body,
      };
      this.sendLoading = true;
      try {
        const response = await api.sendOneOffEmail(
          this.scheduled_task.associated_contact.id,
          payload
        );
        this.$message({ type: 'success', message: response });
        EventBus.$emit('contact_detail.send_email.close');
        this.body = '';
        this.subject = '';
        this.from = '';
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.sendLoading = false;
    },
    async fetchTemplates() {
      try {
        const response = await api.getEmailTemplatesSaved('rich');
        this.templates = response.templates;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fillVerifiedEmails() {
      try {
        const response = await api.getVerifiedEmails();
        this.verified_emails = response.emails;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async sendMessage() {
      if (this.sms_body.length < 1) {
        return;
      }
      const payload = {
        contact_id: this.scheduled_task.associated_contact.id,
        body: this.sms_body,
      };
      this.sendLoading = true;
      try {
        const response = await api.sendContactMessage(payload);
        this.sms_body = '';
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
      this.sendLoading = false;
    },
    isActive(tab) {
      this.active_tab = tab;
    },
    away() {
      if (
        this.scheduledTaskId &&
        (this.edit_note || this.edit_name || this.edit_date)
      ) {
        this.saveTask();
        this.edit_note = false;
        this.edit_name = false;
        this.edit_date = false;
      }
      this.optionsDropdown = false;
    },
    async toggleStatus() {
      if (!this.scheduledTaskId) {
        return;
      }

      const payload = {
        complete: !this.scheduled_task.complete,
      };
      try {
        const response = await api.editScheduledTask(
          this.scheduledTaskId,
          payload
        );
        this.fetchTask();
        return response;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchTask() {
      if (this.scheduledTaskId) {
        this.loading = true;
        try {
          const response = await api.getScheduledTask(this.scheduledTaskId);
          this.scheduled_task = response.scheduled_task;
          this.assignee = response.scheduled_task.assigned_user;
          this.outcome = this.friendlyOutcome;
          this.loading = false;
          if (this.scheduled_task.associated_contact) {
            this.fetchContact();
          }
        } catch (err) {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        }
      }
    },
    closeSidebar(refresh = true) {
      EventBus.$emit('calendar.task_sidebar.close', refresh);
    },
    async deleteTask() {
      // eslint-disable-next-line
      if (!confirm('Are you sure you want to delete this task?')) {
        return;
      }
      try {
        const response = await api.deleteScheduledTask(this.scheduledTaskId);
        this.$message({ type: 'success', message: response.message });
        this.closeSidebar();
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async saveTask() {
      const flagEnabled =
        this.$store.state.featureFlags.taskGroupAssigneeTypeFix;
      const payload = {
        phone_call: true,
        name: this.scheduled_task.task.name,
        note: this.scheduled_task.task.note,
        scheduled_at: this.scheduled_task.scheduled_at || null,
        ...buildAssigneePayload(
          this.scheduled_task.assigned_user,
          flagEnabled,
          this.scheduled_task.assigned_type
        ),
        associated_contact_id: this.scheduled_task.associated_contact
          ? this.scheduled_task.associated_contact.id
          : null,
      };

      if (this.scheduledTaskId) {
        try {
          const response = await api.editScheduledTask(
            this.scheduledTaskId,
            payload
          );
          this.$message({ type: 'success', message: response.message });
        } catch (err) {
          this.$message({ type: 'error', message: err });
        }
      } else {
        payload.plan_id = this.scheduledPlanId;
        try {
          const response = await api.createScheduledTask(payload);
          this.$message({ type: 'success', message: response.message });
          this.closeSidebar();
        } catch (err) {
          this.$message({ type: 'error', message: err });
        }
      }
    },
    async removeAssociated() {
      if (!this.scheduledTaskId) {
        this.scheduled_task.associated_contact = null;
      } else {
        // eslint-disable-next-line
        if (
          !confirm('Are you sure you want to remove the associated contact?')
        ) {
          return;
        }

        const payload = {
          associated_contact_id: null,
        };
        try {
          const response = await api.editScheduledTask(
            this.scheduledTaskId,
            payload
          );
          this.fetchTask();
          return response;
        } catch (err) {
          this.$message({ type: 'error', message: err });
        }
      }
    },
    postComment(event) {
      const target = event.target || event.srcElement;
      target.disabled = true;
      const payload = {
        commentable_type: 'BrandBot\\Models\\ScheduledTask',
        commentable_id: this.scheduledTaskId,
        user_id: this.$store.state.user.id,
        body: this.comment,
      };

      api
        .saveComment(payload)
        .then((response) => {
          this.scheduled_task.comments = response.comments;
          this.$message({ type: 'success', message: response.message });
          this.comment = '';
          target.disabled = false;
        })
        .catch((err) => {
          target.disabled = false;
          this.$message({ type: 'error', message: err });
        });
    },
    deleteComment(commentUuid) {
      // eslint-disable-next-line
      if (!confirm('Are you sure you want to delete this comment?')) {
        return;
      }

      api
        .deleteComment(commentUuid)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchTask();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchComments() {
      api
        .getCommentsScheduledEmail(this.scheduledTaskId)
        .then((response) => {
          this.comments = response.comments;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    copyToClipboard(value, type) {
      if (!value) {
        return this.$message({ type: 'error', message: 'Nothing to copy!' });
      }
      navigator.clipboard
        .writeText(value)
        .then(() => {
          if (type === 'email') {
            this.isEmailTooltipVisible = true;
            setTimeout(() => {
              this.isEmailTooltipVisible = false;
            }, 2000);
          } else if (type === 'phone') {
            this.isPhoneTooltipVisible = true;
            setTimeout(() => {
              this.isPhoneTooltipVisible = false;
            }, 2000);
          }
        })
        .catch(() => {
          this.$message({
            type: 'error',
            message: 'Failed to copy to clipboard',
          });
        });
    },
    closeDropdown(event) {
      if (
        this.optionsDropdown &&
        this.$refs.dropdown &&
        !this.$refs.dropdown.contains(event.target)
      ) {
        this.optionsDropdown = false;
      }
    },
  },
};
</script>
<style lang="scss" scoped>
.tasks-sidebar {
  position: fixed;
  right: 0;
  top: 116px;
  z-index: 2000;
  background-color: #ffffff;
  height: calc(100vh - 7rem); // headers height is 7rem
}

.tasks-sidebar .actions {
  display: flex;
  justify-content: space-between;
  padding: 1rem;
  gap: 10px;
  padding-bottom: 18px;
  align-items: center;

  :deep(xpl-icon) {
    position: relative;
    top: 3px;
  }
}

.actions .go-back {
  color: #272431;
  font-size: 16px;
}

.actions-overide .go-back {
  color: #272431;
  font-size: 16px;
}

.actions-cancel {
  display: flex;
  gap: 10px;
}

.xpl-button--success {
  --tw-bg-opacity: 1;
  background-color: rgba(36, 120, 93, var(--tw-bg-opacity));
  --tw-text-opacity: 1;
  color: rgba(255, 255, 255, var(--tw-text-opacity));
  border-color: rgba(36, 120, 93, var(--tw-bg-opacity));

  &:hover {
    --tw-bg-opacity: 1;
    background-color: rgba(29, 97, 75, var(--tw-bg-opacity));
    color: white;
  }

  &:active {
    --tw-ring-color: var(--xpl-color-green-600) !important;
    --tw-bg-opacity: 1;
    background-color: rgba(29, 97, 75, var(--tw-bg-opacity));
  }

  &:focus {
    --tw-ring-color: var(--xpl-color-green-600) !important;
    --tw-bg-opacity: 1;
    background-color: rgba(29, 97, 75, var(--tw-bg-opacity));
  }
}

.item-icon {
  margin-right: 6px;
}

.header-line {
  background: #e1e2e8;
  margin: 0;
  border-top: 1px solid #f3f4f6;
}

.sidebar-body {
  display: flex;
  flex-direction: row;
  height: calc(100% - 40px - 2rem);
}

.sidebar-body-left {
  display: flex;
  background-color: white;
  width: 500px;
  flex-direction: column;
  border-bottom: 1px solid #f3f4f6;
  border-left: 1px solid #f3f4f6;
  flex: 1;
  min-width: 0;
  overflow-y: auto;
  overflow-x: hidden;
}

.sidebar-body-right {
  display: flex;
  flex-direction: column;
  padding: 0 1rem 1rem 1rem;
  background-color: #f3f4f6;
  width: 500px;
  flex: 1;
  overflow-y: auto;
}

.nav-item.icon {
  margin-right: 0.5rem;
}

.nav-item.icon :deep(xpl-icon) {
  color: rgb(205, 215, 226);
  transition: all 300ms ease-in-out;
}

.nav-item.icon:hover :deep(xpl-icon),
.nav-item.icon.active :deep(xpl-icon) {
  color: #2e4457;
}

.nav-link {
  color: #8b9bac;
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.25rem;
  transition: all 300ms ease-in-out;
}

.nav-link:hover,
.nav-item.active .nav-link {
  color: #2e4457;
}

.nav-item:last-child {
  margin-right: 0;
}

.xpl-secondary-nav {
  background-color: #f3f4f6;
}

.xpl-secondary-nav nav ul {
  background-color: #f3f4f6;
}

.xpl-secondary-nav nav ul .xpl-nav-item.dropdown-toggle__hoverable .link-item {
  cursor: pointer;
  padding-bottom: 0.75rem;
}

.xpl-secondary-nav nav ul .xpl-nav-item a.active,
.xpl-secondary-nav nav ul .xpl-nav-item a:active,
.xpl-secondary-nav nav ul .xpl-nav-item .link-item.active,
.xpl-secondary-nav nav ul .xpl-nav-item a:focus {
  background-color: #f3f4f6 !important;
}

.xpl-nav-item {
  margin-top: 0.25rem;
}

.editor-label {
  padding: 10px 0 10px 0;
  color: #272431;
  font-size: 14px;
  font-style: normal;
  font-weight: 500;
  line-height: 20px;
}

.text-body {
  width: 100%;
  border-radius: 4px;
  border: 1px solid #e1e2e8;
  background: #fff;
  resize: none;
  padding: 12px;
}

textarea:focus {
  outline: none !important;
  border: 1px solid #6923f4 !important;
}

.counter {
  position: relative;
  bottom: 45px;
  left: 420px;
  color: #6a6d7d;
  font-size: 10px;
  font-weight: 400;
  line-height: 14px;
}

.small-save {
  margin-right: 10px;
}

.buttons-text-save {
  position: relative;
  bottom: 16px;
}

.notes-container {
  margin-top: 32px;
}

.note-form {
  margin-top: 5px;
}

.note-btn {
  margin-bottom: 10px;
}

.note {
  width: 100%;
}

::v-deep .ql-snow {
  background-color: white !important;
}

.delete-container {
  padding: 1rem 1rem 1rem 0;
}

.actions-overide {
  display: flex;
  justify-content: flex-end;
  padding: 1rem;
  gap: 10px;
  padding-bottom: 18px;
}

.task-name {
  color: #272431;
  font-size: 16px;
  font-style: normal;
  font-weight: 500;
  line-height: 24px;
  margin-bottom: 10px;
}

.due-date {
  width: 229px;
  padding: 0 1rem 1rem 1rem;
}

.label-format {
  color: #272431;
  font-size: 15px;
  font-weight: 500;
  line-height: 20px;
  cursor: default;
  margin-bottom: 6px;
}

.assignee-task {
  flex: 1;
  margin-right: 20px;
  width: 229px;
  padding: 6px 1rem 1rem 1rem;
}

.first-row {
  display: flex;
  // flex-direction: row;
  justify-content: space-between;
}

.contacts {
  margin-top: 1rem;
}

.contacts .contact {
  display: flex;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid #e8e8e8;
  font-size: 0.875rem;
  line-height: 0.875rem;
  letter-spacing: 0.2px;
  transition: all 150ms ease-in-out;
}

.contacts .contact:last-child {
  border-bottom: none;
}

.contacts .contact:hover,
.contacts .contact.selected {
  cursor: pointer;
  background-color: var(--xpl-color-background-lm);
}

.contact-label {
  margin-bottom: 10px;
}

.contact-details {
  display: flex;
  &.new {
    flex-direction: column;
  }
}

.name-detail {
  color: var(--xpl-color-purple-900);
  font-size: 15px;
  font-weight: 500;
  line-height: 20px;
  cursor: pointer;
  &.new {
    margin-bottom: 15px;
  }
}

.name-detail:hover {
  color: var(--xpl-color-purple-700);
}

.meta-detail {
  color: var(--xpl-color-gray-1000);
  font-size: 15px;
  font-weight: 400;
  line-height: 20px;
  &.new {
    display: flex;
    align-items: center;
    margin-bottom: 15px;
  }
}

.assigned-associated {
  display: flex;
  align-items: center;
  width: 100%;
}

.outcome {
  padding: 0 1rem 1rem 1rem;
}

.alert-secondary {
  margin-top: 0.5rem;
  border-radius: 0;
  background-color: rgb(243, 247, 249);
  padding: 1rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: rgb(35, 44, 56);
}

.alert-secondary .header {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.alert-secondary .header :deep(xpl-icon) {
  color: rgb(205, 215, 226);
}

.alert-secondary .header :deep(xpl-icon):last-child {
  cursor: pointer;
  color: rgb(35, 44, 56);
  margin-left: auto;
}

.alert-secondary .actions {
  width: 100%;
  display: flex;
  flex-direction: column;
}

.alert-secondary .actions .btn {
  margin-top: 0.5rem;
}

.person-icon {
  font-size: 40px;
  margin-right: 1rem;
}

.alert-secondary {
  .actions {
    justify-content: space-between;
    padding-left: 2rem;
    padding-right: 1.5rem;
  }
}

.alert {
  margin-bottom: 0;
}

.multiselect-container {
  position: relative;
  display: inline-block;
  width: 200px;

  /* Room for .people-icon (20px at left: 5px) inside the input */
  :deep(.xpl-input input) {
    padding-left: 2rem;
  }
}

.people-icon {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 99;
  left: 5px;
}

.comment {
  margin-right: 1rem;
  width: 18rem;
  height: 4rem;
}

.comments-form {
  display: flex;
  margin-left: 10px;
}

.comments-form form {
  text-align: right;
  flex-direction: column;
  align-items: flex-end;
}

.comments-form form button {
  margin-top: 0.5rem;
}

.comments-form .user-badge {
  margin-top: 0.5rem;
  margin-right: 0.875rem;
  flex-shrink: 0;
  flex-grow: 0;
}

.comments {
  width: 100%;
}

.comments .comment {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  padding-top: 0.625rem;
  padding-bottom: 0.625rem;
  padding-left: 1rem;
  padding-right: 1rem;
  color: rgba(99, 114, 130, 1);
  border-bottom: 1px solid #e8e8e8;
  font-size: 0.875rem;
}

.comments .comment:last-child {
  border-bottom: none;
}

.comments .comment .user-badge {
  flex-grow: 0;
  flex-shrink: 0;
  margin-right: 0.875rem;
}

.comments .no-comments {
  margin-top: 2rem;
  display: flex;
  width: 5.25rem;
  height: auto;
  margin-left: auto;
  margin-right: auto;
}

.section {
  display: flex;
  align-items: flex-start;
  width: 100%;
  min-width: 0;
  padding-top: 1rem;
  padding-bottom: 1rem;
  padding-left: 2rem;
  padding-right: 1.5rem;
  border-top: solid 1px rgb(232, 232, 232);
  overflow-wrap: anywhere;
}

.section.top {
  padding-top: 0.25rem;
  flex-direction: column;
  justify-content: center;
  font-size: 1.25rem;
}

.section.top form {
  flex-direction: row;
  width: 100%;
  min-width: 0;
  display: flex;
}

.section form {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.section form.note {
  flex-direction: column;
  font-size: 0.875rem;
  line-height: 1.25;
  padding-top: 1rem;
  margin-bottom: 2rem;
  min-width: 0;

  > span {
    overflow-wrap: break-word;
    word-break: break-word;
    min-width: 0;
  }
}

.note.editor {
  width: 100%;
}

a:hover {
  text-decoration: none;
}

.editor {
  overflow: auto;
  min-height: calc(100vh - 123px);
}

.contact-detail {
  margin: 0 10px;
  max-width: 260px;
}

.contacts-container {
  width: 100%;
}

.contact-details-menu {
  flex-direction: row;
  justify-content: space-between;
  display: flex;
  width: 100%;
}

.no-contact-detail {
  margin: 0 10px;
  color: var(--xpl-color-text-secondary-lm);
}

.pill-details {
  color: #272431;
  font-size: 0.875rem;
  margin-left: 16px;
}
.pill-warning {
  background-color: var(--xpl-color-negative-bg-lm);
  border-color: var(--xpl-color-negative-bg-lm);
}
.pill-success {
  background-color: var(--xpl-color-positive-bg-lm);
  border-color: var(--xpl-color-positive-bg-lm);
}

:deep(xpl-icon) {
  cursor: pointer;
}

.menu-right {
  left: revert-layer;
  right: 25px;
  top: 27px;
  width: 16.5rem;
}

.dropdown-btn {
  padding: 0;
}

.container {
  background-color: #302d3b80;
  position: fixed;
  left: 0;
  top: 116px;
  z-index: 1100;
  height: 100vh;
  width: 100%;
  max-width: 100%;
}
</style>
