<template>
  <ApolloModal
    :is-open="true"
    size="medium"
    @modalClosed="closeModal"
    data-testid="remove-from-campaign-confirmation-modal"
  >
    <template #title>Remove From Automation Confirmation</template>
    <template #body>
      <div class="modal-body">
        <span class="modal-description">
          Select your desired removal option
        </span>
        <div class="modal-description">
          <xpl-radio
            data-test-temporary-remove-from-campaign-radio-button
            :checked="!permanentlyRemove"
            @click.stop="permanentlyRemove = false"
            >Remove from automation now but allow re-entry if they meet the
            rules in the future
          </xpl-radio>
          <xpl-radio
            data-test-permanently-remove-from-campaign-radio-button
            :checked="permanentlyRemove"
            @click.stop="permanentlyRemove = true"
            >Remove from automation now and prevent the contact(s) from future
            automated re-entry</xpl-radio
          >
        </div>

        <xpl-checkbox
          :checked="isChecked"
          @change="isChecked = !isChecked"
          class="modal-checkbox"
        >
          I acknowledge once a contact is removed, this action can't be
          undone</xpl-checkbox
        >
      </div>
    </template>
    <template #secondary>
      <ApolloButton
        data-test-cancel-button
        variant="secondary"
        @click="closeModal"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        data-test-continue-button
        variant="primary"
        state="warning"
        @click="deleteFromCampaign(permanentlyRemove)"
        :loading="loading"
        :disabled="!isChecked"
      >
        Remove
      </ApolloButton>
    </template>
  </ApolloModal>
</template>

<script>
import EventBus from '@/event-bus';
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';

export default {
  props: ['campaign', 'selectedContacts', 'deleteFromCampaign', 'loading'],
  components: {
    ApolloModal,
    ApolloButton,
  },
  data() {
    return {
      isChecked: false,
      permanentlyRemove: false,
    };
  },

  methods: {
    closeModal() {
      EventBus.$emit('remove_from_campaign_confirmation_modal.close');
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'src/scss/global/_new_main.scss';

.modal-body {
  padding: 1.625rem 2.0625rem 1.25rem 2.0625rem;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  overflow-y: visible;
}

.modal-title {
  margin-bottom: 1.9375rem;
  font-weight: 500;
  font-size: var(--xpl-size-font-title-4);
}

.modal-description {
  margin-bottom: 1rem;
  font-weight: 400;
  font-size: var(--xpl-size-font-body);
  :last-child {
    margin-bottom: 11px;
  }
}

.xpl-checkbox-radio-container {
  margin-bottom: 1.25rem;

  ::v-deep(.xpl-label) {
    margin-bottom: 0;
    margin-left: 12px;
    padding-left: 0px;
  }
}

.modal-checkbox {
  margin-left: 1rem;
}

::v-deep(.xpl-modal) {
  .tertiary,
  .secondary,
  .primary {
    display: inline-block;
    margin-left: 1.25rem;
  }

  .tertiary:first-child,
  .secondary:first-child {
    margin-left: 0;
  }
}
</style>
