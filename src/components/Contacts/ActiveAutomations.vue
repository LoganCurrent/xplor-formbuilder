<template>
  <div class="active-automations-container">
    <h2 class="section-title">Active Automations</h2>

    <div v-if="loading" class="loading-container">
      <div class="loading-message">Loading automations...</div>
    </div>

    <div v-else-if="error" class="error-container">
      <div class="error-message">{{ error }}</div>
    </div>

    <div v-else-if="automations.length === 0" class="empty-container">
      <div class="empty-message">No active automations</div>
    </div>

    <div v-else class="automations-list">
      <div
        class="automation-item"
        v-for="automation in automations"
        :key="automation.id"
        :id="`automation-item-${automation.id}`"
      >
        <div class="automation-status-and-name">
          <img
            v-if="isPaused(automation)"
            src="https://assets.brandbot.com/public/icons/apps/dnd.svg"
            alt="DND"
            class="status-icon"
          />
          <img
            v-else-if="
              doNotDisturbUntil(automation) ||
              doNotDisturbIndefinitely(automation)
            "
            src="https://assets.brandbot.com/public/icons/apps/dnd.svg"
            alt="DND"
            class="status-icon"
          />
          <img
            v-else
            src="https://assets.brandbot.com/public/icons/apps/repeat.svg"
            alt="Active"
            class="status-icon"
          />
          <div class="automation-name">
            <div
              :id="`automation-name-${automation.id}`"
              :title="automation.name"
            >
              {{ automation.name }}
              <div
                v-if="doNotDisturbUntil(automation)"
                class="small text-muted"
              >
                {{ 'Do not Disturb until: ' }}
                <span class="text-muted font-weight-semibold">
                  {{ $filters.humanDateDayMonthYear(automation.dnd_until) }}
                </span>
              </div>
              <div
                v-if="doNotDisturbIndefinitely(automation)"
                class="small text-muted"
              >
                {{ 'Do not Disturb indefinitely ' }}
              </div>
            </div>
          </div>
          <div v-if="automation?.dnd_note" class="note-icon">
            <xpl-tooltip
              :text="automation?.dnd_note"
              position="top-middle"
              hide-arrow="false"
            >
              <xpl-icon
                icon="comment-alt"
                size="30"
                background-color="transparent"
              ></xpl-icon>
            </xpl-tooltip>
          </div>
        </div>
        <div class="automation-menu-container">
          <div
            class="automation-menu-trigger"
            @click.stop="toggleMenu(automation)"
            :id="`automation-menu-trigger-${automation.id}`"
          >
            <img
              src="https://assets.brandbot.com/public/icons/apps/kebab.svg"
              alt="Menu"
              class="kebab-icon"
            />
          </div>
          <div
            class="automation-menu"
            v-if="automation.showMenu"
            v-click-away="closeMenu"
            :id="`automation-menu-${automation.id}`"
          >
            <div
              class="automation-menu-item"
              @click.stop="goToAutomation(automation)"
              id="go-to-automation-button"
            >
              Go to Automation
            </div>
            <div
              v-if="!automation.in_dnd_mode"
              :class="['automation-menu-item']"
              @click.stop="!automation.in_dnd_mode && toggleDND()"
              id="turn-on-dnd-button"
            >
              Turn on Do Not Disturb
            </div>
            <div
              v-if="automation.in_dnd_mode"
              :class="['automation-menu-item']"
              @click.stop="automation.in_dnd_mode && toggleUnmuteDND()"
              id="unmute-turn-on-dnd-button"
            >
              Unmute Do Not Disturb
            </div>
            <div
              class="automation-menu-item remove-item"
              @click.stop="removeFromAutomation(automation)"
              id="remove-from-automation-button"
            >
              Remove from Automation
            </div>
          </div>
        </div>
      </div>
    </div>

    <DoNotDisturbModal
      data-testid="do-not-disturb-modal"
      v-if="showDoNotDisturbModal"
      :campaign="activeAutomation"
      :selectedContacts="[contactId]"
      :refreshContent="fetchCampaigns"
    />
    <UnmuteDoNotDisturbModal
      data-testid="unmute-do-not-disturb-modal"
      v-if="showUnmuteDoNotDisturbModal"
      :campaign="activeAutomation"
      :selectedContacts="[contactId]"
      :refreshContent="fetchCampaigns"
    />

    <RemoveFromCampaignConfirmationModal
      data-testid="remove-from-campaign-confirmation-modal"
      v-if="showRemoveFromCampaignConfirmationModal"
      :campaign="activeAutomation"
      :selectedContacts="[contactId]"
      :deleteFromCampaign="deleteFromCampaign"
    />
  </div>
</template>

<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import { buildAccountScopedHref } from '@/utils/router';
import DoNotDisturbModal from '../Campaigns/Campaign/DoNotDisturbModal.vue';
import RemoveFromCampaignConfirmationModal from '../Campaigns/Campaign/RemoveFromCampaignConfirmationModal.vue';
import DnDModalActions from '../Campaigns/Campaign/Stats/DnDModalActions';
import UnmuteDoNotDisturbModal from '../Campaigns/Campaign/UnmuteDoNotDisturbModal.vue';

