<template>
  <ApolloSlideOut
    :is-open="isOpen"
    :show-footer="true"
    :backdrop="true"
    @isOpenChange="handleIsOpenChange"
  >
    <template #title>Add to Automation</template>
    <template #search>
      <div class="searchContainer">
        <XplSearch placeholder="Search" v-model="query" />
        <div v-if="query" class="search-info">
          Searching for: "{{ query }}" - Found: {{ filteredCampaigns.length }}
          campaigns
        </div>
      </div>
    </template>
    <template #content>
      <div class="campaign-container" v-loading="isSelectionLocked">
        <div class="campaign-action-container">
          <ApolloCheckbox
            class="campaign-select-all"
            :model-value="isSelectAllChecked"
            :indeterminate="isIndeterminate"
            :disabled="isSelectionLocked"
            @change="toggleSelectAll"
            data-testid="select-all-checkbox"
          >
            Select All
          </ApolloCheckbox>
          <span class="selection-info">{{ selectionText }}</span>
          <button
            class="clear-selection-button"
            :class="{ 'has-selection': selectedCampaigns.length > 0 }"
            :disabled="isSelectionLocked || selectedCampaigns.length === 0"
            @click="clearSelection"
          >
            Clear
          </button>
        </div>
        <xpl-divider />
        <div class="campaign-list-content">
          <div class="campaigns-list">
            <div
              v-for="campaign in filteredCampaigns"
              :key="campaign.id"
              class="campaign-item"
            >
              <ApolloCheckbox
                :model-value="selectedCampaigns.includes(campaign.id)"
                :disabled="isSelectionLocked"
                @change="toggleCampaign(campaign.id)"
                data-testid="selected-campaigns-checkbox"
              >
                {{ campaign.name }}
              </ApolloCheckbox>
            </div>
          </div>
        </div>
      </div>
    </template>
    <template #primary>
      <ApolloButton
        variant="primary"
        :loading="loading"
        :disabled="selectedCampaigns.length === 0 || toastLoading || loading"
        @click="addToCampaign"
      >
        Add
      </ApolloButton>
    </template>
    <template #secondary>
      <ApolloButton
        variant="secondary"
        :disabled="toastLoading || loading"
        @click="emit('close')"
      >
        Cancel
      </ApolloButton>
    </template>
  </ApolloSlideOut>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import ApolloSlideOut from '@/components/lib/ApolloSlideOut.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';
import XplSearch from '@/components/lib/XplSearch.vue';
import * as api from '@/api';

const emit = defineEmits([
  'clearSelection',
  'addToCampaignSuccess',
  'addToCampaignError',
  'close',
]);

const props = defineProps([
  'contacts',
  'allContacts',
  'contactListId',
  'totalContacts',
  'isOpen',
]);

const query = ref('');
const loading = ref(false);
const campaignsLoading = ref(true);
const selectAllLoading = ref(false);
const campaigns = ref([]);
const selectedCampaigns = ref([]);
const toastLoading = ref(false);

const filteredCampaigns = computed(() => {
  const activeCampaigns = campaigns.value.filter((campaign) => {
    return (
      campaign.turned_on_at && !campaign.paused_at && !campaign.is_archived
    );
  });
  if (!query.value || query.value.trim() === '') {
    return activeCampaigns;
  }

  const searchTerm = query.value.toLowerCase().trim();
  return activeCampaigns.filter((campaign) => {
    return campaign.name && campaign.name.toLowerCase().includes(searchTerm);
  });
});

const isSelectAllChecked = computed(() => {
  return (
    filteredCampaigns.value.length > 0 &&
    filteredCampaigns.value.every((campaign) =>
      selectedCampaigns.value.includes(campaign.id)
    )
  );
});

const isIndeterminate = computed(() => {
  const selectedCount = filteredCampaigns.value.filter((campaign) =>
    selectedCampaigns.value.includes(campaign.id)
  ).length;
  return selectedCount > 0 && selectedCount < filteredCampaigns.value.length;
});

const selectionText = computed(() => {
  const selectedCount = selectedCampaigns.value.length;
  if (selectedCount === 0) return 'None Selected';
  return `${selectedCount} Selected`;
});

const isSelectionLocked = computed(
  () =>
    campaignsLoading.value ||
    toastLoading.value ||
    loading.value ||
    selectAllLoading.value
);

const handleIsOpenChange = (open) => {
  if (!open) {
    emit('close');
  }
};

const fetchCampaigns = async () => {
  campaignsLoading.value = true;
  try {
    const response = await api.getCampaignsSmall();
    campaigns.value = response.campaigns;
  } catch {
    // Error handled silently
  } finally {
    campaignsLoading.value = false;
  }
};

