<template>
  <transition name="fade">
    <div
      class="modal show add-segment-modal"
      style="display: block"
      @click="closeModal"
    >
      <div class="modal-dialog" @click.stop>
        <div class="modal-content">
          <div class="modal-body">
            <h2>Add a Segment</h2>
            <div class="add-segment-modal__form">
              <div class="add-segment-modal__select">
                <label>Select a segment from the dropdown</label>
                <ApolloFilterableSelect
                  v-model="campaign_contact_list"
                  placeholder="Start typing to find your segment"
                  :choices="segmentChoices"
                  value-key="uuid"
                  :loading="listsLoading"
                  :remote-search="true"
                  :remote-search-debounce-ms="300"
                  :remote-total="segmentsTotal"
                  @search="handleSearch"
                />
              </div>
              <div class="buttons">
                <ApolloButton variant="secondary" @click="closeModal">
                  Close
                </ApolloButton>
                <ApolloButton
                  data-testid="add-segment-btn"
                  @click="addSegment"
                  :loading="loading"
                  :disabled="!campaign_contact_list"
                >
                  Add Segment
                </ApolloButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';

export default {
  props: ['uuid'],
  data() {
    return {
      campaign: null,
      loading: false,
      campaign_contact_list: null,
      contact_lists: [],
      listsLoading: false,
      searchQuery: '',
      segmentsTotal: null,
    };
  },
  mounted() {
    api
      .getCampaign(this.$props.uuid)
      .then((response) => {
        this.campaign = response.campaign;
      })
      .catch(() => {
        this.$message({
          type: 'error',
          message: 'Error fetching campaign data.',
        });
      });

    this.fetchSegments();
  },
  computed: {
    segmentChoices() {
      return this.contact_lists.filter(this.isVisible).map((l) => ({
        label:
          l.subscribed != null
            ? `${l.name} (${this.$filters.prettyNumber(l.subscribed)})`
            : l.name,
        value: l,
      }));
    },
  },
  methods: {
    isVisible(contactList) {
      return !(
        contactList.name.startsWith('cait-realtime-test') &&
        !this.$store.getters.isStaff
      );
    },
    async fetchSegments(query = '') {
      this.listsLoading = true;
      try {
        const response = await api.getSegmentsPaginated({
          page: 1,
          limit: 20,
          query: query || '',
        });

        const lists = response.contact_lists || [];
        this.contact_lists = lists;
        this.segmentsTotal =
          response.meta && typeof response.meta.total === 'number'
            ? response.meta.total
            : null;
      } catch {
        this.$message({
          type: 'error',
          message: 'Error fetching contact lists.',
        });
      } finally {
        this.listsLoading = false;
      }
    },
    handleSearch(query) {
      this.searchQuery = typeof query === 'string' ? query : '';
      this.fetchSegments(this.searchQuery);
    },
    async addSegment() {
      if (!this.campaign_contact_list) return;

      const payload = {
        campaign_id: this.campaign.id,
        all_contacts: true,
        contact_list_id: this.campaign_contact_list.id,
      };
      this.loading = true;
      try {
        const response = await api.massAddToCampaign(payload);
        this.$message({ type: 'success', message: response.message });
        this.campaign_contact_list = null;
        this.loading = false;
        this.closeModal();
      } catch (err) {
        this.$message({ type: 'error', message: err });
        this.loading = false;
      }
    },
    closeModal() {
      EventBus.$emit('add_segment_modal.close');
    },
  },
};
</script>

<style lang="scss" scoped>
@import 'src/scss/global/_new_main.scss';

h2,
p {
  margin-top: 0.5rem;
}

h2 {
  margin-bottom: 3rem;
  font-weight: 600;
}

h2,
label {
  color: black;
}

label {
  font-size: 0.9rem;
  font-weight: 500;
}

.add-segment-modal .modal-body {
  overflow-y: visible;
  padding: 1.5rem 2rem;
  display: flex;
  flex-direction: column;
}

.modal-dialog {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-content {
  min-height: 50vh;
  min-width: 40vw;
  overflow-y: visible;
}

.add-segment-modal__form {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 50px;
  justify-content: space-between;
  flex-grow: 1;
}

.add-segment-modal .add-segment-modal__select {
  width: 100%;
}

.add-segment-modal .buttons {
  width: 100%;
  display: flex;
  justify-content: flex-end;

  .xpl-button--primary:not(.is-disabled):hover {
    color: white;
  }
}
</style>
