<template>
  <ApolloModal
    variant="warning"
    id="merge_tag_dialog"
    :is-open="delete_merge_tag_modal"
    size="medium"
    @modalClosed="delete_merge_tag_modal = false"
  >
    <template #title>Delete Merge Tag</template>
    <template #body>
      <p id="delete-merge-tag-modal-description" class="xpl-form-item">
        Are you sure you want to delete <strong>{{ mergeTag?.label }}</strong
        >?
      </p>
      <div class="xpl-form-item" v-if="tab && tab === 'franchise'">
        <ApolloCheckbox
          id="delete-in-associated-child-accounts-checkbox"
          :checked="delete_in_associated_child_accounts"
          @change="(value) => (delete_in_associated_child_accounts = value)"
        >
          Include deletion in synced Child Accounts
        </ApolloCheckbox>
      </div>
    </template>
    <template #secondary>
      <ApolloButton
        id="auto-campaign-cancel-button"
        @click.prevent="handleCancel"
        variant="secondary"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        id="auto-campaign-create-button"
        @click.prevent="handleConfirm"
        variant="primary"
        state="warning"
      >
        Delete
      </ApolloButton>
    </template>
  </ApolloModal>
</template>
<script>
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';

export default {
  components: {
    ApolloModal,
    ApolloButton,
    ApolloCheckbox,
  },
  props: {
    mergeTag: {
      type: Object,
      default: () => ({}),
    },
    tab: {
      type: String,
      required: true,
    },
  },
  emits: ['handleDelete'],
  data() {
    return {
      delete_merge_tag_modal: false,
      delete_in_associated_child_accounts: false,
    };
  },
  methods: {
    openModal() {
      this.delete_merge_tag_modal = true;
    },
    handleCancel() {
      this.delete_merge_tag_modal = false;
      this.delete_in_associated_child_accounts = false;
    },
    handleConfirm() {
      this.$emit('handleDelete', this.delete_in_associated_child_accounts);
      this.delete_merge_tag_modal = false;
      this.delete_in_associated_child_accounts = false;
    },
  },
};
</script>
<style lang="scss" scoped>
.dialog-text {
  text-align: left;
}
.delete-button:hover {
  color: white;
}
</style>