const toggleSelectAll = async (checked) => {
  selectAllLoading.value = true;
  try {
    await new Promise((resolve) => setTimeout(resolve, 200));
    if (checked) {
      selectedCampaigns.value = filteredCampaigns.value.map(
        (campaign) => campaign.id
      );
    } else {
      selectedCampaigns.value = [];
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  } finally {
    selectAllLoading.value = false;
  }
};

const clearSelection = async () => {
  selectAllLoading.value = true;
  try {
    await new Promise((resolve) => setTimeout(resolve, 150));
    selectedCampaigns.value = [];
    await new Promise((resolve) => setTimeout(resolve, 50));
  } finally {
    selectAllLoading.value = false;
  }
};

const toggleCampaign = (campaignId) => {
  const index = selectedCampaigns.value.indexOf(campaignId);
  if (index > -1) {
    selectedCampaigns.value.splice(index, 1);
  } else {
    selectedCampaigns.value.push(campaignId);
  }
};

const addToCampaign = async () => {
  let count;
  loading.value = true;
  let result = { success: false, message: '', count: 0 };
  try {
    for (const campaignId of selectedCampaigns.value) {
      const payload = {
        campaign_id: campaignId,
        contact_ids: props.contacts.map((c) => c.id),
        all_contacts: props.allContacts,
        contact_list_id: props.contactListId,
      };
      await api.massAddToCampaign(payload);
    }
    if (props.allContacts && props.totalContacts) {
      count = props.totalContacts;
    } else {
      count = props.contacts.length;
    }
    result = {
      success: true,
      message: `Added ${count} contact${count === 1 ? '' : 's'} to the Automation${selectedCampaigns.value.length > 1 ? 's' : ''} successfully.`,
      count,
    };
    emit('clearSelection');
    emit('addToCampaignSuccess', result);
  } catch {
    result = {
      success: false,
      message: `Error adding ${count} contact${count === 1 ? '' : 's'} to the Automation. Please try again.`,
      count,
    };
    emit('addToCampaignError', result);
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  fetchCampaigns();
});
</script>

<style scoped>
.campaign-container {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  position: relative;
  min-height: 100px;
}

.searchContainer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 1rem;
}

.search-info {
  font-size: 0.8rem;
  color: #666;
  padding: 0.5rem;
  border-radius: 4px;
  width: 100%;
}

.campaign-list-content {
  max-height: 68vh;
  overflow-y: auto;
  overflow-x: clip;
  padding: 0.125rem 0.25rem 0;
}

.selection-info {
  color: #6a6d7d;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.clear-selection-button.has-selection {
  color: #6923f4;
}

.clear-selection-button.has-selection:hover {
  color: #6923f4;
}

.campaigns-list {
  padding: 0.125rem 0 0.125rem 0.125rem;
}

.campaign-item {
  padding: 0.25rem 0.25rem 0.25rem 0;
  display: flex;
  align-items: center;
  word-wrap: break-word;
  overflow-wrap: break-word;
}

.campaign-item:hover {
  background-color: #f8f9fa;
}

.campaign-item ::v-deep .xpl-label {
  margin-bottom: 0;
  padding-bottom: 0;
  white-space: normal;
  line-height: 1.4;
}
</style>

<!-- Unscoped: slot content is teleported via ApolloSlideOut -->
<style>
xpl-slideout.slideoutContainer .slideout .content:has(.campaign-container) {
  padding: 0.75rem 1rem 1rem;
}

.campaign-container > xpl-divider {
  margin-bottom: 0;
}

.campaign-container .campaign-action-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 1.25rem;
  padding-left: 0.125rem;
  box-sizing: border-box;
  position: relative;
}

.campaign-container xpl-checkbox.campaign-select-all {
  flex-shrink: 0;
}

.campaign-container .selection-info {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
}

.campaign-container .clear-selection-button {
  flex-shrink: 0;
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: 0;
  margin: 0;
  border: none;
  background: none;
  color: #6a6d7d;
  cursor: pointer;
  font-size: 0.875rem;
  line-height: 1.25rem;
  text-decoration: underline;
  text-underline-offset: 2px;
  text-decoration-thickness: 1px;
  text-decoration-color: var(--xpl-color-text-subdued);
  transition: color 0.2s ease;
}

.campaign-container .clear-selection-button:hover:not(:disabled) {
  color: var(--xpl-color-purple-700);
}

.campaign-container .clear-selection-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.campaign-action-container xpl-checkbox.campaign-select-all {
  display: inline-flex !important;
  align-items: center !important;
  margin: 0 !important;
}

.campaign-action-container xpl-checkbox.campaign-select-all input.xpl-checkbox {
  position: relative;
  top: 0;
  margin: 0;
}

.campaign-action-container xpl-checkbox.campaign-select-all label.xpl-label {
  display: inline-flex !important;
  align-items: center;
  width: auto !important;
  margin: 0;
  padding-bottom: 0 !important;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.campaign-item xpl-checkbox {
  display: inline-flex !important;
  align-items: flex-start !important;
  margin: 0 !important;
  width: 100%;
  box-sizing: border-box;
}

.campaign-item xpl-checkbox input.xpl-checkbox {
  position: relative;
  top: 0;
  left: 0;
  margin: 0;
  flex-shrink: 0;
}

.campaign-item xpl-checkbox label.xpl-label {
  display: inline-flex !important;
  align-items: flex-start;
  width: auto !important;
  margin: 0;
  padding-bottom: 0 !important;
  font-size: 0.875rem;
  line-height: 1.25rem;
}
</style>
