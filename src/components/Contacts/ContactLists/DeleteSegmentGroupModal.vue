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
              Please select one of the following deletion options. This action
              can not be undone.
            </h3>

            <SegmentUsageDisplay
              v-if="
                $store.getters.isHQ &&
                (isLoadingUsage ||
                  (segmentUsage?.has_usage &&
                    deleteType === 'group_and_segments'))
              "
              :segments-usage="segmentUsage?.segments_usage || []"
              :is-loading="isLoadingUsage"
            />

            <div
              class="checkbox-container"
              data-test-id="child-accounts-checkbox"
              v-if="!isLoadingUsage"
            >
              <label class="checkbox-wrapper">
                <div class="checkbox radio-style">
                  <input
                    type="radio"
                    v-model="deleteType"
                    value="group_only"
                    name="delete_type"
                    data-test-id="delete-type-input"
                    :disabled="isDeleting"
                  />
                </div>
                <div class="checkbox-content">
                  <div class="checkbox-title">
                    Delete only this segment group
                  </div>
                  <div class="checkbox-description">
                    All segments associated with this segment group will remain
                    in your account. Only the group will be deleted.
                  </div>
                </div>
              </label>
              <label class="checkbox-wrapper">
                <div class="checkbox radio-style">
                  <input
                    type="radio"
                    v-model="deleteType"
                    value="group_and_segments"
                    name="delete_type"
                    data-test-id="delete-type-input"
                    :disabled="isDeleting"
                  />
                </div>
                <div class="checkbox-content">
                  <div class="checkbox-title">
                    Delete this segment group and its associated segments
                  </div>
                  <div class="checkbox-description">
                    This will delete both the segment group and its associated
                    segments
                  </div>
                </div>
              </label>
              <div
                class="line"
                v-if="
                  hasChildAccounts &&
                  (!$store.getters.isHQ ||
                    !segmentUsage?.has_usage ||
                    deleteType === 'group_only')
                "
              />
              <label
                class="checkbox-wrapper"
                v-if="
                  hasChildAccounts &&
                  (!$store.getters.isHQ ||
                    !segmentUsage?.has_usage ||
                    deleteType === 'group_only')
                "
              >
                <div class="checkbox">
                  <input
                    type="checkbox"
                    v-model="syncDeletionToChildAccounts"
                    class="checkbox-input"
                    data-test-id="apply-to-children-input"
                    :disabled="isDeleting"
                  />
                </div>
                <div class="checkbox-content">
                  <div class="checkbox-title">
                    Apply this selection to synced child accounts
                  </div>
                  <div class="checkbox-description">
                    Selecting this option will delete the selection above in all
                    synced child accounts
                  </div>
                </div>
              </label>
            </div>
          </div>
          <div class="modal-footer">
            <ApolloButton
              variant="secondary"
              @click="$emit('close')"
              :disabled="isDeleting"
            >
              Cancel
            </ApolloButton>
            <ApolloButton
              variant="primary"
              state="warning"
              @click="handleDelete"
              :disabled="
                isDeleting ||
                isLoadingUsage ||
                ($store.getters.isHQ &&
                  segmentUsage &&
                  segmentUsage.has_usage &&
                  deleteType === 'group_and_segments')
              "
              :loading="isDeleting"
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
  name: 'DeleteSegmentGroupModal',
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
    groupId: {
      type: [String, Number],
      default: null,
    },
  },
  data() {
    return {
      deleteType: 'group_only',
      syncDeletionToChildAccounts: false,
      isLoadingUsage: false,
      segmentUsage: null,
    };
  },

  methods: {
    async fetchSegmentUsage() {
      if (!this.$store.getters.isHQ) {
        return;
      }

      this.isLoadingUsage = true;
      try {
        // Pass the groupId to get all segments from the group
        const response = await api.checkSegmentUsage(
          null, // segment_uuid is not needed when we have groupId
          this.groupId
        );
        this.segmentUsage = response;
      } catch {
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
        deleteType: this.deleteType,
        syncDeletionToChildAccounts: this.syncDeletionToChildAccounts,
      });
    },
  },
  watch: {
    deleteType(newValue) {
      if (newValue === 'group_and_segments') {
        this.fetchSegmentUsage();
      } else {
        this.segmentUsage = null;
        this.isLoadingUsage = false;
      }
    },
  },
  mounted() {
    this.deleteType = 'group_only';
    this.syncDeletionToChildAccounts = false;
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
  display: flex;
  flex-direction: column;
  gap: 10px;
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

  &.radio-style {
    position: relative;

    input[type='radio'] {
      border-radius: 50%;
      appearance: none;
      border: 2px solid #d1d5db;
      position: relative;
      outline: none;
      transition: all 0.2s ease;
      width: 20px;
      height: 20px;
      margin: 0;
      cursor: pointer;

      &:checked {
        background-color: #6923f4;
        border-color: #6923f4;

        &::after {
          content: '';
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 8px;
          height: 8px;
          background-color: white;
          border-radius: 50%;
        }
      }

      &:hover:not(:checked) {
        border-color: #9ca3af;
      }
    }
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

.line {
  border: 1px solid #dfdcdc;
  width: 70%;
  margin-top: 10px;
  margin-bottom: 10px;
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
