<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Add User to {{ addToGroup.name }}
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <ApolloFilterableSelect
                  v-model="users"
                  :choices="teamChoices"
                  placeholder="Select a team member"
                  value-key="id"
                  mode="multi"
                />
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              :disabled="!users || !users.length"
              @click.stop="add"
            >
              Add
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
  props: ['addToGroup', 'team'],
  data() {
    return {
      users: null,
    };
  },
  computed: {
    teamChoices() {
      return (this.team || []).map((member) => ({
        label: member.email,
        value: member,
      }));
    },
  },
  methods: {
    add() {
      const payload = {
        user_ids: (this.users || []).map((u) => u.id),
        user_group_id: this.addToGroup.id,
      };

      api
        .addUserToGroup(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.closeModal();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    closeModal() {
      EventBus.$emit('add_user_group.close');
    },
  },
};
</script>
<style lang="scss" scoped>
.modal .modal-content .modal-body {
  overflow-y: visible;
}
</style>
