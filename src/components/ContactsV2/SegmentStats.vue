<template>
  <div class="segment-info" style="padding: 1.25rem">
    <div class="stat-items">
      <template v-if="isHqSegment">
        <div
          aria-label="The number of contacts that you have permission to email"
        >
          <div class="stat-number">
            <div v-if="isLoading" class="skeleton-stat-number">
              <xpl-skeleton shape="rectangle" size="title-2"></xpl-skeleton>
            </div>
            <span v-else>{{
              $filters.prettyNumber(aggregatedMetrics?.email_subscribed_count)
            }}</span>
          </div>
          <span class="stat-name"> Email Subscribed </span>
        </div>

        <div
          aria-label="The number of contacts that you have permission to SMS"
        >
          <div class="stat-number">
            <div v-if="isLoading" class="skeleton-stat-number">
              <xpl-skeleton shape="rectangle" size="title-2"></xpl-skeleton>
            </div>
            <span v-else>
              {{
                $filters.prettyNumber(aggregatedMetrics?.sms_optin_count)
              }}</span
            >
          </div>
          <span class="stat-name"> SMS Subscribed </span>
        </div>

        <div
          aria-label="The number of contacts regardless of their email permissions"
        >
          <div class="stat-number">
            <div v-if="isLoading" class="skeleton-stat-number">
              <xpl-skeleton shape="rectangle" size="title-2"></xpl-skeleton>
            </div>
            <span v-else>
              {{
                $filters.prettyNumber(aggregatedMetrics?.contacts_count)
              }}</span
            >
          </div>
          <span class="stat-name"> All Contacts </span>
        </div>
      </template>

      <template v-else>
        <div
          aria-label="The number of contacts that you have permission to email"
        >
          <div class="stat-number">
            <div v-if="isLoading" class="skeleton-stat-number">
              <xpl-skeleton shape="rectangle" size="title-2"></xpl-skeleton>
            </div>
            <span v-else>{{ $filters.prettyNumber(segment.valid) }}</span>
          </div>
          <span class="stat-name"> Email Subscribed </span>
        </div>
        <div
          aria-label="The number of contacts regardless of their email permissions"
        >
          <div class="stat-number">
            <div v-if="isLoading" class="skeleton-stat-number">
              <xpl-skeleton shape="rectangle" size="title-2"></xpl-skeleton>
            </div>
            <span v-else> {{ $filters.prettyNumber(segment.total) }} </span>
          </div>
          <span class="stat-name"> All Contacts </span>
        </div>
      </template>
    </div>

    <div class="stat-refresh">
      <div class="last-updated">
        Last Updated:
        <span>{{ $filters.humanDateTime(segment.updated_at) }}</span>
      </div>
      <div style="display: flex; gap: 0.5rem">
        <ApolloButton
          v-if="isHqSyncedSegment"
          variant="secondary"
          size="sm"
          @click="handleSwitchAccount"
        >
          Go back to HQ Segment
        </ApolloButton>
        <ApolloButton
          v-if="segment.rule && segment.rule.length"
          variant="secondary"
          size="sm"
          @click="refreshSmartRule"
          :disabled="isLoading"
        >
          <ApolloIcon icon="repeat-3" :size="16" />
          {{ isLoading ? 'Refreshing...' : 'Refresh' }}
        </ApolloButton>
      </div>
    </div>
  </div>
</template>

<script setup>
import { getAggregatedMetricsForSegment, switchMembership } from '@/api';
import store from '@/store';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';
import { computed, inject, ref, watch } from 'vue';
import { useSegmentOverviewLoading } from '@/utils/useSegmentOverviewLoading';
import ApolloButton from '../lib/ApolloButton.vue';
import ApolloIcon from '../lib/ApolloIcon.vue';
import { refreshSmartRule as refreshSmartRuleApi } from '@/api/uia-segments.api';

const aggregatedMetrics = ref(null);
const { addToast } = inject('toastService');
const { isLoading, withLoading } = useSegmentOverviewLoading();

const props = defineProps(['segment']);
const emit = defineEmits(['refreshSegment']);

const fetchAggregatedMetrics = () =>
  withLoading(async () => {
    try {
      const response = await getAggregatedMetricsForSegment(props.segment.uuid);
      aggregatedMetrics.value = response;
    } catch (err) {
      addToast({
        title: 'Error while fetching aggregated metrics',
        caption: err,
        variant: 'warning',
      });
    }
  });

const switchAccount = async (accountId, segmentUuid) => {
  const payload = {
    account_id: accountId,
    redirect_url: `/contacts/lists/${segmentUuid}`,
  };
  try {
    const response = await switchMembership(payload);
    await store.dispatch('refreshUser');
    addToast({
      title: 'Success',
      caption: response.message,
      variant: 'success',
    });
    window.location.href = await buildAccountScopedHrefAfterSwitch(
      response.redirect_url || '/calendar',
      { accountId }
    );
  } catch (err) {
    addToast({
      title: 'Error while switching accounts',
      caption: err,
      variant: 'warning',
    });
  }
};

const handleSwitchAccount = () => {
  switchAccount(
    props.segment.metadata?.parent_account_id,
    props.segment.metadata?.parent_segment_uuid
  );
};

// when we are in HQ, we want to know if a segment is synced in one or more child accounts
// so that we can show aggregate stats
const isHqSegment = computed(
  () => props.segment.number_of_synced_child_segments || false
);

// when we are in child, we want to know if a segment is from HQ (HQ synced)
const isHqSyncedSegment = computed(() => {
  return (
    !isHqSegment.value &&
    props.segment.metadata?.parent_segment_uuid &&
    (store.state.user.is_hq_admin || store.getters.isBrandBotAdmin)
  );
});

const refreshSmartRule = () =>
  withLoading(async () => {
    try {
      await refreshSmartRuleApi(props.segment);
      await emit('refreshSegment');
    } catch (err) {
      addToast({
        title: 'Unable to refresh smart rule',
        caption: err,
        variant: 'warning',
      });
    }
  });

watch(
  () => props.segment,
  () => {
    if (isHqSegment.value) fetchAggregatedMetrics();
  },
  { immediate: true }
);
</script>

<style scoped>
.stat-items {
  display: flex;
  gap: 2.5rem;
  position: relative;
}
.stat-items > div {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  .stat-number {
    font-weight: 600;
    font-size: 1.5rem;
    color: var(--xpl-color-gray-900);
  }

  .skeleton-stat-number {
    display: flex;
    height: 1.5rem;
    line-height: 1.5rem;
    font-size: 1.5rem;
    font-weight: 600;

    xpl-skeleton {
      display: inline-block;
      height: 100%;
      width: 100%;
      border-radius: 0.5rem;
    }
  }

  .stat-name {
    color: var(--xpl-color-gray-600);
    font-size: 0.875rem;
  }
}

.stat-refresh {
  margin-left: auto;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.75rem;

  .last-updated {
    color: var(--xpl-color-gray-600);
    font-size: 0.875rem;
    font-weight: 500;
    text-wrap-mode: nowrap;
  }
  .last-updated > span {
    color: var(--xpl-color-gray-900);
  }
}
</style>
