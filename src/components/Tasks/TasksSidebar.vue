<template>
  <transition name="slidy">
    <div class="tasks-sidebar">
      <div v-if="scheduledTaskId" class="aktions">
        <button
          type="button"
          class="xpl-button xpl-button--secondary"
          data-test-create-button
          @click.stop="toggleStatus"
          v-if="!scheduled_task.complete"
        >
          <svg
            class="item-icon"
            data-test-status-complete
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
          >
            <path
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02943 16.9706 3 12 3C7.02943 3 3 7.02943 3 12C3 16.9706 7.02943 21 12 21ZM16.2528 10.0654C16.5823 9.73587 16.5823 9.20163 16.2528 8.87213C15.9233 8.54263 15.3892 8.54263 15.0597 8.87213L10.5938 13.338L8.94037 11.6846C8.61087 11.3551 8.07663 11.3551 7.74713 11.6846C7.41763 12.0141 7.41763 12.5484 7.74713 12.8779L9.99713 15.1278C10.3266 15.4573 10.8609 15.4573 11.1904 15.1278L16.2528 10.0654Z"
              fill="#37B88F"
            />
          </svg>
          Mark Complete
        </button>
        <button
          type="button"
          class="xpl-button xpl-button--primary xpl-button--success"
          data-test-create-button
          @click.stop="toggleStatus"
          v-if="scheduled_task.complete"
        >
          <svg
            class="item-icon"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 18 18"
            width="18"
            height="18"
          >
            <path
              d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"
              fill="white"
            ></path>
          </svg>
          Mark Incomplete
        </button>
        <span class="aktions-cancel">
          <div class="delete-button" @click.stop="deleteTask">
            <ApolloIcon icon="trash" />
          </div>
          <a href="#" class="go-back" @click.prevent="closeSidebar"
            ><ApolloIcon icon="xmark"
          /></a>
        </span>
      </div>
      <div
        :class="[
          !scheduledTaskId
            ? 'tasks-sidebar-body tasks-sidebar-body-override'
            : 'tasks-sidebar-body',
        ]"
      >
        <div class="section top top-override">
          <form @submit.prevent>
            <span
              v-if="scheduled_task.task.name && !edit_name"
              @click.stop="edit_name = true"
              >{{ scheduled_task.task.name }}</span
            >
            <input
              type="text"
              v-model.trim="scheduled_task.task.name"
              class="form-control"
              placeholder="Write a task name"
              v-if="!scheduled_task.task.name || edit_name"
              v-click-away.prevent="away"
              @click.stop
              ref="taskName"
            />
          </form>
          <form class="note-override note" @submit.prevent>
            <span
              v-if="!scheduled_task.task.note && !edit_note"
              @click.stop="edit_note = true"
              >Add a note</span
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
              placeholder="Add a note"
            />
          </form>
        </div>
        <div class="section">
          <ApolloIcon icon="calendar-days" />
          <BBForm
            v-if="!scheduled_task.scheduled_at || edit_date"
            @submit.prevent
          >
            <BBFormItem>
              <label>Scheduled Date</label>
              <div>
                <ApolloInputDate
                  v-model="scheduled_task.scheduled_at"
                  placeholder="Pick a date"
                  style="width: 100%"
                  @change="away"
                />
              </div>
            </BBFormItem>
          </BBForm>
          <div
            class="assigned"
            v-if="scheduled_task.scheduled_at && !edit_date"
            @click.stop="edit_date = true"
          >
            <span
              >Scheduled for
              {{ $filters.humanDate(scheduled_task.scheduled_at, false) }}</span
            >
          </div>
        </div>
        <div class="section" @click.stop="assign_modal = true">
          <div class="assigned" v-if="!scheduled_task.assigned_user">
            <span class="circle empty"></span>
            <span>No assignment</span>
          </div>
          <div class="assigned active" v-if="scheduled_task.assigned_user">
            <span
              class="user-badge"
              v-if="
                scheduled_task.assigned_user.first_name &&
                scheduled_task.assigned_user.last_name
              "
            >
              {{ scheduled_task.assigned_user.first_name.slice(0, 1)
              }}{{ scheduled_task.assigned_user.last_name.slice(0, 1) }}
            </span>
            <span class="user-badge" v-else>
              {{ scheduled_task.assigned_user.email.slice(0, 2) }}
            </span>
            <span>{{
              scheduled_task.assigned_user.first_name
                ? scheduled_task.assigned_user.first_name +
                  ' ' +
                  scheduled_task.assigned_user.last_name
                : scheduled_task.assigned_user.email
            }}</span>
            <ApolloIcon icon="xmark" :size="16" @click.stop="removeAssigned" />
          </div>
          <AssignModal
            :scheduledTaskId="scheduledTaskId"
            v-if="assign_modal"
            :assignedUser="scheduled_task.assigned_user"
          />
        </div>

        <div class="section" v-if="scheduled_task.scheduled_plan">
          <div class="plan active">
            <ApolloIcon icon="unordered-list-2" />
            {{ scheduled_task.scheduled_plan.name }}
            <ApolloIcon icon="xmark" :size="16" @click.stop="removePlan" />
          </div>
        </div>

        <div
          class="section"
          style="border-bottom: solid 1px rgb(232, 232, 232)"
        >
          <div
            class="assigned"
            v-if="!scheduled_task.associated_contact"
            @click.stop="associate_modal = true"
          >
            <ApolloIcon icon="user" />
            <span>No associated contact</span>
          </div>
          <div
            class="assigned associated active"
            v-if="scheduled_task.associated_contact"
          >
            <ApolloIcon icon="user" />
            <div>
              <h6>Associated Contact</h6>
              <a
                :href="'/contacts/' + scheduled_task.associated_contact.uuid"
                target="_blank"
                >{{ scheduled_task.associated_contact.email }}</a
              >
              <div class="meta">
                Phone:
                <span v-if="scheduled_task.associated_contact.brandbot_phone">{{
                  scheduled_task.associated_contact.brandbot_phone
                }}</span>
                <span v-else>&mdash;</span>
              </div>
              <div class="meta">
                Name:
                <span v-if="scheduled_task.associated_contact.first_name"
                  >{{ scheduled_task.associated_contact.first_name }}
                  {{ scheduled_task.associated_contact.last_name }}</span
                >
                <span v-else>&mdash;</span>
              </div>
            </div>
            <ApolloIcon
              icon="xmark"
              :size="16"
              data-remove-associated
              @click.stop="removeAssociated"
            />
          </div>
          <AssociateContactModal
            :scheduledTaskId="scheduledTaskId"
            v-if="associate_modal"
            :associatedContact="scheduled_task.associated_contact"
          />
        </div>

        <div class="comments">
          <img
            class="no-comments"
            src="https://assets.brandbot.com/public/empty-states/comment-section.svg"
            v-if="!scheduled_task.comments || !scheduled_task.comments.length"
          />
          <div
            class="comment"
            v-for="comment in scheduled_task.comments"
            :key="comment.id"
          >
            <div
              class="user-badge"
              :aria-label="
                comment.author.first_name
                  ? comment.author.first_name + ' ' + comment.author.last_name
                  : comment.author.email
              "
            >
              {{
                comment.author.first_name
                  ? comment.author.first_name.slice(0, 1) +
                    comment.author.last_name.slice(0, 1)
                  : comment.author.email.slice(0, 2)
              }}
            </div>
            <div>
              {{ comment.body }}
              <div class="small text-muted">
                {{ $filters.humanDateTime(comment.created_at) }}
                <span v-if="$store.state.user.id === comment.user_id"
                  >&middot;</span
                >
                <a
                  href="#"
                  @click.stop="deleteComment(comment.uuid)"
                  class="text-muted"
                  v-if="$store.state.user.id === comment.user_id"
                  >Delete</a
                >
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="comments-form" v-if="scheduledTaskId">
        <div class="user-badge">{{ $store.state.user.initials }}</div>
        <form>
          <textarea
            placeholder="Add a comment"
            class="form-control"
            v-model="comment"
            @focus="expand($event)"
            @focusout="shrink($event)"
            rows="1"
            style="resize: none"
          ></textarea>
          <button
            type="button"
            ref="post_comment"
            class="xpl-button xpl-button--primary"
            @click="postComment"
            :disabled="!comment"
            hidden
          >
            Comment
          </button>
        </form>
      </div>
      <div class="tasks-sidebar-footer" v-if="!scheduledTaskId">
        <ApolloButton
          variant="primary"
          :disabled="!scheduled_task.task.name || !scheduled_task.scheduled_at"
          @click="saveTask"
          >Save Task</ApolloButton
        >
        <ApolloButton variant="secondary" @click="closeSidebar"
          >Cancel</ApolloButton
        >
      </div>
    </div>
  </transition>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import { buildAssigneePayload } from '@/utils/scheduledTaskPayload';
