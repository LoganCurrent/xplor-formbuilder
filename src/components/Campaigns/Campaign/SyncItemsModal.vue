<template>
  <transition name="fade">
    <div class="modal show">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <span data-test-modal-title>Select Content</span>
            <div class="close-icon" @click="closeModal">
              <ApolloIcon icon="xmark" :size="24" />
            </div>
          </div>
          <div class="description">
            {{ modalText }}
          </div>
          <div class="selected-group">
            <div class="select-all" @click="selectAll">
              {{ selectedAll ? 'Deselect All' : 'Select All' }}
            </div>
            <div class="selected-number">
              {{ selectedNumber + ' Selected' }}
            </div>
          </div>
          <div class="modal-body">
            <div v-if="loading" class="loader-wrapper">
              <BBLoader height="0.5rem" width="3rem" />
            </div>
            <div v-else class="content-item-group">
              <xpl-list
                v-for="(item, index) in contentItems"
                :key="item.id"
                class="content-item"
              >
                <div class="selection">
                  <XplCheckbox
                    :model-value="item.isSelected"
                    :disabled="isItemDisabledForLive(item)"
                    @change="(checked) => onSelect(index, checked)"
                  />
                  <div class="item-info">
                    <div class="item-title">{{ item.title }}</div>
                    <div
                      class="synced-accounts-count"
                      v-if="hasSelectedAccounts(item) && actionType === 'live'"
                    >
                      {{ getSelectedAccountsCount(item) }} Selected
                      {{
                        getSelectedAccountsCount(item) === 1
                          ? 'Account'
                          : 'Accounts'
                      }}
                    </div>
                  </div>
                </div>
                <xpl-badge
                  class="badge"
                  :variant="
                    item.type === 'email' || item.type === 'sms'
                      ? 'default'
                      : 'success'
                  "
                >
                  {{ getTypeLabel(item.type) }}
                </xpl-badge>
              </xpl-list>
            </div>
          </div>
          <div class="modal-footer">
            <xpl-button variant="secondary" @click="closeModal"
              >Cancel</xpl-button
            >
            <xpl-button
              variant="primary"
              :disabled="disableSync"
              @click.prevent="syncItems"
              >{{ buttonText }}</xpl-button
            >
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<script>
import { getCampaignAutoItemsV2 } from '@/api';
import EventBus from '@/event-bus';
import XplCheckbox from '@/components/lib/XplCheckbox.vue';

