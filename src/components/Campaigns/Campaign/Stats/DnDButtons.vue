<template>
  <div>
    <div class="actions">
      <xpl-tooltip
        v-if="disableDndButton"
        text="Some contacts are already in DND mode. Check your selection!"
        position="top-middle"
      >
        <button
          data-test-do-not-disturb-button
          type="button"
          class="xpl-button xpl-button--secondary"
          @click="openDoNotDisturbModal"
          :disabled="disableDndButton"
        >
          Do Not Disturb
        </button>
      </xpl-tooltip>
      <button
        data-test-do-not-disturb-button
        type="button"
        class="xpl-button xpl-button--secondary"
        @click="openDoNotDisturbModal"
        v-if="!disableDndButton"
      >
        Mute
      </button>
      <button
        data-test-unmute-do-not-disturb-button
        type="button"
        class="xpl-button xpl-button--secondary"
        @click="openUnmuteDoNotDisturbModal"
        :disabled="disabledUnmuteDndButton"
      >
        Unmute
      </button>
      <button
        type="button"
        class="xpl-button xpl-button--secondary xpl-button--warning"
        data-test-remove-from-campaign-button
        @click.stop="handleRemoveFromCampaign"
      >
        Remove from Campaign
      </button>
    </div>
    <DoNotDisturbModal
      data-testid="do-not-disturb-modal"
      v-if="showDoNotDisturbModal"
      :campaign="campaign"
      :selectedContacts="selectedContacts"
      :refreshContent="refreshContent"
    />
    <UnmuteDoNotDisturbModal
      data-testid="unmute-do-not-disturb-modal"
      v-if="showUnmuteDoNotDisturbModal"
      :campaign="campaign"
      :selectedContacts="selectedContacts"
      :refreshContent="refreshContent"
    />
    <RemoveFromCampaignConfirmationModal
      data-testid="remove-from-campaign-confirmation-modal"
      v-if="showRemoveFromCampaignConfirmationModal"
      :campaign="campaign"
      :selectedContacts="selectedContacts"
      :deleteFromCampaign="deleteFromCampaign"
    />
  </div>
</template>

<script>
import DoNotDisturbModal from '../DoNotDisturbModal.vue';
import RemoveFromCampaignConfirmationModal from '../RemoveFromCampaignConfirmationModal.vue';
import UnmuteDoNotDisturbModal from '../UnmuteDoNotDisturbModal.vue';
import DnDModalActions from './DnDModalActions';

export default {
  props: [
    'campaign',
    'selectedContacts',
    'deleteFromCampaign',
    'handleRemoveFromCampaign',
    'refreshContent',
    'disableDndButton',
    'disabledUnmuteDndButton',
  ],
  mixins: [DnDModalActions],
  components: {
    DoNotDisturbModal,
    UnmuteDoNotDisturbModal,
    RemoveFromCampaignConfirmationModal,
  },
  name: 'DnDButtons',
};
</script>

<style lang="scss" scoped>
.actions {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.25rem;
}
</style>
