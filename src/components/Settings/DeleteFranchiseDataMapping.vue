<template>
  <div
    v-if="!hasUsageDataLoaded"
    key="delete-modal-loading"
    id="delete-association-modal"
    class="modal show delete-association-modal"
    style="display: block"
  >
    <div class="modal-dialog">
      <div v-loading="true"></div>
    </div>
  </div>

  <ApolloSlideOut
    v-else-if="hasBlockingUsage"
    key="usage-sidebar"
    :is-open="true"
    :show-footer="true"
    :backdrop="true"
    @isOpenChange="handleUsageSidebarOpenChange"
  >
    <template #title>
      <div id="modal-header-title" class="modal-header-title">
        <img
          src="https://assets.brandbot.com/public/icons/apps/warning.svg"
          alt="triangle-warning"
        />
        <div>This Mapping is in Use</div>
      </div>
    </template>
    <template #content>
      <div class="usage-sidebar-content" v-loading="loading">
        <div v-if="!loading">
          <div v-if="campaignUsage?.length" class="usage-section">
            <div id="campaign-section-title" class="usage-section-title">
              This Mapping is Used in Your Campaigns
            </div>
            <ul id="campaigns-list" class="campaigns-list">
              <li
                v-for="item in campaignUsage"
                :key="'c-' + (item.uuid || item.name)"
              >
                <ApolloButton
                  v-if="item.uuid"
                  class="usage-link-button"
                  variant="secondary"
                  :link="true"
                  type="button"
                  :data-testid="'campaign-usage-link-' + item.uuid"
                  @click="openCampaign(item)"
                >
                  {{ item.name }}
                </ApolloButton>
                <span v-else>{{ item.name }}</span>
              </li>
            </ul>
          </div>
          <div v-if="segmentUsage?.length" class="usage-section">
            <div id="segment-section-title" class="usage-section-title">
              This Mapping is Used in Your Segments
            </div>
            <ul id="segments-list" class="campaigns-list">
              <li
                v-for="item in segmentUsage"
                :key="'s-' + (item.uuid || item.name)"
              >
                <ApolloButton
                  v-if="item.uuid"
                  class="usage-link-button"
                  variant="secondary"
                  :link="true"
                  type="button"
                  :data-testid="'segment-usage-link-' + item.uuid"
                  @click="openSegment(item)"
                >
                  {{ item.name }}
                </ApolloButton>
                <span v-else>{{ item.name }}</span>
              </li>
            </ul>
          </div>
          <div v-if="landingPageUsage?.length" class="usage-section">
            <div id="landing-pages-section-title" class="usage-section-title">
              This Mapping is Used in Your Landing Pages
            </div>
            <ul id="landing-pages-list" class="campaigns-list">
              <li
                v-for="item in landingPageUsage"
                :key="'lp-' + (item.uuid || item.name)"
              >
                <ApolloButton
                  v-if="item.uuid"
                  class="usage-link-button"
                  variant="secondary"
                  :link="true"
                  type="button"
                  :data-testid="'landing-page-usage-link-' + item.uuid"
                  @click="openLandingPage(item)"
                >
                  {{ item.name }}
                </ApolloButton>
                <span v-else>{{ item.name }}</span>
              </li>
            </ul>
          </div>
          <div v-if="formUsage?.length" class="usage-section">
            <div id="forms-section-title" class="usage-section-title">
              This Mapping is Used in Your Forms
            </div>
            <ul id="forms-list" class="campaigns-list">
              <li
                v-for="item in formUsage"
                :key="'f-' + (item.uuid || item.name)"
              >
                <ApolloButton
                  v-if="item.uuid"
                  class="usage-link-button"
                  variant="secondary"
                  :link="true"
                  type="button"
                  :data-testid="'form-usage-link-' + item.uuid"
                  @click="openForm(item)"
                >
                  {{ item.name }}
                </ApolloButton>
                <span v-else>{{ item.name }}</span>
              </li>
            </ul>
          </div>
          <div v-if="waiverUsage?.length" class="usage-section">
            <div id="waivers-section-title" class="usage-section-title">
              This Mapping is Used in Your Waivers
            </div>
            <ul id="waivers-list" class="campaigns-list">
              <li
                v-for="item in waiverUsage"
                :key="'w-' + (item.uuid || item.name)"
              >
                <ApolloButton
                  v-if="item.uuid"
                  class="usage-link-button"
                  variant="secondary"
                  :link="true"
                  type="button"
                  :data-testid="'waiver-usage-link-' + item.uuid"
                  @click="openWaiver(item)"
                >
                  {{ item.name }}
                </ApolloButton>
                <span v-else>{{ item.name }}</span>
              </li>
            </ul>
          </div>
          <div id="usage-instructions">
            Please update the conditions of
            {{ usageInstructionPhrase }} before deleting this mapping.
          </div>
        </div>
      </div>
    </template>
    <template #secondary>
      <ApolloButton variant="secondary" @click="closeUsageSidebar">
        Cancel
      </ApolloButton>
    </template>
  </ApolloSlideOut>

  <div
    v-else-if="hasUsageDataLoaded"
    key="delete-modal"
    id="delete-association-modal"
    class="modal show delete-association-modal"
    style="display: block"
  >
    <div class="modal-dialog">
      <div class="bb-container" v-loading="loading">
        <div v-if="!loading" class="modal-content">
          <div class="modal-header">
            <div id="modal-header-title" class="modal-header-title">
              <img
                src="https://assets.brandbot.com/public/icons/apps/warning.svg"
                alt="triangle-warning"
              />
              <div>Permanently Delete</div>
            </div>
            <div
              id="close-modal-button"
              @click.stop="closeModal()"
              class="close-modal"
            >
              <ApolloIcon icon="xmark" />
            </div>
          </div>
          <div class="modal-body">
            <div id="delete-confirmation-text">
              Are you sure you want to permanently delete
              <span>{{ associationName }}</span
              >?
            </div>
            <div>
              <br />
              <span>
                This mapping is not used in any {{ noUsageTargetsText }}.
              </span>
            </div>
            <div id="checkbox-wrapper" class="checkbox-wrapper">
              <XplCheckbox
                :model-value="understandMessageChecked"
                @change="(checked) => (understandMessageChecked = checked)"
              />
              <div class="checkbox-text">
                I understand that deleting this is permanent and cannot be
                undone.
              </div>
            </div>
          </div>
          <div id="modal-footer" class="modal-footer">
            <button
              id="cancel-button"
              type="button"
              class="xpl-button xpl-button--secondary"
              @click.stop="closeModal()"
            >
              Cancel
            </button>
            <button
              id="delete-button"
              type="button"
              class="xpl-button xpl-button--warning"
              :disabled="!understandMessageChecked"
              @click.stop="deleteAssociation()"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import EventBus from '@/event-bus';
