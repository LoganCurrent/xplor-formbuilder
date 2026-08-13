<template>
  <div v-loading="isLoading" class="sidebar">
    <div>
      <a
        class="group"
        @click.prevent="router.push('/contacts/').catch(() => {})"
        :class="{ active: isAllContactsActive }"
      >
        All Contacts
      </a>
      <a
        :class="['group', isAllSegmentsActive ? 'active' : '']"
        @click.prevent="selectAllSegments"
      >
        All Segments
      </a>
    </div>

    <ApolloAccordion
      header="Segment Groups"
      border-type="none"
      :initial-expanded="true"
      :size="1"
    >
      <template #content>
        <div class="group-list-container">
          <a
            class="group-list"
            :class="{ active: String(activeGroupId) === String(group.id) }"
            v-for="group in listGroups"
            :key="group.id"
            @click.prevent="selectGroup(group)"
          >
            <span class="group-list-name">{{ group.name }} </span>
            <HqSyncedSegmentGroupBadge :group="group" />
            <HQBadge :data="group.metadata" />
          </a>
        </div>
      </template>
    </ApolloAccordion>

    <div class="group">
      <a
        role="button"
        data-testid="add-segment-button"
        class="add-segment-link"
        @click.prevent="newGroupModal = true"
        ><ApolloIcon icon="plus" :size="16" /> Add Segment Group</a
      >
    </div>
    <CreateSegmentGroupModal
      :listGroups="listGroups"
      v-model="newGroupModal"
      @segmentGroupAdded="handleAddSegmentGroup"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, computed, inject } from 'vue';
import ApolloAccordion from '../lib/ApolloAccordion.vue';
import HQBadge from '@/components/ContactsV2/HQBadge.vue';
import HqSyncedSegmentGroupBadge from '@/components/ContactsV2/HqSyncedSegmentGroupBadge.vue';
import { useRouter, useRoute } from '@/utils/vue3-upgrade';
import CreateSegmentGroupModal from '@/components/ContactsV2/CreateSegmentGroupModal.vue';
import ApolloIcon from '../lib/ApolloIcon.vue';
import { stripAccountIdPrefix } from '@/router/accountScopedRoutes';
import store from '@/store';

const router = useRouter();
const route = useRoute();
const { addToast } = inject('toastService');
const listGroups = computed(() => store.state.segmentGroups);
const isLoading = ref(false);
const newGroupModal = ref(false);

const fetchListGroups = async ({ refresh = false } = {}) => {
  isLoading.value = true;
  try {
    await store.dispatch('getSegmentGroups', { refresh });
  } catch (err) {
    addToast({
      variant: 'error',
      title: err,
      caption: 'Failed to load segment groups',
    });
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchListGroups({ refresh: true });
});
const selectAllSegments = () => {
  router.push('/contacts/lists').catch(() => {});
};
const selectGroup = (group) => {
  router
    .push({
      path: `/contacts/lists`,
      query: {
        group: group.id,
      },
    })
    .catch(() => {});
};
const isAllContactsActive = computed(() => {
  const path = stripAccountIdPrefix(route.path);
  return path === '/contacts/' || path === '/contacts';
});

const isAllSegmentsActive = computed(() => {
  return (
    stripAccountIdPrefix(route.path) === '/contacts/lists' && !route.query.group
  );
});

const handleAddSegmentGroup = () => {
  newGroupModal.value = false;
  fetchListGroups({ refresh: true });
};
const activeGroupId = computed(() => {
  // Check if we're on a specific segment group page
  const query = route.query;

  return query.group || null;
});
</script>

<style scoped>
.group {
  padding: 8px 20px;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: #1d364b;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 150ms ease-in-out;
}

.group:hover,
.group-list:hover {
  background-color: var(--xpl-color-purple-100);
  color: var(--xpl-color-purple-700);
}

.group.active,
.group-list.active {
  background-color: var(--xpl-color-purple-50);
  color: var(--xpl-color-purple-700);
}

.group-list {
  color: #302d3b;
  font-size: 14px;
  line-height: 20px;
  display: flex;
  padding: 8px 10px;
  justify-content: space-between;
  transition: all 150ms ease-in-out;
  cursor: pointer;
}

:deep(xpl-icon) {
  color: #1d364b;
  cursor: pointer;
  transition: all 50ms ease-in-out;
  visibility: hidden;
}

.group-list:hover :deep(xpl-icon) {
  visibility: visible;
}

:deep(.xpl-accordion-header) {
  font-weight: 500;
}

.add-segment-link {
  display: flex;
  align-items: center;
  font-weight: 600;
  gap: 8px;
  padding-right: 8px;
  color: blueviolet;
}

/* Remove underline from all a elements in this component */
a {
  text-decoration: none;
}
.group-list-name {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.sidebar {
  background-color: white;
}
</style>
