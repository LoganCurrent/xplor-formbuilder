<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Add to Campaign
            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <BBForm>
              <label>Campaign</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="campaignId"
                  placeholder="Select a campaign"
                  style="width: 100%"
                  :choices="campaignChoices"
                />
              </BBFormItem>
            </BBForm>
          </div>
          <div class="modal-footer">
            <span></span>
            <ApolloButton
              variant="primary"
              @click.stop="addToCampaign"
              :loading="loading"
              :disabled="!campaignId"
              >Add</ApolloButton
            >
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['contacts', 'allContacts', 'contactListId'],
  data() {
    return {
      loading: false,
      campaignId: null,
      campaigns: [],
    };
  },
  created() {
    this.fetchCampaigns();
  },
  computed: {
    campaignChoices() {
      return this.campaigns.map((item) => ({
        label: item.name,
        value: item.id,
      }));
    },
  },
  methods: {
    fetchCampaigns() {
      api
        .getCampaignsSmall()
        .then((response) => {
          this.campaigns = response.campaigns;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    addToCampaign() {
      const payload = {
        campaign_id: this.campaignId,
        contact_ids: this.contacts.map((c) => c.id),
        all_contacts: this.allContacts,
        contact_list_id: this.contactListId,
      };

      this.loading = true;

      api
        .massAddToCampaign(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.closeModal();
          this.loading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    closeModal() {
      EventBus.$emit('add_to_campaign.close');
    },
  },
};
</script>
