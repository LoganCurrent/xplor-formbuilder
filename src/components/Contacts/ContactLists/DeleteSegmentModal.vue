<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h2>Deletion Confirmation</h2>
            <button
              class="close-button"
              @click.stop="$emit('close')"
              :disabled="isDeleting"
            >
              <ApolloIcon icon="xmark" :size="24" />
            </button>
          </div>
          <div class="modal-body">
            <h3>
              Are you sure you want to delete this segment? This action can not
              be undone.
            </h3>

            <SegmentUsageDisplay
              v-if="$store.getters.isHQ"
              :segments-usage="segmentUsage?.segments_usage || []"
              :is-loading="isLoadingUsage"
            />

            <div
              class="checkbox-container"
              v-if="
                hasChildAccounts &&
                (!$store.getters.isHQ || !segmentUsage?.has_usage)
              "
              data-test-id="child-accounts-checkbox"
            >
              <label class="checkbox-wrapper">
                <div class="checkbox">
                  <input
                    type="checkbox"
                    v-model="syncDeletionToChildAccounts"
                    class="checkbox-input"
                    data-test-id="affect-children-input"
                  />
                </div>
                <div class="checkbox-content">
                  <div class="checkbox-title">
                    Delete this segment in synced child accounts
                  </div>
                  <div class="checkbox-description">
                    Selecting this option will delete the segment in all synced
                    child accounts
                  </div>
                </div>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <ApolloButton
              variant="secondary"
              @click.stop="$emit('close')"
              :disabled="isDeleting"
            >
              Cancel
            </ApolloButton>
            <ApolloButton
              variant="primary"
              state="warning"
              @click.stop="handleDelete"
              :disabled="
                isDeleting ||
                isLoadingUsage ||
                ($store.getters.isHQ && segmentUsage && segmentUsage.has_usage)
              "
            >
              {{ isDeleting ? 'Deleting...' : 'Delete' }}
            </ApolloButton>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import ApolloButton from '@/components/lib/ApolloButton.vue';
import SegmentUsageDisplay from './SegmentUsageDisplay.vue';
import * as api from '@/api';

export default {
  name: 'DeleteSegmentModal',
  components: {
    ApolloButton,
    SegmentUsageDisplay,
  },
  emits: ['close', 'confirm'],
  props: {
    hasChildAccounts: {
      type: Boolean,
      default: false,
    },
    isDeleting: {
      type: Boolean,
      default: false,
    },
    segmentUuid: {
      type: String,
      required: true,
    },
  },
  data() {
    return {
      syncDeletionToChildAccounts: false,
      isLoadingUsage: false,
      segmentUsage: null,
    };
  },

  methods: {
    async fetchSegmentUsage() {
      // Only fetch usage for HQ users
      if (!this.$store.getters.isHQ) {
        return;
      }

      // Validate segmentUuid before making API call
      if (!this.segmentUuid) {
        console.error('Error: segmentUuid is required but not provided');
        this.segmentUsage = {
          has_usage: true, // prevent deletion when UUID is missing
          segments_usage: [],
        };
        return;
      }

      this.isLoadingUsage = true;
      try {
        const response = await api.checkSegmentUsage(this.segmentUuid, null);
        this.segmentUsage = response;
      } catch {
        // If we can't fetch usage, we'll prevent deletion to be safe
        this.segmentUsage = {
          has_usage: true, // prevent deletion when API fails
          segments_usage: [],
        };
      } finally {
        this.isLoadingUsage = false;
      }
    },
    handleDelete() {
      this.$emit('confirm', {
        syncDeletionToChildAccounts: this.syncDeletionToChildAccounts,
      });
    },
  },
  async mounted() {
    this.syncDeletionToChildAccounts = false;
    await this.fetchSegmentUsage();
  },
};
</script>

<style lang="scss" scoped>
.modal-dialog {
  max-width: 640px;
  margin: 1.75rem auto;
}

.modal-content {
  border-radius: 16px;
  border: none;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  padding: 1rem;
}

.modal-header {
  padding: 0;
  border: none;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;

  h2 {
    font-weight: 600;
    font-size: 1.7rem;
    color: #111827;
    margin: 0;
    line-height: 1.2;
  }

  .close-button {
    background: none;
    border: none;
    padding: 0;
    cursor: pointer;
    color: #111827;
  }
}

.modal-body {
  padding: 0 1rem 1rem 1rem;

  h3 {
    font-size: 0.875rem;
    font-weight: 500;
    color: #111827;
    line-height: 1.4;
  }
}

.checkbox-container {
  margin-top: 20px;
}

.checkbox-wrapper {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  cursor: pointer;
  margin: 0;
}

.checkbox {
  flex-shrink: 0;
  margin-top: 4px;

  .checkbox-input {
    width: 20px;
    height: 20px;
    margin: 0;
    cursor: pointer;
  }
}

.checkbox-content {
  flex: 1;

  .checkbox-title {
    font-size: 0.875rem;
    font-weight: 400;
    color: #111827;
    margin-bottom: 4px;
    margin-top: 4px;
  }

  .checkbox-description {
    font-size: 0.875rem;
    color: #6b7280;
  }
}

.modal-footer {
  padding: 0;
  display: flex;
  justify-content: flex-end !important;
  border-top: none;
  background-color: #fff !important;
  gap: 7px;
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
