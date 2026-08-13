import EventBus from '@/event-bus';

export default {
  data() {
    return {
      showDoNotDisturbModal: false,
      showUnmuteDoNotDisturbModal: false,
      showRemoveFromCampaignConfirmationModal: false,
    };
  },
  mounted() {
    EventBus.$on('do_not_disturb_modal.close', this.closeDoNotDisturbModal);
    EventBus.$on(
      'unmute_do_not_disturb_modal.close',
      this.closeUnmuteDoNotDisturbModal
    );
    EventBus.$on(
      'remove_from_campaign_confirmation_modal.close',
      this.closeRemoveFromCampaignModal
    );
    EventBus.$on('do_not_disturb_modal.open', this.openDoNotDisturbModal);
    EventBus.$on(
      'unmute_do_not_disturb_modal.open',
      this.openUnmuteDoNotDisturbModal
    );
    EventBus.$on(
      'remove_from_campaign_confirmation_modal.open',
      this.openRemoveFromCampaignModal
    );
  },
  beforeUnmount() {
    EventBus.$off('do_not_disturb_modal.close', this.closeDoNotDisturbModal);
    EventBus.$off('do_not_disturb_modal.open', this.openDoNotDisturbModal);
    EventBus.$off(
      'unmute_do_not_disturb_modal.close',
      this.closeUnmuteDoNotDisturbModal
    );
    EventBus.$off(
      'unmute_do_not_disturb_modal.open',
      this.openUnmuteDoNotDisturbModal
    );
    EventBus.$off(
      'remove_from_campaign_confirmation_modal.close',
      this.closeRemoveFromCampaignModal
    );
    EventBus.$off(
      'remove_from_campaign_confirmation_modal.open',
      this.openRemoveFromCampaignModal
    );
  },

  methods: {
    openDoNotDisturbModal() {
      this.showDoNotDisturbModal = true;
    },
    closeDoNotDisturbModal() {
      this.showDoNotDisturbModal = false;
    },
    openUnmuteDoNotDisturbModal() {
      this.showUnmuteDoNotDisturbModal = true;
    },
    closeUnmuteDoNotDisturbModal() {
      this.showUnmuteDoNotDisturbModal = false;
    },
    openRemoveFromCampaignModal() {
      this.showRemoveFromCampaignConfirmationModal = true;
    },
    closeRemoveFromCampaignModal() {
      this.showRemoveFromCampaignConfirmationModal = false;
    },
  },
};