import XplCheckbox from '../lib/XplCheckbox.vue';
import ApolloButton from '../lib/ApolloButton.vue';
import ApolloSlideOut from '../lib/ApolloSlideOut.vue';
import { deleteVendorDataPoint, getVendorFranchiseMappingUsage } from '@/api';

export default {
  name: 'DeleteFranchiseDataMapping',
  props: ['associationName', 'type', 'associationId'],
  components: {
    XplCheckbox,
    ApolloButton,
    ApolloSlideOut,
  },
  data() {
    return {
      understandMessageChecked: false,
      campaignUsage: [],
      segmentUsage: [],
      landingPageUsage: [],
      formUsage: [],
      waiverUsage: [],
      loading: false,
      hasUsageDataLoaded: false,
    };
  },
  computed: {
    hasBlockingUsage() {
      const hasCampaigns = this.campaignUsage && this.campaignUsage.length > 0;
      const hasSegments = this.segmentUsage && this.segmentUsage.length > 0;
      const hasLandingPages =
        this.landingPageUsage && this.landingPageUsage.length > 0;
      const hasForms = this.formUsage && this.formUsage.length > 0;
      const hasWaivers = this.waiverUsage && this.waiverUsage.length > 0;
      return (
        hasCampaigns || hasSegments || hasLandingPages || hasForms || hasWaivers
      );
    },
    usageInstructionPhrase() {
      const targets = this.usageInstructionTargets;
      if (!targets.length) return '';
      if (targets.length === 1) return `these ${targets[0]}`;
      if (targets.length === 2) return `these ${targets[0]} and ${targets[1]}`;
      return `these ${targets.slice(0, -1).join(', ')}, and ${
        targets[targets.length - 1]
      }`;
    },
    usageInstructionTargets() {
      const targets = [];
      if (this.campaignUsage?.length) targets.push('campaigns');
      if (this.segmentUsage?.length) {
        targets.push('segments');
      }
      if (this.landingPageUsage?.length) targets.push('landing pages');
      if (this.formUsage?.length) targets.push('forms');
      if (this.waiverUsage?.length) targets.push('waivers');
      return targets;
    },
    noUsageTargetsText() {
      const targets = [
        'campaigns',
        'segments',
        'landing pages',
        'forms',
        'waivers',
      ];
      return `${targets.slice(0, -1).join(', ')}, or ${targets[targets.length - 1]}`;
    },
  },
  created() {
    this.getDataPointCampaigns();
    document.body.classList.add('stop-scroll');
  },
  beforeUnmount() {
    document.body.classList.remove('stop-scroll');
  },
  methods: {
    mapUsageRows(rows) {
      return (rows || []).map((row) => ({
        uuid: row.uuid,
        name: row.name,
      }));
    },
    async getDataPointCampaigns() {
      this.loading = true;
      try {
        const response = await getVendorFranchiseMappingUsage(
          this.type,
          this.associationId
        );
        this.campaignUsage = this.mapUsageRows(response.campaigns);
        this.segmentUsage = this.mapUsageRows(response.segments);
        this.landingPageUsage = this.mapUsageRows(response.landing_pages || []);
        this.formUsage = this.mapUsageRows(response.forms || []);
        this.waiverUsage = this.mapUsageRows(response.waivers || []);
      } catch (err) {
        this.$message({ type: 'error', message: err });
      } finally {
        this.loading = false;
        this.hasUsageDataLoaded = true;
      }
    },
    openItemPathInNewTab(item, pathPrefix) {
      if (!item?.uuid) {
        return;
      }
      const path = `${pathPrefix}/${item.uuid}`;
      const { href } = this.$router.resolve({ path });
      const opened = window.open(href, '_blank', 'noopener,noreferrer');
      if (opened) {
        this.closeModal();
      }
    },
    openCampaign(item) {
      this.openItemPathInNewTab(item, '/campaigns');
    },
    openSegment(item) {
      this.openItemPathInNewTab(item, '/contacts/lists');
    },
    openLandingPage(item) {
      this.openItemPathInNewTab(item, '/apps/landing-pages');
    },
    openForm(item) {
      this.openItemPathInNewTab(item, '/apps/forms');
    },
    openWaiver(item) {
      this.openItemPathInNewTab(item, '/apps/waivers');
    },
    handleUsageSidebarOpenChange(isOpen) {
      if (!isOpen) {
        this.closeModal();
      }
    },
    closeUsageSidebar() {
      this.handleUsageSidebarOpenChange(false);
    },
    closeModal() {
      EventBus.$emit('delete_association_modal.close');
    },
    async deleteAssociation() {
      try {
        await deleteVendorDataPoint(this.type, this.associationId);
        this.closeModal();
        this.$message({
          type: 'success',
          message: `${this.associationName} has been successfully deleted`,
        });
        EventBus.$emit('deleted_franchise_mapping');
      } catch {
        this.$message({
          type: 'error',
          message: `There was a problem deleting ${this.associationName}. Please try again`,
        });
      }
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_variables.scss';

.modal-dialog > div {
  flex-direction: column;
  width: 100%;
}

.modal {
  display: block !important;
}

.delete-association-modal {
  display: flex !important;
  align-items: center;
  justify-content: center;
}

.modal-dialog {
  margin: 0;
  width: 40rem;
  max-width: 40rem;
  height: auto;
  display: flex;
  align-items: center;
}

.modal-content {
  border-radius: 16px;
}

.modal .modal-content .modal-body {
  overflow-y: visible;
}
.modal-header {
  border: none;
}
.modal-header-title {
  display: flex;
  color: $base-modal-title-color;
  font-size: $loose-font-size;
  img {
    margin-right: 5px;
  }
}
.modal-footer {
  display: flex;
  justify-content: flex-end !important;
  background-color: white !important;
  border: none;
  border-radius: 0px 0px 16px 16px !important;
}

.usage-sidebar-content {
  max-height: calc(100vh - 180px);
  overflow-y: auto;
  padding-right: 4px;
}

::v-deep .xpl-backdrop--fixed {
  z-index: 2000 !important;
  background-color: rgba(97, 112, 128, 0.8) !important;
  opacity: 1 !important;
}
.checkbox-wrapper {
  display: flex;
  align-items: center;
  margin-top: 15px;
  .checkbox-text {
    margin-left: 10px;
  }
}
.campaigns-list {
  margin-top: 10px;
}
.usage-link-button {
  padding: 0;
  min-height: auto;
  height: auto;
}
.usage-link-button:hover {
  cursor: pointer;
  text-decoration: underline;
  color: var(--xpl-color-action-primary-lm);
}
.usage-section {
  margin-top: 16px;
  &:first-of-type {
    margin-top: 0;
  }
}
.usage-section-title {
  font-weight: 600;
  margin-bottom: 4px;
}
#usage-instructions {
  margin-top: 16px;
}
.close-modal {
  cursor: pointer;
}
</style>
