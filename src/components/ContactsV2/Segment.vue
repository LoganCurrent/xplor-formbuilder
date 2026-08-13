<template>
  <div
    :class="[
      'segment-container',
      showNewExperienceIndicator && 'new-experience-indicator-visible',
    ]"
    v-loading="(!segment && isLoading) || isSyncRefetch"
  >
    <NewExperienceIndicator
      v-if="showNewExperienceIndicator"
      @dismiss="
        store.dispatch('setUserPreference', {
          isExperienceIndicatorDismissed: true,
        })
      "
    />
    <SegmentHeader
      v-if="segment"
      :segmentData="segment"
      :syncProgressData="syncProgress"
      :refreshSegment="fetchContactList"
    >
      <template #default="{ updateSegmentGroup }">
        <template v-if="action === SegmentActions.OVERVIEW">
          <SegmentOverviewActions
            :segment="segment"
            @syncProgress="handleSyncProgress"
            :updateSegmentGroup="updateSegmentGroup"
          />

          <ApolloButton
            variant="secondary"
            :disabled="!segmentUuid"
            @click="handleAddContacts"
          >
            Add Contacts
          </ApolloButton>

          <ApolloButton variant="primary" @click="showConditionBuilder">
            <ApolloIcon icon="pen-2" :size="16" /> Edit
          </ApolloButton>
        </template>

        <template v-if="action === SegmentActions.CONDITION_BUILDER">
          <ApolloButton
            variant="secondary"
            state="warning"
            @click="setAction(SegmentActions.OVERVIEW)"
          >
            Cancel
          </ApolloButton>
          <ApolloButton
            variant="primary"
            @click="ConditionBuilderActions.saveCallback"
            :disabled="ConditionBuilderActions.isDisabled"
            :loading="ConditionBuilderActions.isLoading"
          >
            Save
          </ApolloButton>
        </template>
      </template>
    </SegmentHeader>

    <component
      v-if="segment"
      :is="ComponentMap[action]"
      :segment="segment"
      @refreshSegment="refreshSegment"
      :isRefreshing="isLoading && !isSyncRefetch"
      :isBackfillInProgress="isBackfillInProgress"
      :syncProgressData="syncProgress"
      @update:actions="setPagewiseActions"
    />

    <ConditionBuilderLegacy
      v-model="isLegacyConditionBuilderShown"
      :segment="segment"
      @refreshSegment="refreshSegment"
    />
  </div>
</template>

<script setup>
import {
  computed,
  defineAsyncComponent,
  onMounted,
  ref,
  watch,
  provide,
} from 'vue';
import { useRoute, useRouter } from '@/utils/vue3-upgrade';
import { fetchUiaSegment, refreshSmartRule } from '@/api/uia-segments.api';
import store from '@/store';
import ApolloButton from '../lib/ApolloButton.vue';
import SegmentHeader from './SegmentHeader.vue';
import { useToast } from '@/utils/useToast';
import SegmentActions from './SegmentActions.enum';
import ConditionBuilderLegacy from './ConditionBuilderLegacy.vue';
import SegmentOverviewActions from './SegmentOverviewActions.vue';
import ApolloIcon from '../lib/ApolloIcon.vue';
import NewExperienceIndicator from './NewExperienceIndicator.vue';
import AsyncLoadingFallback from '@/components/Global/AsyncLoadingFallback.vue';

const { addToast } = useToast();

const route = useRoute();
const router = useRouter();
const segmentUuid = computed(() => route.params.uuid);
const segment = ref(null);
const isLoading = ref(false);
const isLegacyConditionBuilderShown = ref(false);
const isSyncRefetch = ref(false);
const syncProgress = ref({
  isSegmentSyncing: false,
  syncedAccounts: 0,
  totalAccounts: 0,
  percentage: 0,
});
const isBackfillInProgress = ref(false);

const createAsyncComponent = (loader) =>
  defineAsyncComponent({
    loader,
    loadingComponent: AsyncLoadingFallback,
  });

// Pre-create async component instances to prevent remounting
const ConditionBuilderAsync = createAsyncComponent(
  () => import('./ConditionBuilder.vue')
);
const ConditionBuilderXhbAsync = createAsyncComponent(
  () => import('./ConditionBuilderXhb.vue')
);
const SegmentOverviewAsync = createAsyncComponent(
  () => import('./SegmentOverview.vue')
);
const SegmentHqSyncManagerAsync = createAsyncComponent(
  () => import('./SegmentHqSyncManager.vue')
);

const isEmptySegment = (seg) =>
  !seg?.rule || (Array.isArray(seg.rule) && seg.rule.length === 0);

const isHorizontalBuilder = (seg) => seg?.builder_version === 'horizontal';

/**
 * New experience (ContactsV2 CONDITION_BUILDER) vs classic (legacy sidebar):
 * gated only by enableHorizontalConditionBuilder + builder_version.
 *
 * Within the new experience, useXhbSegmentBuilder chooses XHB vs the Vue
 * ConditionBuilder duplicate in brandbot-frontend. Classic-experience segments
 * (no horizontal builder_version) always keep the legacy sidebar.
 */
const shouldOpenConditionBuilder = (seg) => {
  if (!seg || !isHorizontalBuilder(seg)) return false;
  return !!store.getters.featureFlags.enableHorizontalConditionBuilder;
};

