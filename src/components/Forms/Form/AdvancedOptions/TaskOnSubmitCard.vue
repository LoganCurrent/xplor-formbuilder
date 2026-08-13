<template>
  <BbCard v-loading="loading">
    <div
      data-test-task-on-submit-header
      class="display-small"
      style="margin-bottom: 1rem"
    >
      Task Configuration
    </div>
    <BBForm @submit.prevent>
      <BBFormItem>
        <label data-test-task-name-label>Task Name *</label>
        <ApolloInput
          data-test-task-name-input
          v-model="taskName"
          placeholder="Task name"
          :disabled="isDisabled"
        />
      </BBFormItem>
      <BBFormItem>
        <label data-test-task-note-label>Task Note</label>
        <span
          v-if="isDisabled && taskNote"
          data-test-task-note-readonly
          v-html="taskNote"
        ></span>
        <span
          v-else-if="isDisabled"
          data-test-task-note-readonly
          class="text-muted"
          >—</span
        >
        <div v-else-if="!isTaskNoteEditorOpen">
          <ApolloInput
            data-test-task-note-input
            :model-value="taskNotePreview"
            placeholder="Note (optional)"
            @focus="openTaskNoteEditor"
            @click="openTaskNoteEditor"
          />
        </div>
        <BBRichTextEditor
          v-else
          data-test-task-note-editor
          v-model="taskNote"
          placeholder="Note (optional)"
          :toolbar="taskNoteToolbar"
          @click.stop
          @focus="isTaskNoteEditorOpen = true"
        />
      </BBFormItem>
      <BBFormItem>
        <label data-test-task-assignee-label>Assignee</label>
        <ApolloFilterableSelect
          data-test-task-assignee-select
          v-model="selectedAssignee"
          :choices="assigneeChoices"
          placeholder="No assignee"
          value-key="uuid"
          style="width: 100%"
          :disabled="isDisabled"
        />
      </BBFormItem>
      <BBFormItem>
        <ApolloButton
          data-test-task-save
          variant="primary"
          :disabled="!canSave || isDisabled"
          @click.stop="save"
        >
          Save
        </ApolloButton>
        <ApolloButton
          v-if="isSaved"
          data-test-task-remove
          variant="secondary"
          style="margin-left: 1rem"
          :disabled="isDisabled"
          @click.stop="removeTask"
        >
          Remove task
        </ApolloButton>
      </BBFormItem>
    </BBForm>
  </BbCard>
</template>

<script>
import * as api from '@/api';
import BBRichTextEditor from '@/components/lib/BBRichTextEditor.vue';
import EventBus from '@/event-bus';

export default {
  props: ['form'],
  components: { BBRichTextEditor },
  data() {
    const savedConfig = this.form.settings?.task_on_submit || null;
    return {
      loading: false,
      teamMembers: [],
      users: [],
      selectedAssignee: null,
      taskName: savedConfig?.task_name || '',
      taskNote: savedConfig?.task_note || '',
      savedConfig,
      isTaskNoteEditorOpen: false,
    };
  },
  async created() {
    this.loading = true;
    try {
      const { multi, members } = await api.getTeamMembers(true);
      this.teamMembers = multi;
      this.users = members;
      this.syncSelectedAssignee();
    } catch (err) {
      this.$message({ type: 'error', message: err });
    } finally {
      this.loading = false;
    }
  },
  computed: {
    taskNoteToolbar() {
      return {
        bold: true,
        italic: true,
        underline: false,
        link: true,
        bulletList: true,
        orderedList: true,
      };
    },
    taskNotePreview() {
      if (!this.taskNote) return '';
      return this.stripHtmlToText(this.taskNote);
    },
    assigneeChoices() {
      const grouped = this.teamMembers.map((group) => ({
        groupName: group.name,
        options: group.group.map((item) => ({
          label: this.getOptionLabel(item, group),
          value: item,
        })),
      }));
      return [{ label: 'No assignee', value: null }, ...grouped];
    },
    canSave() {
      return !!this.taskName?.trim();
    },
    isSaved() {
      return this.savedConfig !== null;
    },
    isDisabled() {
      return this.form.access === 'READ_ONLY' || Boolean(this.form.deleted_at);
    },
  },
  methods: {
    getOptionLabel(item, group) {
      if (group?.name !== 'Groups') {
        return item.email || item.name;
      }

      if (this.$store.getters.isHQ) {
        return `${item.email} (${item.synced_accounts_count} Synced Accounts)`;
      }

      return `${item.email} (${item.group_members_count} Team members)`;
    },
    openTaskNoteEditor() {
      this.isTaskNoteEditorOpen = true;
    },
    stripHtmlToText(html) {
      if (!html) return '';
      const doc = new DOMParser().parseFromString(String(html), 'text/html');
      doc.body?.querySelectorAll('script, style').forEach((el) => el.remove());
      return (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
    },
    normalizeTaskNote(html) {
      if (!html) return null;
      const text = this.stripHtmlToText(html);
      return text ? String(html).trim() : null;
    },
    syncSelectedAssignee() {
      if (!this.savedConfig?.assigned_user_id) {
        this.selectedAssignee = null;
        return;
      }
      for (const group of this.teamMembers) {
        const found = group.group.find(
          (item) =>
            item.id === this.savedConfig.assigned_user_id ||
            item.uuid === this.savedConfig.assigned_user_id
        );
        if (found) {
          this.selectedAssignee = found;
          return;
        }
      }
      this.selectedAssignee = null;
    },
    async save() {
      this.loading = true;
      try {
        const isUser =
          this.selectedAssignee &&
          this.users.some((u) => u.uuid === this.selectedAssignee.uuid);
        const taskOnSubmit = {
          task_name: this.taskName.trim(),
          task_note: this.normalizeTaskNote(this.taskNote),
          assigned_user_id: this.selectedAssignee?.id || null,
          assigned_type: this.selectedAssignee
            ? isUser
              ? 'user'
              : 'group'
            : undefined,
        };
        const response = await api.updateForm(this.form.id, {
          settings: { task_on_submit: taskOnSubmit },
        });
        this.savedConfig = taskOnSubmit;
        EventBus.$emit('form:refresh');
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.loading = false;
      }
    },
    async removeTask() {
      this.loading = true;
      try {
        const response = await api.updateForm(this.form.id, {
          settings: { task_on_submit: null },
        });
        this.savedConfig = null;
        this.taskName = '';
        this.taskNote = '';
        this.selectedAssignee = null;
        this.isTaskNoteEditorOpen = false;
        EventBus.$emit('form:refresh');
        this.$message({ type: 'success', message: response });
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>
