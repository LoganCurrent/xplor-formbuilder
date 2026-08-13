<template>
  <transition name="fade">
    <div class="modal show sync-to-children-enabled">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span>New Segment Group</span>
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <label for="name">Segment Group Name</label>
              <input
                type="text"
                v-model="name"
                placeholder="Enter name here"
                class="form-control"
                @keyup.enter="save"
                id="name"
              />
            </form>
          </div>
          <div class="modal-footer" :class="{ standard: !$store.getters.isHQ }">
            <div class="sync-to-all-child-accounts" v-if="$store.getters.isHQ">
              <input
                type="checkbox"
                id="sync_to_all_child_accounts"
                v-model="sync_to_children"
              />
              <label for="sync_to_all_child_accounts"
                >Sync to all Child Accounts</label
              >
            </div>
            <div class="button-group">
              <button
                type="button"
                class="xpl-button xpl-button--secondary"
                @click.stop="closeModal"
              >
                Cancel
              </button>
              <button
                type="submit"
                ref="submit"
                class="xpl-button xpl-button--primary"
                @click.stop="save"
                :disabled="!name.length"
              >
                Create
              </button>
            </div>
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
  props: ['contactListId'],
  data() {
    return {
      name: '',
      sync_to_children: false,
    };
  },
  methods: {
    closeModal() {
      EventBus.$emit('list_group.close');
    },
    save() {
      if (!this.name.length) {
        return;
      }

      this.$refs.submit.innerHTML = 'Loading...';
      this.$refs.submit.disabled = true;

      const payload = {
        name: this.name,
        sync_to_children: this.sync_to_children,
      };

      api
        .newListGroup(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.closeModal();
        })
        .catch((err) => {
          this.$refs.submit.innerHTML = 'Create';
          this.$refs.submit.disabled = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.selected-tags {
  margin-bottom: 1rem;
}

.tags {
  margin-top: 1rem;
}

.tags .tag {
  padding: 0.5rem;
  font-size: 0.875rem;
  background-color: white;
  margin-top: 0.25rem;
  margin-bottom: 0.25rem;
  border: 1px solid #cdd7e2;
}

.tags .tag:hover,
.tags .tag.selected {
  cursor: pointer;
  background-color: var(--xpl-color-gray-400);
}

.modal.show {
  display: block;
}

.modal.show.sync-to-children-enabled {
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal.show.sync-to-children-enabled .modal-dialog {
  margin: 0 !important;
  width: 100% !important;
}

.modal.show.sync-to-children-enabled .modal-dialog .modal-header {
  border-bottom: none;
  font-weight: 600;
  font-size: 1.25rem;
}

.modal.show.sync-to-children-enabled .modal-dialog .modal-body {
  padding: 1rem;
}

.modal.show.sync-to-children-enabled .modal-dialog .btn-close-wrapper {
  background-color: transparent;
}

.modal.show.sync-to-children-enabled
  .modal-dialog
  .btn-close-wrapper
  > :deep(xpl-icon) {
  color: #292632;
}

.modal.show.sync-to-children-enabled .modal-dialog .modal-footer {
  background-color: transparent;
  border-top: none;
  display: flex;
  justify-content: space-between;
}

.modal.show.sync-to-children-enabled .modal-dialog .modal-footer.standard {
  justify-content: flex-end;
}

.modal.show.sync-to-children-enabled .modal-dialog .button-group {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

.modal.show.sync-to-children-enabled .modal-dialog .sync-to-all-child-accounts {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.modal.show.sync-to-children-enabled
  .modal-dialog
  .sync-to-all-child-accounts
  label {
  font-size: 0.875rem;
  font-weight: 400;
  color: #292632;
  margin: 0;
}
</style>
