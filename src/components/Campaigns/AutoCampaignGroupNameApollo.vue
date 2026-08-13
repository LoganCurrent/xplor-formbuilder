<template>
  <ApolloModal
    :is-open="new_auto_campaign_group_modal"
    size="medium"
    @modalClosed="new_auto_campaign_group_modal = false"
  >
    <template #title>New</template>
    <template #body>
      <div class="xpl-form-item">
        <ApolloInput
          id="auto-campaign-group-name-input"
          v-model="groupName"
          label="Automation Group Name"
          placeholder="Enter group name"
          required
          type="text"
          @input="(value) => (groupName = value)"
        />
      </div>

      <div class="xpl-form-item" v-if="$store.getters.isHQ">
        <ApolloCheckbox
          id="auto-campaign-group-sync-checkbox"
          v-model="isChecked"
          label="Sync all child accounts"
          @change="(value) => (isChecked = value)"
        />
      </div>
    </template>
    <template #secondary>
      <ApolloButton
        id="auto-campaign-group-close-button"
        @click="handleCancel"
        variant="secondary"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton id="auto-campaign-create-button" @click="handleConfirm">
        Create
      </ApolloButton>
    </template>
  </ApolloModal>
</template>

<script>
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';

export default {
  components: {
    ApolloModal,
    ApolloInput,
    ApolloCheckbox,
    ApolloButton,
  },
  data() {
    return {
      new_auto_campaign_group_modal: false,
      groupName: '',
      isChecked: false,
    };
  },
  emits: ['createGroup'],
  methods: {
    /**
     * Opens the modal dialog for creating a new auto-campaign group.
     * Resets the `groupName` and `isChecked` fields to their default values.
     */
    openModal() {
      this.new_auto_campaign_group_modal = true;
      this.groupName = '';
      this.isChecked = false;
    },
    /**
     * Closes the modal dialog without performing any actions.
     * This function is triggered when the user clicks the "Cancel" button.
     */
    handleCancel() {
      this.new_auto_campaign_group_modal = false;
    },
    /**
     * Validates the input, emits a `createGroup` event, and closes the modal dialog.
     * If the group name is less than 2 characters, an error message is displayed.
     * Otherwise, emits the `createGroup` event with the group name and sync status.
     */
    handleConfirm() {
      if (this.groupName.length < 2) {
        this.$message({ type: 'error', message: 'Group name is too short.' });
        return;
      }
      this.$emit('createGroup', {
        name: this.groupName,
        sync_all_child_accounts: this.isChecked,
      });
      this.new_auto_campaign_group_modal = false;
    },
  },
};
</script>
