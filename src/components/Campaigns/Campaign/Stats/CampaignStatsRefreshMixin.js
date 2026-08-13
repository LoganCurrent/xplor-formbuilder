import EventBus from '@/event-bus';

export default {
  methods: {
    refreshContactsFromCampaignStatChange(payload) {
      if (typeof this.fetchContacts !== 'function') {
        return;
      }

      const usePayloadPage =
        payload != null &&
        Object.prototype.hasOwnProperty.call(payload, 'page');
      const usePayloadQuery =
        payload != null &&
        Object.prototype.hasOwnProperty.call(payload, 'query');

      const page = usePayloadPage
        ? payload.page
        : (() => {
            const c = this.contacts;
            if (
              c != null &&
              typeof c === 'object' &&
              !Array.isArray(c) &&
              c.current_page != null
            ) {
              return c.current_page;
            }
            if (typeof this.contactsCurrentPage === 'number') {
              return this.contactsCurrentPage;
            }
            return 0;
          })();
      const query = usePayloadQuery ? payload.query : (this.query ?? '');

      this.fetchContacts(page, query);
    },
  },
  mounted() {
    EventBus.$on(
      'campaign.change.stat_values',
      this.refreshContactsFromCampaignStatChange
    );
  },
  beforeUnmount() {
    EventBus.$off(
      'campaign.change.stat_values',
      this.refreshContactsFromCampaignStatChange
    );
  },
};
