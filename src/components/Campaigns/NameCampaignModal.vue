<template>
  <transition name="fade">
    <div class="modal show" style="display: block">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span></span>
            Name this Automation

            <div class="btn-close-wrapper" @click.stop="closeModal">
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <form @submit.prevent>
              <div class="form-group">
                <label for="name">Name</label>
                <input
                  type="text"
                  id="name"
                  v-model="name"
                  class="form-control"
                  placeholder="Name"
                  @keyup.enter="createCampaign"
                />
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <span></span>
            <button
              type="submit"
              class="xpl-button xpl-button--primary"
              ref="createButton"
              @click.stop="createCampaign"
            >
              Create
            </button>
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
  props: {
    template: {
      default: null,
    },
    folderId: {
      type: [Number, String],
      default: null,
    },
  },
  data() {
    return {
      name: this.template ? this.template.name : '',
    };
  },
  methods: {
    closeModal() {
      EventBus.$emit('auto_campaigns.create_modal.close');
    },
    assignToFolder(campaignId) {
      if (!this.folderId) {
        return Promise.resolve();
      }

      const payload = {
        campaign_ids: [campaignId],
        campaign_folder_id: this.folderId,
      };

      return api.linkCampaignToGroup(payload);
    },
    async handleCreateSuccess(response) {
      if (this.folderId) {
        try {
          await this.assignToFolder(response.campaign.id);
        } catch (err) {
          this.$message({
            type: 'warning',
            message: err,
          });
        }
      }

      this.$message({ type: 'success', message: response.message });
      this.$router.push(`/campaigns/${response.campaign.uuid}`);
    },
    resetCreateButton(originalInner) {
      this.$refs.createButton.innerHTML = originalInner;
      this.$refs.createButton.disabled = false;
    },
    createCampaign() {
      if (this.name.length < 2) {
        return;
      }

      const originalInner = this.$refs.createButton.innerHTML;

      this.$refs.createButton.disabled = true;
      this.$refs.createButton.innerHTML = 'Loading...';

      const payload = {
        name: this.name,
        type: 'auto',
        template: this.template
          ? JSON.stringify(this.template)
          : JSON.stringify({ payload: {} }),
      };

      api
        .createCampaign(payload)
        .then((response) => this.handleCreateSuccess(response))
        .then(() => {
          this.resetCreateButton(originalInner);
        })
        .catch((err) => {
          this.resetCreateButton(originalInner);
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
