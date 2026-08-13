<template>
  <BBForm @submit.prevent>
    <BBFormItem
      id="merge-tag-form-item"
      v-for="mergeTag in sortedMergeTags"
      :key="mergeTag.identifier"
    >
      <div class="bb-row merge-tag-row">
        <div class="bb-col" style="width: 70.83%">
          <div class="label-container">
            <div class="name-cont">
              <div
                class="label-wrapper"
                @mouseover="!editingTag && (hoveredTag = mergeTag.identifier)"
                @mouseleave="hoveredTag = null"
              >
                <span
                  :class="{
                    'edit-border': editingTag === mergeTag.identifier,
                  }"
                  :contenteditable="
                    editingTag === mergeTag.identifier &&
                    !isDefaultTag(mergeTag)
                      ? true
                      : false
                  "
                  style="cursor: default"
                  :ref="`tagLabel_${mergeTag.identifier}`"
                  :data-testid="`merge-tag-label-${mergeTag.identifier}`"
                  @blur="handleLabelBlur(mergeTag)"
                  @keydown="handleKeyDown($event, mergeTag)"
                  @input="trackLabelEdit($event, mergeTag)"
                  >{{ mergeTag.label }}</span
                >
                <ApolloIcon
                  icon="pen-2"
                  class="edit-pencil-icon"
                  @click="startEditing(mergeTag)"
                  v-if="
                    hoveredTag === mergeTag.identifier &&
                    !isDefaultTag(mergeTag) &&
                    canEdit() &&
                    !editingTag
                  "
                  :data-testid="`merge-tag-pencil-${mergeTag.identifier}`"
                />
              </div>
              <span
                v-if="isDefaultTag(mergeTag)"
                class="xpl-badge xpl-badge--inactive default-label"
                >Default</span
              >
            </div>
          </div>
          <ApolloInput
            v-model="mergeTag.value"
            :placeholder="mergeTag.label"
            @input="trackEdit(mergeTag)"
            @keydown.esc="handleInputEsc(mergeTag)"
            id="input-merge-tag"
          />
          <div class="small muted">
            Use it as such: [%{{ mergeTag.identifier }}%]
          </div>
        </div>
        <ApolloButton
          variant="subtle"
          size="sm"
          state="warning"
          class="text-danger"
          :loading="loading"
          @click.stop="deleteMergeTag(mergeTag)"
          :id="`merge-tags-delete-button-${mergeTag.identifier}`"
          v-if="shouldShowContent && shouldDisplayDeleteIcon(mergeTag)"
        >
          <img
            class="trash-icon"
            src="https://assets.brandbot.com/public/icons/apps/delete-2.svg"
          />
        </ApolloButton>
        <confirm-delete-merge-tag-modal
          ref="delete_merge_tag_modal"
          @handleDelete="handleDelete"
          :mergeTag="selectedMergeTag"
          :tab="tab"
        />
      </div>
    </BBFormItem>
  </BBForm>
</template>
<script>
import ConfirmDeleteMergeTagModal from './ConfirmDeleteMergeTagModal.vue';

