<template>
  <ApolloModal
    :is-open="visible"
    @modalClosed="handleClose"
    size="medium"
    data-testid="sync-merge-tag-modal"
  >
    <template #title>Sync Changes to Child Accounts?</template>
    <template #body>
      <p class="subtext">
        You made changes to an HQ merge tag, would you like to sync these
        changes to your child accounts?
      </p>

      <ApolloCheckbox
        :model-value="syncToChildAccounts"
        @change="(value) => (syncToChildAccounts = value)"
      >
        Sync to Child Accounts
      </ApolloCheckbox>
    </template>
    <template #secondary>
      <ApolloButton @click.prevent="handleClose" variant="secondary">
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton @click.prevent="handleSave" variant="primary">
        Save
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
    visible: {
      type: Boolean,
      default: false,
    },
    mergeTag: {
      type: Object,
      default: null,
    },
  },
  emits: ['close', 'save'],
  data() {
    return {
      syncToChildAccounts: true,
    };
  },
  methods: {
    handleClose() {
      this.$emit('close');
    },
    handleSave() {
      this.$emit('save', {
        mergeTag: this.mergeTag,
        syncToChildAccounts: this.syncToChildAccounts,
      });
    },
  },
};
</script>