export default {
  name: 'ActiveAutomations',
  mixins: [DnDModalActions],
  components: {
    DoNotDisturbModal,
    UnmuteDoNotDisturbModal,
    RemoveFromCampaignConfirmationModal,
  },
  props: {
    contactUuid: {
      type: String,
      required: true,
    },
    contactId: {
      type: Number,
      required: true,
    },
  },
  data() {
    return {
      automations: [],
      loading: true,
      error: null,
      showDoNotDisturbModal: false,
      showUnmuteDoNotDisturbModal: false,
      activeAutomation: null,
      showRemoveFromCampaignConfirmationModal: false,
    };
  },
  mounted() {
    this.fetchCampaigns();
  },
  methods: {
    fetchCampaigns() {
      this.loading = true;
      this.error = null;
      api
        .getContactCampaigns(this.contactUuid)
        .then((response) => {
          this.automations = response.campaigns.map((campaign) => ({
            ...campaign,
            showMenu: false,
          }));
        })
        .catch(() => {
          this.error = 'Failed to load automations';
        })
        .finally(() => {
          this.loading = false;
        });
    },
    toggleMenu(automation) {
      this.automations.forEach((item) => {
        if (item.id !== automation.id) {
          item.showMenu = false;
        }
      });
      automation.showMenu = !automation.showMenu;
      this.activeAutomation = automation;
    },
    closeMenu() {
      this.automations.forEach((automation) => {
        automation.showMenu = false;
      });
      if (
        !this.showDoNotDisturbModal &&
        !this.showUnmuteDoNotDisturbModal &&
        !this.showRemoveFromCampaignConfirmationModal
      ) {
        this.activeAutomation = null;
      }
    },
    goToAutomation(automation) {
      window.location.href = buildAccountScopedHref(
        `/campaigns/${automation.uuid}`
      );
      this.closeMenu();
    },
    toggleDND() {
      this.showDoNotDisturbModal = true;
    },
    toggleUnmuteDND() {
      this.showUnmuteDoNotDisturbModal = true;
    },
    removeFromAutomation() {
      this.showRemoveFromCampaignConfirmationModal = true;
    },

    doNotDisturbUntil(automation) {
      return (
        automation.dnd_start &&
        automation.dnd_until !== null &&
        automation.in_dnd_mode
      );
    },

    doNotDisturbIndefinitely(automation) {
      return (
        automation.dnd_start &&
        automation.dnd_until === null &&
        automation.in_dnd_mode
      );
    },

    isActive(automation) {
      return (
        automation.turned_on_at &&
        !automation.paused_at &&
        !automation.deleted_at
      );
    },
    isPaused(automation) {
      return !!automation.paused_at;
    },
    deleteFromCampaign(permanentlyRemove = false) {
      this.loading = true;

      const payload = {
        contact_ids: [this.contactId],
        permanently_remove: permanentlyRemove,
      };

      api
        .deleteContactsFromCampaign(this.activeAutomation.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchCampaigns();
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        })
        .finally(() => {
          this.loading = false;
          if (this.$store.getters.featureFlags.enableRemoveFromCampaign) {
            EventBus.$emit('remove_from_campaign_confirmation_modal.close');
          }
        });
    },
  },
};
</script>

<style scoped>
.text-muted {
  color: #6a6d7d;
  margin-top: 4px;
}

.text-muted.font-weight-semibold {
  font-weight: 600;
}

.active-automations-container {
  width: 100%;
  padding: 24px;
}
.section-title {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 24px;
  color: #302d3b;
}
.loading-container,
.error-container,
.empty-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 200px;
}
.loading-message,
.error-message,
.empty-message {
  color: #999;
  font-size: 16px;
}
.error-message {
  color: #ff4d4f;
}
.automations-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.automation-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid #d9d9d9;
  box-sizing: border-box;
  transition: all 0.2s ease;
  background-color: white;
}
.automation-item:hover {
  border-color: #d9d9d9;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}
.automation-status-and-name {
  display: flex;
  align-items: center;
  gap: 12px;
  width: calc(100% - 37px);
}
.status-icon {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
}
.automation-name {
  font-size: 14px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 700px;
}
.automation-menu-container {
  position: relative;
}
.automation-menu-trigger {
  cursor: pointer;
  display: flex;
  padding: 6px;
}
.kebab-icon {
  height: 15px;
}
.automation-menu {
  position: absolute;
  right: 0;
  top: 35px;
  background: white;
  border: 1px solid #eee;
  border-radius: 6px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
  z-index: 10;
  min-width: 220px;
  overflow: hidden;
}
.automation-menu-item {
  padding: 10px 16px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s ease;
}
.automation-menu-item:hover {
  background-color: #f5f5f5;
}
.automation-menu-item.remove-item {
  color: #ff4d4f;
}
.automation-menu-item.remove-item:hover {
  background-color: #fff1f0;
}
.disabled {
  pointer-events: none;
  opacity: 0.5;
  cursor: not-allowed;
}
.note-icon {
  margin-left: auto;
}
</style>
