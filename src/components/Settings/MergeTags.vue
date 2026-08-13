<template>
  <section>
    <div class="display-small merge-tag-header">Merge Tags</div>
    <BbCard>
      <div class="main-wrapper">
        <div class="merge-tags-tabs-wrapper">
          <ApolloTabs id="merge-tags-tabs" v-model="tab">
            <ApolloTab target="account">Account Merge Tags</ApolloTab>
            <ApolloTab
              v-if="account?.franchise || account?.family"
              target="franchise"
            >
              HQ Merge Tags
            </ApolloTab>
          </ApolloTabs>
          <MergeTagList
            :merge-tags="filteredMergeTags"
            :should-show-content="shouldShowContent"
            :tab="tab"
            @update-merge-tag="updateMergeTag"
            @delete-merge-tag="deleteMergeTag"
            @edit-merge-tag="handleEditMergeTag"
          />
        </div>

        <div class="buttons-wrapper">
          <merge-tags-form
            ref="merge_tags_form"
            :tab="tab"
            @createMergeTag="newMergeTag"
          ></merge-tags-form>
          <span class="add-new-merge-tag-button bb-inline-block">
            <ApolloButton
              variant="secondary"
              @click.stop="openNewMergeTagDialog"
              v-if="shouldShowContent"
              ><span class="plus-icon">+</span
              >{{
                this.tab === 'franchise' ? 'Add HQ Merge Tag' : 'Add Merge Tag'
              }}</ApolloButton
            ></span
          >
          <ApolloButton
            variant="secondary"
            @click.stop="saveAllChanges"
            :disabled="!editedTags.length"
            >Save Changes</ApolloButton
          >
        </div>
      </div>
    </BbCard>

    <sync-merge-tag-modal
      :visible="syncModalVisible"
      :merge-tag="currentEditingTag"
      @close="closeSyncModal"
      @save="handleSyncModalSave"
    />
  </section>
</template>
<script>
import * as api from '@/api';
import MergeTagsForm from './MergeTagsForm.vue';
import MergeTagList from './MergeTagList.vue';
import SyncMergeTagModal from './SyncMergeTagModal.vue';

