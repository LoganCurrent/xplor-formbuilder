<template>
  <ApolloModal
    :is-open="true"
    size="medium"
    @modalClosed="closeModal"
    data-test-do-not-disturb-modal
  >
    <template #title>
      <h2 class="modal-title">Do Not Disturb Confirmation</h2>
    </template>
    <template #body>
      <div class="modal-body">
        <form @submit.prevent>
          <div class="form-group">
            <label class="form-label">
              End Date
              <span class="optional-label">Optional</span>
            </label>
            <input
              type="date"
              class="date-input"
              :value="dnd_until"
              :min="minDate"
              @input="handleInput($event)"
              onkeydown="return false;"
              onclick="this.showPicker && this.showPicker()"
            />
          </div>
          <div class="form-group">
            <label class="form-label">
              Note
              <span class="optional-label">Optional</span>
            </label>
            <ApolloInput
              multiline
              max-character-count="200"
              name="note"
              placeholder="Add note about contact(s)"
              v-model="note"
            />
          </div>
        </form>
      </div>
    </template>
    <template #secondary>
      <ApolloButton
        @click="closeModal"
        variant="secondary"
        data-test-do-not-disturb-cancel-button
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        @click="handleDoNotDisturb"
        :loading="loading"
        :disabled="isNoteTooLong || loading"
        variant="primary"
        data-test-do-not-disturb-continue-button
      >
        Mute
      </ApolloButton>
    </template>
  </ApolloModal>
</template>

<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';

export default {
  props: ['campaign', 'selectedContacts', 'refreshContent'],
  components: {
    ApolloModal,
    ApolloButton,
  },
  data() {
    return {
      loading: false,
      dnd_until: null,
      note: null,
      minDate: (() => {
        const today = new Date();
        today.setDate(today.getDate() + 1);
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
      })(),
    };
  },
  computed: {
    isNoteTooLong() {
      return this.note && this.note.length > 200;
    },
  },
  methods: {
    closeModal() {
      EventBus.$emit('do_not_disturb_modal.close');
    },
    handleInput(e) {
      const value = e.target.value;
      if (!value) {
        this.dnd_until = null;
        return;
      }
      this.dnd_until = value;
    },
    async handleDoNotDisturb() {
      this.loading = true;
      try {
        await api.doNotDisturbUpdate({
          campaign_id: this.campaign.id,
          contact_ids: this.selectedContacts,
          do_not_disturb: true,
          note: this.note,
          dnd_until: this.dnd_until,
        });
        this.$message({
          type: 'success',
          message: 'Contacts(s) updated successfully',
        });
        this.closeModal();
        EventBus.$emit('campaign.change.stat_values');
        if (this.refreshContent) {
          this.refreshContent({ skipContactFetch: true });
        }
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'src/scss/global/_new_main.scss';

.modal-body {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  overflow-y: visible;
  padding: 16px;
}

.modal-title {
  font-weight: 600;
  font-size: var(--xpl-size-font-title-3);
  margin-bottom: 0;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-label {
  display: flex;
  justify-content: space-between;
  font-weight: 500;
  margin-bottom: 0;
  cursor: auto;
  font-size: var(--xpl-size-font-title-5);
}

.optional-label {
  font-weight: normal;
  color: #888;
  font-size: 0.9em;
}

.date-input {
  width: 100%;
  height: 2.875rem;
  padding: 0 0.75rem;
  border: 1px solid var(--xpl-color-gray-400);
  border-radius: 0.375rem;
  background-color: white;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: var(--xpl-color-gray-1100);
  outline: none;
  transition: border-color 0.15s ease-in-out;
  cursor: pointer;

  &:hover {
    border-color: var(--xpl-color-gray-500);
  }

  &:focus {
    border-color: var(--xpl-color-secondary-lm);
    box-shadow: 0 0 0 1px var(--xpl-color-secondary-lm);
  }

  &::-webkit-calendar-picker-indicator {
    cursor: pointer;
    filter: invert(0.5);

    &:hover {
      filter: invert(0.3);
    }
  }

  &::-moz-calendar-picker-indicator {
    cursor: pointer;
    filter: invert(0.5);

    &:hover {
      filter: invert(0.3);
    }
  }
}

::v-deep(.xpl-modal) {
  .tertiary,
  .secondary,
  .primary {
    display: inline-block;
    margin-left: 1.25rem;
  }

  .tertiary:first-child,
  .secondary:first-child {
    margin-left: 0;
  }
}
</style>
