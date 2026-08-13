<template>
  <div class="segment-header-container">
    <template v-if="isUpdating">
      <div class="loading-container">
        <BBLoader height="3rem" width="3rem" />
      </div>
    </template>
    <template v-else>
      <div class="segment-header-content">
        <ApolloBreadcrum>
          <ApolloBreadcrumItem to="/contacts/lists"
            >Segments
          </ApolloBreadcrumItem>
          <ApolloBreadcrumItem
            v-if="groupName"
            :to="'/contacts/lists?group=' + groupId"
          >
            {{ groupName }}</ApolloBreadcrumItem
          >
          <ApolloBreadcrumItem :is-last="true">{{
            segmentData.name
          }}</ApolloBreadcrumItem>
        </ApolloBreadcrum>
        <div class="header-title-container">
          <h1 class="segment-name" data-testid="segment-name">
            <TextEditable
              :model-value="props.segmentData.name"
              @onSave="(name) => updateSegment({ name })"
            />
          </h1>
          <HQBadge :data="segmentData.metadata" />
          <BBLoader height="2rem" width="2rem" v-if="isEditing" />
        </div>
        <xpl-badge
          :variant="showSyncProgress ? 'warning' : 'inactive'"
          v-if="showSyncBadge || showSyncProgress"
        >
          <span v-if="showSyncProgress">
            Sync in Progress - {{ syncProgressData.syncedAccounts }} of
            {{ syncProgressData.totalAccounts }} Child Accounts Complete
          </span>
          <span v-else>
            Synced to {{ segmentData?.number_of_synced_child_segments }}
            {{ childAccountsText }}
          </span>
        </xpl-badge>
        <div class="segment-description">
          <TextEditable
            :model-value="props.segmentData.description"
            placeholder="Add Description"
            @onSave="(description) => updateSegment({ description })"
          />
          <BBLoader height="1rem" width="1rem" v-if="isEditing" />
        </div>
      </div>
      <div class="segment-header-actions">
        <slot :updateSegmentGroup="updateSegmentGroup"></slot>
      </div>
    </template>
  </div>
</template>
<script setup>
import { ref, computed, inject } from 'vue';
import * as api from '@/api';
import store from '@/store';
import HQBadge from '@/components/ContactsV2/HQBadge.vue';

import { useRoute, useRouter } from '@/utils/vue3-upgrade';
import TextEditable from '../lib/BrandbotTextEditable.vue';
import ApolloBreadcrum from '../lib/ApolloBreadcrum.vue';
import ApolloBreadcrumItem from '../lib/ApolloBreadcrumItem.vue';
import BBLoader from '../lib/BBLoader.vue';
const { addToast } = inject('toastService');
const route = useRoute();
const router = useRouter();
const props = defineProps({
  segmentData: {
    type: Object,
    required: true,
  },
  syncProgressData: {
    type: Object,
    default: () => ({
      isSegmentSyncing: false,
      syncedAccounts: 0,
      totalAccounts: 0,
      percentage: 0,
    }),
  },
  refreshSegment: {
    type: Function,
    default: () => {},
  },
});

const isUpdating = ref(false);
const isEditing = ref(false);

const groupId = computed(() => parseInt(route.query.group) || null);

const groupName = computed(() => {
  const group = store.state.segmentGroups.find((g) => g.id === groupId.value);
  return group ? group.name : null;
});

const childAccountsText = computed(() => {
  const count = props.segmentData?.number_of_synced_child_segments;
  if (!count) return '';
  return count > 1 || count === 0 ? 'Child Accounts' : 'Child Account';
});

const showSyncBadge = computed(() => {
  return (
    store.getters.isHQ &&
    props.segmentData?.number_of_synced_child_segments &&
    !props.syncProgressData.isSegmentSyncing
  );
});

const showSyncProgress = computed(() => {
  return store.getters.isHQ && props.syncProgressData.isSegmentSyncing;
});

const updateSegment = async ({ name, description }) => {
  const payload = {
    name: name ?? props.segmentData.name,
    description: description ?? props.segmentData.description,
  };

  const isDescriptionUpdate = description !== undefined;

  try {
    isEditing.value = true;
    await api.updateContactList(props.segmentData.id, payload);
    props.refreshSegment({ showLoader: false });
    addToast({
      variant: 'success',
      title: `${isDescriptionUpdate ? 'Description' : 'Name'} updated`,
    });
  } catch {
    addToast({
      variant: 'warning',
      title: `Failed to update ${isDescriptionUpdate ? 'description' : 'name'}`,
    });
  } finally {
    isEditing.value = false;
  }
};

const updateSegmentGroup = async (group) => {
  if (group) {
    router.push({
      query: {
        group: group.id,
      },
    });
  }
};
</script>
<style scoped>
.segment-header-container {
  padding-bottom: 0.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.segment-header-content {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.header-title-container {
  display: inline-flex;
  align-items: center;
  gap: 1rem;
}

.segment-header-actions {
  display: flex;
  align-self: baseline;
  gap: 1rem;
  margin-left: auto;
}

.segment-name {
  font-size: 2rem;
  font-weight: 600;
  margin: 0;
}

.segment-description {
  display: flex;
  align-items: center;
  gap: 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--xpl-color-gray-900);
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  flex: 1;
  height: 6.6rem;
  width: 6.6rem;
}
</style>