import AssignModal from './AssignModal.vue';
import AssociateContactModal from './AssociateContactModal.vue';

export default {
  props: ['scheduledTaskId', 'scheduledPlanId', 'associatedContact'],
  components: {
    AssignModal,
    AssociateContactModal,
  },
  data() {
    return {
      comment: null,
      edit_note: false,
      edit_name: false,
      edit_date: false,
      assign_modal: false,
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
    };
  },
  mounted() {
    document.body.classList.add('stop-scroll');
    this.fetchTask();
    if (this.scheduled_task.task.name === null) {
      this.$refs.taskName?.focus();
    }
  },
  created() {
    if (!this.scheduledTaskId) {
      this.edit_name = true;
    }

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
      this.scheduled_task.associated_contact = associatedContact;
      if (this.scheduledTaskId) {
        this.saveTask();
      }
    });
  },
  beforeUnmount() {
    EventBus.$off('scheduled_task.assign.close');
    EventBus.$off('scheduled_task.associate.close');
    EventBus.$off('scheduled_task.assign_modal.choose');
    EventBus.$off('scheduled_task.associate.choose');
    document.body.classList.remove('stop-scroll');
  },
  watch: {
    scheduledTaskId() {
      this.fetchTask();
    },
  },
  methods: {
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
    },
    toggleStatus() {
      if (!this.scheduledTaskId) {
        return;
      }

      const payload = {
        complete: !this.scheduled_task.complete,
      };

      api
        .editScheduledTask(this.scheduledTaskId, payload)
        .then(() => {
          this.fetchTask();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    async fetchTask() {
      if (this.scheduledTaskId) {
        try {
          const response = await api.getScheduledTask(this.scheduledTaskId);
          this.scheduled_task = response.scheduled_task;
        } catch (err) {
          this.$message({ type: 'error', message: err });
        }
      }
    },
    closeSidebar(refresh = true) {
      EventBus.$emit('calendar.task_sidebar.close', refresh);
    },
    deleteTask() {
      // eslint-disable-next-line
      if (!confirm('Are you sure you want to delete this task?')) {
        return;
      }

      api
        .deleteScheduledTask(this.scheduledTaskId)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.closeSidebar();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    saveTask() {
      const flagEnabled =
        this.$store.state.featureFlags.taskGroupAssigneeTypeFix;
      const payload = {
        name: this.scheduled_task.task.name,
        note: this.scheduled_task.task.note,
        scheduled_at: this.scheduled_task.scheduled_at,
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
        api.editScheduledTask(this.scheduledTaskId, payload).catch((err) => {
          this.$message({ type: 'error', message: err });
        });
      } else {
        payload.plan_id = this.scheduledPlanId;
        api
          .createScheduledTask(payload)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.closeSidebar();
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }
    },
    expand(event) {
      const target = event.srcElement || event.target;
      target.rows = 3;

      this.$refs.post_comment.hidden = false;
    },
    shrink(event) {
      const target = event.srcElement || event.target;
      target.rows = 1;

      if (!this.comment) {
        this.$refs.post_comment.hidden = true;
      }
    },
    removeAssigned() {
      // eslint-disable-next-line
      if (!confirm('Are you sure you want to remove the assigned person?')) {
        return;
      }

      if (!this.scheduledTaskId) {
        this.scheduled_task.assigned_user = null;
        return;
      }

      const payload = {
        assigned_user_id: null,
      };

      api
        .editScheduledTask(this.scheduledTaskId, payload)
        .then(() => {
          this.fetchTask();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    removeAssociated() {
      // eslint-disable-next-line
      if (!confirm('Are you sure you want to remove the associated contact?')) {
        return;
      }

      if (!this.scheduledTaskId) {
        this.scheduled_task.associated_contact = null;
        return;
      }

      const payload = {
        associated_contact_id: null,
      };

      api
        .editScheduledTask(this.scheduledTaskId, payload)
        .then(() => {
          this.fetchTask();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    removePlan() {
      // eslint-disable-next-line
      if (
        !confirm(
          'Are you sure you want to remove the associated Scheduled Plan?'
        )
      ) {
        return;
      }

      const payload = {
        plan_id: null,
      };

      api
        .editScheduledTask(this.scheduledTaskId, payload)
        .then(() => {
          this.fetchTask();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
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
  },
};
</script>
<style lang="scss" scoped>
.tasks-sidebar {
  position: fixed;
  right: 0;
  top: 50px;
  z-index: 1100;
  width: 33.625rem;
  height: calc(100vh - 50px);
  background-color: #ffffff;
  // box-shadow: -1px 0 10px 0 rgba(139, 155, 172, 0.36);
  padding-top: 1rem;
  height: calc(100vh - 3rem);
  overflow-y: scroll;
  overflow-x: hidden;
  padding-bottom: 4rem;
}

.tasks-sidebar .actions {
  display: flex;
  justify-content: space-between;
  padding-left: 2rem;
  padding-right: 1.5rem;
}

.tasks-sidebar .aktions {
  display: flex;
  justify-content: space-between;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  gap: 10px;
  padding-bottom: 12px;
}

.tasks-sidebar .actions .delete-button {
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 6px;
  background-color: rgb(255, 255, 255);
  border: 1px solid rgb(214, 224, 232);
  color: rgb(175, 188, 202);
}

.tasks-sidebar .aktions .delete-button {
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 6px;
  background-color: rgb(255, 255, 255);
  border: 1px solid rgb(214, 224, 232);
  color: rgb(175, 188, 202);
}

.tasks-sidebar-header {
  margin-top: 2rem;
  width: 100%;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  font-size: 0.75rem;
  line-height: 1rem;
  color: rgb(139, 155, 172);
  margin-bottom: 1.5rem;
  padding-left: 2rem;
  padding-right: 1.5rem;
}

.tasks-sidebar-body {
  padding: 0;
  width: 100%;
}

.tasks-sidebar-header :deep(xpl-icon) {
  cursor: pointer;
}

form {
  display: flex;
  align-items: center;
  width: 100%;
}

.section.top img {
  cursor: pointer;
  width: 2rem;
  height: 2rem;
  margin-right: 0.75rem;
  padding-top: 0;
}

.section {
  display: flex;
  align-items: flex-start;
  width: 100%;
  padding-top: 1rem;
  padding-bottom: 1rem;
  padding-left: 2rem;
  padding-right: 1.5rem;
  border-top: solid 1px rgb(232, 232, 232);
}

.section:first-child {
  border-top: none;
}

.section:last-child {
  border-bottom: solid 1px rgb(232, 232, 232);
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
  display: flex;
}

.section.top form span {
  line-height: 1.25;
  border: 2px solid transparent;
}

.section.top form input {
  margin-left: -0.25rem;
  margin-top: -0.25rem;
  margin-bottom: -0.25rem;
  line-height: 1.25;
  font-size: 1.25rem;
  padding: 0;
  padding-left: 0.25rem;
  padding-top: 0.25rem;
  padding-bottom: 0.25rem;
}

.section :deep(xpl-icon) {
  color: rgb(150, 160, 171);
}

.section form {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.section form .datepicker {
  width: 100% !important;
}

.section form.note {
  flex-direction: column;
  font-size: 0.875rem;
  line-height: 1.25;
  color: rgb(139, 155, 172);
  padding-left: 2.75rem;
  padding-top: 1rem;
  margin-bottom: 2rem;
}

.section form.note span {
  border: 2px solid transparent;
  line-height: 1.25;
}

.section form.note textarea {
  margin-left: -0.25rem;
  margin-top: -0.25rem;
  padding: 0;
  padding-left: 0.25rem;
  padding-top: 0.25rem;
  line-height: 1.25;
  width: 100%;
  margin-bottom: 0;
}

.section .assigned,
.section .plan {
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

.section .associated {
  align-items: flex-start;
}

.section .associated h6 {
  font-size: 0.625rem;
  text-transform: uppercase;
  line-height: 1.25rem;
  color: rgb(97, 112, 128);
}

.section .associated .meta {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  line-height: 1rem;
  color: rgb(139, 155, 172);
}

.section .associated .meta span {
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

.assigned span,
.plan span {
  margin-right: 0.75rem;
}

.assigned :deep(xpl-icon[icon='xmark']),
.plan :deep(xpl-icon[icon='xmark']) {
  cursor: pointer;
  opacity: 0;
  margin-left: auto;
  transition: all 300ms ease-in-out;
}

.assigned:hover :deep(xpl-icon[icon='xmark']),
.plan:hover :deep(xpl-icon[icon='xmark']) {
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

.tasks-sidebar-footer,
.comments-form {
  position: fixed;
  bottom: 0;
  width: 100%;
  background-color: white;
  margin-top: auto;
  border-top: 2px solid rgb(205, 215, 226);
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  display: flex;
}

.comments-form {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  width: 33.625rem;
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

.tasks-sidebar-footer button {
  margin-right: 0.5rem;
}

.tasks-sidebar-footer button:last-child {
  margin-right: 0;
}

.comments {
  width: 100%;
  min-height: 5rem;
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

.aktions .go-back {
  color: #272431;
}

.aktions-cancel {
  display: flex;
  gap: 10px;
}

.btn-bb-learn-more {
  cursor: pointer;
}

.btn-bb-learn-more:hover {
  background-color: white;
}

.note-override {
  padding-left: 0 !important;
  margin-bottom: 0 !important;
}

.top-override {
  padding-left: 1.5rem !important;
  padding-right: 1.5rem !important;
}

.tasks-sidebar-body-override {
  margin-top: 4px;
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
</style>
