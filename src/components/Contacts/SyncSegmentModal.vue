<template>
  <div class="modal-overlay">
    <div class="modal-content">
      <div class="modal-header">
        <h3>Sync to All Child Accounts</h3>
        <button class="close-button" @click="closeModal">
          <ApolloIcon icon="xmark" />
        </button>
      </div>
      <div class="modal-body">
        <p class="modal-description">
          {{ syncContent.subtitle }}
        </p>
        <div class="radio-group">
          <label class="radio-option">
            <input
              type="radio"
              name="syncType"
              value="update_existing"
              v-model="selectedSyncType"
            />
            <span class="radio-label">
              <span>{{ syncContent.updateExisting }}</span>
              <br />
              <span class="text-muted"
                >This will override any edits made by child accounts.</span
              >
            </span>
          </label>
          <label class="radio-option">
            <input
              type="radio"
              name="syncType"
              value="sync_new_only"
              v-model="selectedSyncType"
            />
            <span class="radio-label">
              <span>{{ syncContent.syncNewOnly.label }}</span>
              <br />
              <span class="text-muted">{{
                syncContent.syncNewOnly.description
              }}</span>
            </span>
          </label>
        </div>
      </div>
      <div class="modal-footer">
        <button
          class="xpl-button xpl-button--secondary cancel-button"
          @click="closeModal"
        >
          Cancel
        </button>
        <button
          class="xpl-button xpl-button--primary sync-button"
          @click="handleSync"
          :disabled="!selectedSyncType || isLoading"
        >
          <span v-if="isLoading">
            <BBLoader width="16px" height="16px" /> Syncing...
          </span>
          <span v-else>Sync</span>
        </button>
      </div>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';

export default {
  name: 'SyncSegmentModal',
  props: {
    syncType: {
      type: String,
      required: true,
      validator: (value) =>
        ['segment_group', 'segment_group_with_segments'].includes(value),
    },
    segmentGroup: {
      type: Object,
      required: true,
    },
  },
  data() {
    return {
      selectedSyncType: '',
      isLoading: false,
    };
  },
  created() {
    this.selectedSyncType = this.segmentGroup.synced_child_accounts
      ? ''
      : 'sync_new_only';
  },

  methods: {
    closeModal() {
      EventBus.$emit('sync-segment-modal.close');
    },
    async handleSync() {
      if (!this.selectedSyncType) {
        return;
      }

      this.isLoading = true;

      try {
        const syncScope =
          this.syncType === 'segment_group'
            ? 'group_only'
            : 'group_with_segments';
        const response = await api.syncSegmentGroup(
          this.segmentGroup.id,
          this.selectedSyncType,
          syncScope
        );

        this.$message({
          type: 'success',
          message: response.message || 'Sync completed successfully',
        });
        EventBus.$emit('sync-segment-modal.synced');
        this.closeModal();
      } catch (err) {
        this.$message({
          type: 'error',
          caption: 'An error occurred during sync',
          message: err,
        });
      } finally {
        this.isLoading = false;
      }
    },
  },
  computed: {
    syncContent() {
      const contentMap = {
        segment_group: {
          subtitle:
            'You are about to sync this segment group to child accounts where this segment group may already exist.',
          itemText: 'segment group',
          updateExisting: 'Update existing segment group in each child account',
          syncNewOnly: {
            label:
              'Only sync segment group into child accounts where the segment group does not currently exist',
            description:
              'Child accounts who had this segment group previously synced will not be updated',
          },
        },
        segment_group_with_segments: {
          subtitle:
            'You are about to sync this segment group and its segment(s) to child accounts where they may already exist.',
          itemText: 'segment group and segment(s)',
          updateExisting:
            'Update existing segment group and segment(s) in each child account',
          syncNewOnly: {
            label:
              'Only sync segment group and segment(s) into child accounts where they do not currently exist',
            description:
              'Child accounts who had the segment group and segment(s) previously synced will not be updated',
          },
        },
      };

      return contentMap[this.syncType] || contentMap.segment_group;
    },
  },
};
</script>

<style lang="scss" scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}
.cancel-button {
  background-color: white !important;
  border-radius: 50px !important;
  color: black !important;
  border: 1px solid #e9ecef !important;
}
.sync-button {
  border-radius: 50px !important;
  color: white !important;
}
.modal-content {
  background: white;
  border-radius: 8px;
  max-width: 600px;
  width: 90%;
  overflow-y: auto;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: none !important;
}
.modal-header h3 {
  margin: 0;
  color: #1d364b;
  padding: none;
}
.close-button {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  color: black;
  font-size: 1.5rem;
}
.modal-body {
  padding: 15px 15px 0px 15px;
}
.modal-description {
  margin-bottom: 1.5rem;
  color: #666;
  line-height: 1.5;
  font-size: 0.85rem;
}
.radio-group {
  display: flex;
  flex-direction: column;
}
.radio-option {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  cursor: pointer;
  padding: 0px;
  border-radius: 6px;
  transition: all 0.2s ease;
}
.radio-label {
  flex: 1;
  line-height: 1.4;
}
.radio-label {
  color: #1d364b;
}
.text-muted {
  color: #666;
  font-size: 0.8rem;
}
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  padding: 1.5rem;
  border-top: none;
}
.xpl-button {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}
.radio-option input[type='radio'] {
  margin-top: 0.25rem;
  accent-color: var(--xpl-color-secondary-lm);
  transform: scale(1.4);
  cursor: pointer;
}
.radio-option input[type='radio']:checked {
  color: var(--xpl-color-secondary-lm);
}
</style>
