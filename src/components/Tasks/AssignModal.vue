<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Assign Scheduled Task
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <label>Select a Team Member or User Group</label>
                <div style="width: auto !important">
                  <ApolloFilterableSelect
                    v-model="assignee"
                    :choices="teamMembersChoices"
                    placeholder="Select"
                    value-key="uuid"
                    @input="assigneeSelected"
                  />
                </div>
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              @click.stop="assign($event)"
            >
              Assign
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['assignedUser', 'scheduledTaskId'],
  data() {
    return {
      assignee: null,
      team_members: [],
      assigned_user: this.assignedUser,
      users: [],
    };
  },
  created() {
    const confirmedMembers = true;

    api
      .getTeamMembers(confirmedMembers)
      .then((response) => {
        this.team_members = response.multi;
        this.users = response.members;
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
      });
  },
  computed: {
    teamMembersChoices() {
      return this.team_members.map((group) => ({
        groupName: group.name,
        options: group.group.map((item) => ({
          label: item.email,
          value: item,
        })),
      }));
    },
  },
  methods: {
    assigneeSelected(selectedOption) {
      // Check if selected option is user, not group
      const isUserSelected = this.users.some(
        (user) => user.uuid === selectedOption.uuid
      );
      if (isUserSelected) {
        this.assignee = {
          type: 'user',
          id: selectedOption.id,
          uuid: selectedOption.uuid,
          first_name: selectedOption.first_name,
          last_name: selectedOption.last_name,
          email: selectedOption.email,
        };
      } else {
        this.assignee = {
          type: 'group',
          uuid: selectedOption.uuid,
          name: selectedOption.email,
          email: selectedOption.email,
        };
      }

      return false;
    },
    closeModal() {
      EventBus.$emit('scheduled_task.assign.close');
    },
    assign() {
      EventBus.$emit('scheduled_task.assign_modal.choose', this.assignee);
      this.closeModal();
    },
  },
};
</script>
<style lang="scss" scoped>
.modal .modal-content .modal-body {
  overflow-y: visible;
}
</style>
