<template>
  <transition name="fade">
    <div v-if="visible" class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Confirm Pause
            <div class="btn-close-wrapper" @click.stop="handleCancel">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <div class="modal-content">
              <p class="confirmation-text">Are you sure you want to pause:</p>
              <ul class="pause-list">
                <li>Entry into the automation</li>
                <li>Exit from the automation</li>
                <li>All content items from being created or sent?</li>
              </ul>
            </div>
          </div>
          <div class="modal-footer">
            <button
              @click="handleCancel"
              class="xpl-button xpl-button--secondary cancel-button"
            >
              Cancel
            </button>
            <button
              @click="handleConfirm"
              :disabled="loading"
              class="xpl-button xpl-button--danger confirm-button"
            >
              {{ loading ? 'Confirming...' : 'Confirm' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
export default {
  name: 'SyncCampaignPauseModal',
  props: {
    visible: {
      type: Boolean,
      default: false,
    },
    loading: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['cancel', 'confirm'],
  methods: {
    handleCancel() {
      this.$emit('cancel');
    },
    handleConfirm() {
      this.$emit('confirm');
    },
  },
};
</script>

<style lang="scss" scoped>
.modal-dialog {
  max-width: 500px;
  margin: 1.75rem auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 24px 0 24px;
  font-size: 18px;
  font-weight: 600;
  color: #272431;
}

.btn-close-wrapper {
  cursor: pointer;
  padding: 4px;

  :deep(xpl-icon) {
    color: #6b7280;
  }

  :deep(xpl-icon:hover) {
    color: #374151;
  }
}

.modal-body {
  padding: 24px;
}

.confirmation-text {
  font-size: 16px;
  font-weight: 500;
  color: #272431;
  margin-bottom: 16px;
}

.pause-list {
  margin: 0;
  padding-left: 20px;

  li {
    font-size: 14px;
    color: #272431;
    margin-bottom: 8px;
    line-height: 1.4;

    &:last-child {
      margin-bottom: 0;
    }
  }
}

.modal-footer {
  display: flex;
  justify-content: flex-end !important;
  gap: 8px;
  padding: 18px;
}

.cancel-button {
  background-color: transparent;
  border: 1px solid #d1d5db;
  color: #374151;

  &:hover {
    background-color: #f9fafb;
    border-color: #9ca3af;
  }
}

.confirm-button {
  background-color: #dc2626;
  border-color: #dc2626;
  color: white;

  &:hover {
    background-color: #b91c1c;
    border-color: #b91c1c;
  }

  &:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s;
}

.fade-enter,
.fade-leave-to {
  opacity: 0;
}
</style>