export default {
  props: ['currentAccount'],
  data() {
    return {
      loading: false,
      tab: 'account',
      merge_tag_dialog_visible: false,
      editedTags: [],
      syncModalVisible: false,
      currentEditingTag: null,
      originalMergeTags: {},
    };
  },
  components: {
    MergeTagsForm,
    MergeTagList,
    SyncMergeTagModal,
  },
  computed: {
    shouldShowContent() {
      return (
        this.tab !== 'franchise' ||
        (this.tab === 'franchise' && this.account?.franchise)
      );
    },
    account() {
      return this.currentAccount;
    },
    filteredMergeTags() {
      if (!['account', 'franchise'].includes(this.tab)) {
        return [];
      }
      return this.account.merge_tags
        .filter(({ franchise }) =>
          this.tab === 'account' ? !franchise : franchise
        )
        .sort((a, c) => a.id - c.id);
    },
  },
  mounted() {
    this.storeOriginalMergeTags();
  },

  methods: {
    storeOriginalMergeTags() {
      this.originalMergeTags = {};
      if (this.account && this.account.merge_tags) {
        this.account.merge_tags.forEach((tag) => {
          this.originalMergeTags[tag.identifier] = {
            label: tag.label,
            value: tag.value,
            identifier: tag.identifier,
          };
        });
      }
    },
    openNewMergeTagDialog() {
      this.$refs.merge_tags_form.openModal();
    },
    handleEditMergeTag(mergeTag) {
      const existingIdx = this.editedTags.findIndex(
        (tag) => tag.identifier === mergeTag.identifier
      );
      if (existingIdx !== -1) {
        this.editedTags = this.editedTags.map((tag, i) =>
          i === existingIdx ? { ...tag, ...mergeTag } : tag
        );
      } else {
        this.editedTags = [...this.editedTags, { ...mergeTag }];
      }
    },
    saveAllChanges() {
      if (
        this.account?.franchise &&
        this.tab === 'franchise' &&
        this.editedTags.length > 0
      ) {
        // Show sync modal once for all HQ merge tags
        this.syncModalVisible = true;
        // Pass null to indicate we're saving all tags
        this.currentEditingTag = null;
      } else {
        // For non-HQ tags, just save them all directly
        this.editedTags.forEach((mergeTag) => {
          this.updateMergeTag(mergeTag);
        });
        this.editedTags = [];
      }
    },
    closeSyncModal() {
      this.syncModalVisible = false;
      this.currentEditingTag = null;
    },
    handleSyncModalSave({ mergeTag, syncToChildAccounts }) {
      this.syncModalVisible = false;

      // If currentEditingTag is null, it means we're saving all tags with the same sync choice
      if (this.currentEditingTag === null) {
        // Save all edited tags with the same sync choice
        const promises = this.editedTags.map((tag) =>
          this.updateMergeTag(tag, syncToChildAccounts)
        );

        Promise.all(promises)
          .then(() => {
            this.editedTags = [];
          })
          .catch(() => {
            this.$message({
              type: 'error',
              message: 'Error updating some merge tags',
            });
          });
      } else {
        // Single tag update (fallback for backward compatibility)
        this.updateMergeTag(mergeTag, syncToChildAccounts);

        const index = this.editedTags.findIndex(
          (tag) => tag.identifier === mergeTag.identifier
        );

        if (index !== -1) {
          this.editedTags.splice(index, 1);
        }
      }

      this.currentEditingTag = null;
    },
    applySyncMergeTags() {
      this.loading = true;
      api
        .syncMergeTags()
        .then((response) => {
          this.$store.dispatch('refreshUser').then(() => {
            this.$message({ type: 'success', message: response });
          });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loading = false;
        });
    },
    deleteMergeTag(mergeTag, delete_in_associated_child_accounts) {
      this.loading = true;
      api
        .deleteMergeTag(mergeTag.id, delete_in_associated_child_accounts)
        .then((response) => {
          this.$store.dispatch('refreshUser').then(() => {
            this.$message({ type: 'success', message: response });
          });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loading = false;
        });
    },
    async updateMergeTag(mergeTag, syncWithChildAccounts) {
      const originalMergeTag = this.originalMergeTags[mergeTag.identifier];

      let payload = {
        identifier: mergeTag.identifier,
      };
      if (!originalMergeTag) {
        payload = {
          identifier: mergeTag.identifier,
          label: mergeTag.label,
          value: mergeTag.value,
        };
      } else {
        if (mergeTag.label !== originalMergeTag.label) {
          payload.label = mergeTag.label;
        }
        if (mergeTag.value !== originalMergeTag.value) {
          payload.value = mergeTag.value;
        }
      }

      // Add sync_with_child_accounts parameter for franchise accounts
      if (
        this.account?.franchise &&
        this.tab === 'franchise' &&
        syncWithChildAccounts
      ) {
        payload.sync_with_child_accounts = true;
      }

      this.loading = true;
      await api
        .updateMergeTag(mergeTag.id, payload)
        .then((response) => {
          this.$store.dispatch('refreshUser').then(() => {
            this.$message({ type: 'success', message: response });
            this.storeOriginalMergeTags();
          });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loading = false;
        });

      this.merge_tag_label_update_id = null;
      this.merge_tag_dialog_visible = false;
    },
    newMergeTag(data) {
      if (
        data.value &&
        data.type === 'url' &&
        !data.value.toLowerCase().startsWith('https')
      ) {
        const http = 'https://';
        const url = data.value;
        data.value = http.concat('', url);
      }
      if (!data.identifier) {
        data.identifier = data.label.toLowerCase();
      }
      if (data.identifier) {
        data.identifier = data.identifier.trim().replaceAll(' ', '_');
      }
      const payload = {
        identifier: data.identifier,
        label: data.label,
        value: data.value,
        franchise: this.tab === 'franchise',
      };
      if (!data.identifier || !data.label) {
        this.$message({ type: 'error', message: 'Please provide a label.' });
        return;
      }
      if (!data.identifier.match(/^[0-9a-zA-Z-_]+$/)) {
        this.$message({
          type: 'error',
          message: 'Only alphanumeric characters, "-" and "_" are allowed.',
        });
        return;
      }
      this.loading = true;
      api
        .newMergeTag(payload)
        .then((response) => {
          this.$store.dispatch('refreshUser').then(() => {
            this.$message({ type: 'success', message: response });
            data.identifier = null;
            data.label = null;
            data.value = null;
          });
          if (this.account?.franchise && this.tab === 'franchise') {
            this.applySyncMergeTags();
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loading = false;
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.main-wrapper {
  display: flex;
  flex-direction: row;
  width: 100%;
  justify-content: space-between;
  gap: 100px;
}
.buttons-wrapper {
  display: flex;
  flex-direction: row;
  .add-new-merge-tag-button {
    .plus-icon {
      font-weight: 500;
      font-size: 16px;
      margin-right: 4px;
    }
  }
}
.merge-tag-header {
  margin-bottom: 1rem;
}
.merge-tags-tabs-wrapper {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
</style>