/**
 * XHB vs Vue ConditionBuilder inside CONDITION_BUILDER.
 * Only meaningful when the new experience is already on.
 */
const shouldUseXhbBuilder = (seg) => {
  if (!seg || !shouldOpenConditionBuilder(seg)) return false;
  return !!store.getters.featureFlags.useXhbSegmentBuilder;
};

/**
 * Which builder mounts inside CONDITION_BUILDER:
 * - enableHorizontal + useXhb + horizontal → ConditionBuilderXhb
 * - enableHorizontal + horizontal → Vue ConditionBuilder
 */
const conditionBuilderComponent = computed(() =>
  shouldUseXhbBuilder(segment.value)
    ? ConditionBuilderXhbAsync
    : ConditionBuilderAsync
);

const ComponentMap = computed(() => ({
  [SegmentActions.OVERVIEW]: SegmentOverviewAsync,
  [SegmentActions.CONDITION_BUILDER]: conditionBuilderComponent.value,
  [SegmentActions.HQ_SYNC_MANAGER]: SegmentHqSyncManagerAsync,
}));

const setAction = (action) =>
  router.push({ query: { ...route.query, action } });

const refreshSegment = async ({
  waitForBackfill = false,
  showLoader = true,
} = {}) => {
  await fetchContactList({ showLoader });
  if (waitForBackfill) {
    try {
      isBackfillInProgress.value = true;
      await new Promise((resolve) => setTimeout(resolve, 5000));
      await refreshSmartRule(segment.value);
      await fetchContactList();
    } catch (err) {
      addToast({
        title: 'Error while refreshing smart rule',
        caption: err,
        variant: 'warning',
      });
    } finally {
      isBackfillInProgress.value = false;
    }
  }
};

const ConditionBuilderActions = ref({
  isDisabled: true,
  isLoading: false,
  saveCallback: () => {},
});
provide('toastService', { addToast });

const action = computed(() => {
  const providedAction = route.query.action;
  return providedAction && ComponentMap.value[providedAction]
    ? providedAction
    : SegmentActions.OVERVIEW;
});

// we implicitly assume that the CONDITION_BUILDER page is only shown
// when the showHorizontalConditionBuilder feature flag is enabled
const showNewExperienceIndicator = computed(
  () =>
    action.value === SegmentActions.CONDITION_BUILDER &&
    !store.getters.userPreferences.isExperienceIndicatorDismissed
);

// In case the router action is invalid, fall back to OVERVIEW
watch(
  () => route.query.action,
  (newAction) => {
    if (!newAction || !ComponentMap.value[newAction]) {
      router.replace({
        query: { ...route.query, action: SegmentActions.OVERVIEW },
      });
    }
  },
  { immediate: true }
);

const fetchContactList = async ({ showLoader = true } = {}) => {
  if (showLoader) isLoading.value = true;
  try {
    segment.value = await fetchUiaSegment(segmentUuid.value);
  } catch (err) {
    addToast({
      title: 'Error fetching segment',
      caption: err,
      variant: 'warning',
    });
  } finally {
    isLoading.value = false;
  }
};

// Watch for route UUID changes and refetch segment data
watch(() => route.params.uuid, fetchContactList);

const shouldRedirectToConditionBuilder = () => {
  if (!segment.value || route.query.action === SegmentActions.CONDITION_BUILDER)
    return false;

  return (
    isEmptySegment(segment.value) && shouldOpenConditionBuilder(segment.value)
  );
};

onMounted(async () => {
  await fetchContactList();
  // on initial load, should the user be redirected to condition builder?
  if (shouldRedirectToConditionBuilder())
    setAction(SegmentActions.CONDITION_BUILDER);
});

const handleSyncProgress = (progress, refetch = false) => {
  syncProgress.value = progress;

  if (refetch) {
    isSyncRefetch.value = true;
    fetchContactList().finally(() => (isSyncRefetch.value = false));
  }
};
/**
 * @deprecated
 * This is only here for compatibility reasons and
 * eventually should be replaced with new condition builder
 */
const showConditionBuilder = () => {
  if (shouldOpenConditionBuilder(segment.value)) {
    setAction(SegmentActions.CONDITION_BUILDER);
  } else {
    isLegacyConditionBuilderShown.value = true;
  }
};

const handleAddContacts = () => {
  if (!segmentUuid.value) {
    return;
  }
  router.push({
    name: 'contact list import',
    params: { uuid: segmentUuid.value },
  });
};

const setPagewiseActions = (actions) => {
  if (actions.type === SegmentActions.CONDITION_BUILDER) {
    ConditionBuilderActions.value = {
      ...ConditionBuilderActions.value,
      ...actions,
    };
  }
};
</script>

<style scoped>
.segment-container {
  padding: 2.5rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  min-height: 100%;
}

.menu-options {
  padding: 0.5rem 0;
  font-size: 0.875rem;
  width: 16.6rem;
}
.menu-options li {
  padding: 0.75rem;
  cursor: pointer;
}
.menu-options li:hover {
  background-color: var(--xpl-color-gray-100);
}

:deep .xpl-popover__content {
  padding: 0;
}

.segment-container.new-experience-indicator-visible {
  position: relative;
  padding-top: 5.5rem;
}
</style>
