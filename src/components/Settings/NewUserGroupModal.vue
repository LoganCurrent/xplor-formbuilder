<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            {{ editableGroup ? 'Edit User Group' : 'New User Group' }}
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <input
                  type="text"
                  v-model.trim="name"
                  class="form-control"
                  placeholder="Name"
                />
              </div>
              <div
                class="checkbox"
                v-if="!this.editableGroup && $store.getters.isHQ"
              >
                <input
                  id="user-group-checkbox"
                  class="sync-checkbox"
                  v-model="isChecked"
                  placeholder="Sync"
                  type="checkbox"
                />
                <label for="user-group-checkbox" class="sync-label">
                  Sync user group to all child accounts</label
                >
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="button"
              class="xpl-button xpl-button--primary"
              :disabled="!name"
              @click.stop="doGroup"
            >
              {{ editableGroup ? 'Edit' : 'Create' }}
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
  props: ['editableGroup'],
  data() {
    return {
      name: '',
      isChecked: false,
    };
  },
  created() {
    if (this.editableGroup) {
      this.name = this.editableGroup.name;
    }
  },
  methods: {
    doGroup() {
      const payload = {
        name: this.name,
        sync: this.isChecked,
      };

      if (this.editableGroup) {
        api
          .editUserGroup(this.editableGroup.id, payload)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.closeModal();
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      } else {
        api
          .newUserGroup(payload)
          .then((response) => {
            this.$message({ type: 'success', message: response.message });
            this.closeModal();
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }
    },
    closeModal() {
      EventBus.$emit('user_group.close');
    },
  },
};
</script>

<style lang="scss" scoped>
.sync-checkbox {
  margin-right: 6px;
  vertical-align: middle;
}

.sync-label {
  font-weight: normal;
  font-size: 0.85rem;
}
</style>