export default {
  components: { ConfirmDeleteMergeTagModal },
  props: {
    mergeTags: {
      type: Array,
      required: true,
    },
    shouldShowContent: {
      type: Boolean,
      required: true,
    },
    tab: {
      type: String,
      required: true,
    },
  },
  data() {
    return {
      showDeleteModal: false,
      selectedMergeTag: null,
      loading: false,
      mergeTagDialogVisible: false,
      hoveredTag: null,
      editingTag: null,
      originalValues: {},
      originalLabels: {},
    };
  },
  computed: {
    sortedMergeTags() {
      return [...this.mergeTags].sort((a, b) => {
        if (this.isDefaultTag(a) && !this.isDefaultTag(b)) return -1;
        if (!this.isDefaultTag(a) && this.isDefaultTag(b)) return 1;
        return a.label.localeCompare(b.label);
      });
    },
  },
  emits: ['edit-merge-tag', 'delete-merge-tag'],
  methods: {
    trackEdit(mergeTag) {
      if (!this.originalValues[mergeTag.identifier]) {
        this.originalValues[mergeTag.identifier] = mergeTag.value;
      }
      this.$emit('edit-merge-tag', mergeTag);
    },
    isDefaultTag(mergeTag) {
      const defaultTags = [
        'signature',
        'business_name',
        'friendly_sms_name',
        'phone',
        'facebook_url',
        'instagram_url',
        'youtube_url',
      ];
      return defaultTags.includes(mergeTag.identifier);
    },
    canEdit() {
      return (
        this.tab === 'account' ||
        this.$store?.state?.user?.current_account?.franchise
      );
    },
    startEditing(mergeTag) {
      if (this.isDefaultTag(mergeTag) || !this.canEdit()) return;

      // Store original label value before editing
      this.originalLabels[mergeTag.identifier] = mergeTag.label;

      this.editingTag = mergeTag.identifier;
      this.$nextTick(() => {
        const labelElement = this.$refs[`tagLabel_${mergeTag.identifier}`][0];
        if (labelElement) {
          labelElement.focus();
          // Create a range at the end of the content
          const range = document.createRange();
          range.selectNodeContents(labelElement);
          range.collapse(false);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
      });
    },
    handleLabelBlur(mergeTag) {
      if (this.editingTag === mergeTag.identifier) {
        const labelElement = this.$refs[`tagLabel_${mergeTag.identifier}`][0];

        if (labelElement) {
          const newLabel = labelElement.textContent.trim();

          if (
            newLabel &&
            newLabel !== this.originalLabels[mergeTag.identifier]
          ) {
            // Create a copy with the new label for tracking changes
            const updatedMergeTag = {
              ...mergeTag,
              label: newLabel,
            };

            // Emit the edit event to track changes
            this.$emit('edit-merge-tag', updatedMergeTag);

            // Update the displayed label
            mergeTag.label = newLabel;
          } else {
            // If empty or unchanged, reset to original
            labelElement.textContent = this.originalLabels[mergeTag.identifier];

            // Always emit an event to revert any changes that may have been tracked
            const revertedMergeTag = {
              ...mergeTag,
              label: this.originalLabels[mergeTag.identifier],
              // Add a special flag to indicate this is a revert operation
              _revert: true,
            };
            this.$emit('edit-merge-tag', revertedMergeTag);

            // Reset the label to original
            mergeTag.label = this.originalLabels[mergeTag.identifier];
          }
        }

        // Clean up stored original label
        delete this.originalLabels[mergeTag.identifier];
        this.editingTag = null;
      }
    },
    handleKeyDown(event, mergeTag) {
      // Exit editing when Escape key is pressed
      if (event.key === 'Escape') {
        event.preventDefault();

        // Reset the content to original label
        const labelElement = this.$refs[`tagLabel_${mergeTag.identifier}`][0];

        if (labelElement) {
          labelElement.textContent = this.originalLabels[mergeTag.identifier];
        }

        // Always emit an event to revert any changes that may have been tracked
        // during editing session
        const revertedMergeTag = {
          ...mergeTag,
          label: this.originalLabels[mergeTag.identifier],
          // Add a special flag to indicate this is a revert operation
          _revert: true,
        };
        this.$emit('edit-merge-tag', revertedMergeTag);

        // Reset the label to original
        mergeTag.label = this.originalLabels[mergeTag.identifier];

        // Clean up the stored original label
        delete this.originalLabels[mergeTag.identifier];
        this.editingTag = null;
      }
    },
    deleteMergeTag(mergeTag) {
      this.selectedMergeTag = mergeTag;
      this.$refs.delete_merge_tag_modal[0].openModal();
    },
    handleDelete(delete_in_associated_child_accounts) {
      this.showDeleteModal = false;
      this.$emit(
        'delete-merge-tag',
        this.selectedMergeTag,
        delete_in_associated_child_accounts
      );
      this.selectedMergeTag = null;
    },
    shouldDisplayDeleteIcon(mergeTag) {
      return !this.isDefaultTag(mergeTag);
    },
    handleInputEsc(mergeTag) {
      if (this.originalValues[mergeTag.identifier]) {
        const originalValue = this.originalValues[mergeTag.identifier];

        mergeTag.value = originalValue;

        delete this.originalValues[mergeTag.identifier];
      }
    },
    trackLabelEdit(event, mergeTag) {
      if (this.editingTag === mergeTag.identifier) {
        const newLabel = event.target.textContent.trim();

        if (newLabel && newLabel !== this.originalLabels[mergeTag.identifier]) {
          // Create a copy with the new label for tracking changes
          const updatedMergeTag = {
            ...mergeTag,
            label: newLabel,
          };

          // Emit the edit event to track changes in real-time
          this.$emit('edit-merge-tag', updatedMergeTag);
        }
      }
    },
  },
};
</script>
<style scoped>
.small.muted {
  font-size: 0.875rem;
  color: #888;
}
i {
  font-size: 20px !important;
}
.merge-tag-row {
  display: flex;
  align-items: center;
  .trash-icon {
    margin-left: 20px;
    cursor: pointer;
  }
}
.label-container {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.name-cont {
  display: flex;
  flex-direction: row;
  align-items: center;
}
.edit-pencil-icon {
  color: #000;
  cursor: pointer;
  font-size: 14px !important;
  opacity: 0.7;
  margin-left: 8px;
}
.edit-pencil-icon:hover {
  opacity: 1;
}
.edit-border {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 2px 8px;
  outline: none;
}
.default-label {
  margin-left: 8px;
}
.label-edit-container {
  display: flex;
  align-items: center;
  gap: 8px;
}
.name-save {
  font-size: 12px;
  padding: 5px 15px;
  height: auto;
  margin-left: 8px;
}
.button-group {
  display: flex;
  gap: 8px;
  margin-left: 8px;
}
.label-wrapper {
  display: flex;
  align-items: center;
}
</style>