export default {
  props: ['campaignId', 'type', 'actionType'],
  components: {
    XplCheckbox,
  },
  data() {
    return {
      contentItems: [],
      loading: false,
      selectedAll: true,
    };
  },
  created() {
    if (this.campaignId) {
      this.fetchItems();
    }
  },
  computed: {
    selectedChildAccountIds() {
      const selectedAccounts =
        this.$store.getters['campaigns/selectedAccounts'];
      return Object.keys(selectedAccounts)
        .filter((id) => selectedAccounts[id])
        .map((id) => parseInt(id));
    },
    modalText() {
      if (this.actionType === 'pause') {
        return `Pause the following items to the selected child accounts.`;
      }

      if (this.actionType === 'live') {
        return `Set live the following items to the selected child accounts.`;
      }

      return `Sync the following items to the selected child accounts.`;
    },
    buttonText() {
      if (this.actionType === 'pause') {
        return 'Pause';
      }

      if (this.actionType === 'live') {
        return 'Set live';
      }

      return 'Sync';
    },
    disableSync() {
      return (
        !this.contentItems.find((item) => item.isSelected) &&
        this.type === 'content_only'
      );
    },
    selectedNumber() {
      return this.contentItems.filter((item) => item.isSelected).length;
    },
  },
  methods: {
    isItemDisabledForLive(item) {
      return (
        this.actionType === 'live' && this.getSelectedAccountsCount(item) === 0
      );
    },
    getSelectedAccountsCount(item) {
      if (!item.synced_account_ids || !Array.isArray(item.synced_account_ids)) {
        return 0;
      }
      return item.synced_account_ids.filter((id) =>
        this.selectedChildAccountIds.includes(parseInt(id))
      ).length;
    },
    hasSelectedAccounts(item) {
      return (
        this.actionType === 'live' && this.getSelectedAccountsCount(item) > 0
      );
    },
    async fetchItems() {
      this.loading = true;
      const response = await getCampaignAutoItemsV2(this.campaignId);
      this.loading = false;
      this.contentItems = response.content_items.map((item) => ({
        ...item,
        isSelected: !this.isItemDisabledForLive(item),
      }));
    },
    onSelect(index, value) {
      this.contentItems[index].isSelected = value;
      const selectedAll = !this.contentItems.find((item) => !item.isSelected);
      if (selectedAll) {
        this.selectedAll = true;
      }
      const deselectedAll = !this.contentItems.find((item) => item.isSelected);
      if (deselectedAll) {
        this.selectedAll = false;
      }
    },
    syncItems() {
      const forSync = this.contentItems
        .filter((item) => item.isSelected)
        .map((item) => item.id);

      EventBus.$emit('sync_items_modal.sync', {
        forSync,
        type: this.type,
        selectedAll: this.contentItems.length === forSync.length,
      });
    },
    closeModal() {
      EventBus.$emit('sync_items_modal.close');
    },
    selectAll() {
      this.selectedAll = !this.selectedAll;
      this.contentItems = this.contentItems.map((item) => ({
        ...item,
        isSelected: this.selectedAll,
      }));
    },
    getTypeLabel(type) {
      const typeMap = {
        task: 'Task',
        phone_call: 'Call Reminder',
        tag: 'Tag',
        email: 'Email',
        sms: 'SMS',
      };
      return typeMap[type] || type;
    },
  },
};
</script>
<style lang="scss" scoped>
.modal {
  display: block;
  box-shadow: 0px 20px 25px 0px #302d3b1a;
}
.modal-dialog {
  height: 100vh;
  display: flex;
  align-items: center;
  max-width: 600px;
}
.modal-content {
  width: 100%;
  border-radius: 16px;
  height: 410px;
  max-height: 410px;
  padding: 20px;
}
.modal-header {
  border-bottom: none;
  padding: 0 !important;
  padding-bottom: 5px !important;

  span {
    font-size: 20px;
    color: #201e29;
  }
}

.close-icon {
  cursor: pointer;
}
.modal-footer {
  border-radius: 0px 0px 5px 5px !important;
  background-color: white !important;
  border: none;
  justify-content: flex-end !important;
  padding: 0;
  padding-top: 20px;
}

.loader-wrapper {
  height: 115px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.content-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  column-gap: 10px;
  height: 56px;
  padding-left: 16px;
  padding-right: 16px;
  border: 1px solid #e1e2e8;
  border-radius: 8px;
}

.select-all {
  color: #6923f4;
  cursor: pointer;
}

.modal-body {
  padding: 0;
}

.modal .modal-content .modal-body {
  scrollbar-width: thin;
  scrollbar-color: #6923f4 transparent;
}

.modal .modal-content .modal-body::-webkit-scrollbar {
  width: 5px;
}

.modal .modal-content .modal-body::-webkit-scrollbar-track {
  background: transparent;
}

.modal .modal-content .modal-body::-webkit-scrollbar-thumb {
  background-color: #6923f4;
  border-radius: 10px;
  border: 0;
}
xpl-badge {
  color: #201e29;
  font-weight: 500;
}

.description {
  color: #6a6d7d;
  font-size: 12px;
}
.selected-group {
  display: flex;
  justify-content: space-between;
  margin-top: 2rem;
  margin-bottom: 1rem;
  font-size: 14px;
}

.selected-number {
  color: #6a6d7d;
}

.content-item-group {
  display: flex;
  flex-direction: column;
  row-gap: 12px;
  padding-right: 20px;
}
.selection {
  display: flex;
  align-items: center;
  column-gap: 20px;
}
.item-info {
  display: flex;
  flex-direction: row;
  gap: 5px;
  align-items: center;
}
.item-title {
  font-weight: 500;
  font-size: 14px;
  flex: 1;
  min-width: 0;
}
.synced-accounts-count {
  font-size: 12px;
  background-color: var(--xpl-color-gray-400);
  font-weight: 400;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  padding-top: 0.25rem;
  padding-bottom: 0.25rem;
  border-radius: 16px;
  flex-shrink: 0;
}
</style>
