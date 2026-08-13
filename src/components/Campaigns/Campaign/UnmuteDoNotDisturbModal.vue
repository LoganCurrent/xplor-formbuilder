<template>
  <ApolloModal
    :is-open="true"
    size="medium"
    @modalClosed="closeModal"
    data-test-unmute-do-not-disturb-modal
  >
    <template #title>Unmute Do Not Disturb Confirmation</template>
    <template #body>
      <div class="modal-description">
        Once contact is unmuted, messages and actions in the automation will
        resume.
      </div>
    </template>
    <template #secondary>
      <ApolloButton
        @click="closeModal"
        variant="secondary"
        data-test-unmute-do-not-disturb-cancel-button
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        @click="handleUnmuteDND"
        :disabled="loading"
        :loading="loading"
        variant="primary"
        data-test-unmute-do-not-disturb-modal-button
      >
        Unmute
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
    };
  },
  methods: {
    closeModal() {
      EventBus.$emit('unmute_do_not_disturb_modal.close');
    },
    async handleUnmuteDND() {
      const selectedContactIds = this.selectedContacts;

      this.loading = true;
      api
        .doNotDisturbUpdate({
          campaign_id: this.campaign.id,
          contact_ids: selectedContactIds,
          do_not_disturb: false,
        })
        .then(() => {
          this.$message({
            type: 'success',
            message: 'Contacts(s) are unmuted from DND mode',
          });
          this.closeModal();
          EventBus.$emit('campaign.change.stat_values');
          if (this.refreshContent) {
            this.refreshContent({ skipContactFetch: true });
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
@import 'src/scss/global/_new_main.scss';

.modal-description {
  margin-bottom: 1rem;
  padding: 8px 0;
  font-weight: 400;
  font-size: var(--xpl-size-font-body);
}
</style>
