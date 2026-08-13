<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Add a Note
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <textarea class="form-control" v-model="note"></textarea>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="submit"
              ref="submit"
              class="xpl-button xpl-button--primary"
              @click.stop="save"
              :disabled="!note.length"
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
  props: ['contactId'],
  data() {
    return {
      note: '',
    };
  },
  methods: {
    closeModal() {
      EventBus.$emit('add_note.close');
    },
    save() {
      if (!this.note.length) {
        return;
      }

      this.$refs.submit.innerHTML = 'Loading...';
      this.$refs.submit.disabled = true;

      const payload = {
        contact_id: this.contactId,
        note: this.note,
      };

      api
        .addContactNote(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.closeModal();
        })
        .catch((err) => {
          this.$refs.submit.innerHTML = 'Save';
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
</style>
